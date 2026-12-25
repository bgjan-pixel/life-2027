import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react'
import { supabase, supabaseClientResult } from '../supabase/client'
import { SupabaseAuthAdapter } from './authAdapter'
import { buildAuthRedirectUrl, invalidLink, matchesReceipt, type Receipt } from './authCallback'
import { initialCallback, takeCallback } from './browserCallback'
import { authErrorMessage } from './authError'
import { bounded, createAuthState } from './authState'
import type { AuthActionResult, AuthContextValue } from './types'
import { AuthContext } from './context'

const adapter = supabase ? new SupabaseAuthAdapter(supabase) : null

async function perform(action: (api: SupabaseAuthAdapter) => Promise<void>): Promise<AuthActionResult> {
  if (!adapter) return { error: 'Supabase ist nicht korrekt konfiguriert.' }
  try {
    await bounded(action(adapter))
    return {}
  } catch (error) {
    return { error: authErrorMessage(error) }
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [store] = useState(() => createAuthState(adapter))
  const state = useSyncExternalStore(store.subscribe, store.snapshot)
  const [attempt, setAttempt] = useState(initialCallback)
  const [receipt, setReceipt] = useState<Receipt | null>(() =>
    initialCallback.mode === history.state?.authReceipt?.mode ? history.state.authReceipt : null)
  const [pending, setPending] = useState(attempt.pending)
  const [callbackError, setCallbackError] = useState<string | null>(null)

  function clearCallback() {
    if (history.state?.authReceipt) history.replaceState(null, '')
    setReceipt(null)
    setCallbackError(null)
  }

  useEffect(() => {
    const stop = store.start(navigator.onLine)
    const network = () => store.network(navigator.onLine)
    const navigate = () => {
      const next = takeCallback()
      setAttempt(next)
      setPending(next.pending)
      setCallbackError(null)
      setReceipt(next.mode === history.state?.authReceipt?.mode ? history.state.authReceipt : null)
    }
    window.addEventListener('online', network)
    window.addEventListener('offline', network)
    window.addEventListener('hashchange', navigate)
    return () => {
      stop?.()
      window.removeEventListener('online', network)
      window.removeEventListener('offline', network)
      window.removeEventListener('hashchange', navigate)
    }
  }, [store])

  useEffect(() => {
    if (!attempt.pending) return
    let active = true
    void attempt.run((code, flowId) => {
      if (!adapter) throw new Error()
      return adapter.exchangeCodeForSession(code, flowId)
    }).then(result => {
      if (!active) return
      setPending(false)
      if (!result) {
        setCallbackError(invalidLink)
        return
      }
      history.replaceState({ authReceipt: result }, '')
      setReceipt(result)
    })
    return () => { active = false }
  }, [attempt])

  useEffect(() => {
    if (!receipt) return
    const timer = setTimeout(clearCallback, Math.max(0, receipt.until - Date.now()))
    return () => clearTimeout(timer)
  }, [receipt])

  const { session, status } = state
  const user = session?.user ?? null
  const verified = status === 'signed-in' && matchesReceipt(receipt, session)
  const value: AuthContextValue = {
    ...state, user,
    configurationError: supabaseClientResult.error?.message ?? null,
    callbackMode: verified && receipt ? receipt.mode : null,
    callbackPending: pending || (!!receipt && status === 'loading'),
    callbackError: callbackError ?? (receipt && !verified && status !== 'loading' ? invalidLink : null),
    clearCallback,
    signUp: (name, email, password) => perform(api => api.signUp(name, email, password,
      buildAuthRedirectUrl(window.location.href, 'confirm'))),
    signIn: (email, password) => perform(api => api.signIn(email, password)),
    resendConfirmation: email => perform(api => api.resendConfirmation(email,
      buildAuthRedirectUrl(window.location.href, 'confirm'))),
    resetPassword: email => perform(api => api.resetPassword(email,
      buildAuthRedirectUrl(window.location.href, 'reset'))),
    updatePassword: password => perform(api => {
      const current = store.snapshot()
      if (!user || current.status !== 'signed-in' || current.session?.user.id !== user.id) throw new Error()
      if (attempt.mode === 'reset' && !matchesReceipt(receipt, current.session)) throw new Error()
      return api.updatePassword(password)
    }),
    updateDisplayName: name => store.updateDisplayName(user?.id ?? '', name),
    signOut: () => perform(api => api.signOut()),
    refreshConnection: store.refreshConnection,
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
