import type { Session } from '@supabase/supabase-js'
import type { AuthCallbackMode } from './types'
import { bounded } from './authState.ts'

export const invalidLink = 'Dieser Link ist ungültig, abgelaufen oder bereits verwendet. Bitte fordere einen neuen Link an.'

export function pageFromHash(hash: string) {
  return hash.replace(/^#\/?/, '').split(/[?&#]/)[0]
    .replace(/^auth\/(reset|confirm)$/, 'auth-$1')
}

function modeFromPage(hash: string): AuthCallbackMode | null {
  const page = pageFromHash(hash)
  return page === 'auth-reset' ? 'reset' : page === 'auth-confirm' ? 'confirm' : null
}

const sensitive = ['sb_flow_id', 'auth', 'code', 'error', 'error_description', 'error_code', 'access_token',
  'refresh_token', 'token', 'token_hash', 'type', 'expires_at', 'expires_in', 'token_type',
  'provider_token', 'provider_refresh_token']

export function parseAuthCallback(url: string) {
  const parsed = new URL(url)
  const params = parsed.searchParams
  const hash = parsed.hash.slice(1)
  const fragment = hash.replace(/^\/?auth[-/](reset|confirm)[?&#]?/, '')
  if (fragment.includes('=')) {
    new URLSearchParams(fragment).forEach((value, key) => params.append(key, value))
  }
  const route = modeFromPage(parsed.hash)
  const query = params.get('auth')
  const explicit = query === 'confirm' || query === 'reset' ? query : null
  const code = params.get('code')
  const hasToken = ['access_token', 'refresh_token', 'token', 'token_hash', 'provider_token',
    'provider_refresh_token'].some(key => params.has(key))
  const error = params.has('error') || params.has('error_code') || params.has('error_description') ||
    hasToken ||
    (query !== null && !explicit) || (explicit && route && explicit !== route) ||
    params.getAll('code').length > 1 || params.getAll('auth').length > 1 ||
    ((params.has('code') || explicit) && !code?.trim())
  const fallback: AuthCallbackMode | null = error || code ? 'confirm' : null
  const mode = explicit ?? route ?? (params.get('type') === 'recovery' ? 'reset' : fallback)
  return { mode, code, flowId: params.get('sb_flow_id') ?? undefined, error: Boolean(error) }
}

export function buildAuthRedirectUrl(currentUrl: string, mode: AuthCallbackMode): string {
  const url = new URL(currentUrl)
  url.search = '?auth=' + mode
  url.hash = '#/auth/' + mode
  return url.toString()
}

export function cleanAuthCallbackUrl(url: string): string {
  const parsed = new URL(url)
  const { mode, error } = parseAuthCallback(url)
  for (const key of sensitive) parsed.searchParams.delete(key)
  if (mode) parsed.hash = '#/auth/' + mode
  else if (error || parsed.hash.includes('=')) parsed.hash = ''
  return parsed.pathname + parsed.search + parsed.hash
}

export type Receipt = {
  mode: AuthCallbackMode
  id: string
  login: string | undefined
  until: number
}

export function matchesReceipt(receipt: Receipt | null, session: Session | null) {
  return !!receipt && !!session && !!receipt.login && receipt.until > Date.now() &&
    receipt.id === session.user.id && receipt.login === session.user.last_sign_in_at
}

// One shared result per navigation, including React StrictMode effect replays.
export function callbackAttempt(url: string) {
  const callback = parseAuthCallback(url)
  let result: Promise<Receipt | null> | undefined
  return {
    mode: callback.mode,
    pending: Boolean(callback.code || callback.error),
    clean: Boolean(callback.code || callback.error || callback.flowId),
    run(exchange: (code: string, flowId?: string) => Promise<Session>) {
      result ??= (async () => {
        const { mode, code, error } = callback
        callback.code = null
        if (!mode || error || !code) return null
        try {
          const session = await bounded(exchange(code, callback.flowId))
          return { mode, id: session.user.id, login: session.user.last_sign_in_at,
            until: Date.now() + 15 * 60_000 }
        } catch {
          return null
        }
      })()
      return result
    },
  }
}
