import type { AuthCallbackMode } from './types'

export interface AuthCallback {
  mode: AuthCallbackMode | null
  code: string | null
  error: string | null
  errorDescription: string | null
}

export function parseAuthCallback(url: string): AuthCallback {
  const parsed = new URL(url)
  const rawMode = parsed.searchParams.get('auth')
  const mode =
    rawMode === 'confirm' || rawMode === 'reset'
      ? rawMode
      : null

  return {
    mode,
    code: parsed.searchParams.get('code'),
    error: parsed.searchParams.get('error'),
    errorDescription:
      parsed.searchParams.get('error_description') ??
      parsed.searchParams.get('error_code'),
  }
}

export function buildAuthRedirectUrl(
  currentUrl: string,
  mode: AuthCallbackMode,
): string {
  const url = new URL(currentUrl)
  url.search = ''
  url.hash = ''
  url.searchParams.set('auth', mode)
  url.hash = `#/auth/${mode}`
  return url.toString()
}

export function cleanAuthCallbackUrl(url: string): string {
  const parsed = new URL(url)
  for (const key of [
    'auth',
    'code',
    'error',
    'error_description',
    'error_code',
  ]) {
    parsed.searchParams.delete(key)
  }
  return `${parsed.pathname}${parsed.search}${parsed.hash}`
}
