import type { Session } from '@supabase/supabase-js'
import type { AuthAdapter } from './authAdapter'
import type { AuthContextValue, AuthStatus, ConnectionStatus } from './types'
import { authErrorMessage } from './authError.ts'

export function authStatusFromSession(session: Session | null): AuthStatus {
  return session ? 'signed-in' : 'signed-out'
}

export function connectionStatusFromSession(session: Session | null): ConnectionStatus {
  return session ? 'checking' : 'configured'
}

export async function bounded<T>(request: Promise<T>, ms = 15000): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([request, new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new DOMException('Timeout', 'TimeoutError')), ms)
    })])
  } finally {
    clearTimeout(timer)
  }
}

type Snapshot = Pick<AuthContextValue,
  'session' | 'status' | 'connectionStatus' | 'profile' | 'profileError'>

function invalidSession(error: unknown) {
  if (!error || typeof error !== 'object') return false
  const { status, code, name } = error as Record<string, unknown>
  return status === 401 || status === 403 || name === 'AuthSessionMissingError' ||
    ['bad_jwt', 'session_not_found', 'refresh_token_not_found', 'refresh_token_already_used',
      'user_not_found', 'session_expired'].includes(String(code))
}

function expired(session: Session | null) {
  return session?.expires_at != null && session.expires_at * 1000 <= Date.now()
}

export function createAuthState(adapter: AuthAdapter | null, timeout = 15000) {
  let state: Snapshot = {
    session: null, profile: null, profileError: null,
    status: adapter ? 'loading' : 'error',
    connectionStatus: adapter ? 'checking' : 'configuration-error',
  }
  const listeners = new Set<() => void>()
  let generation = 0
  let profileVersion = 0
  let online = true
  let scheduled: ReturnType<typeof setTimeout> | undefined
  let expiry: ReturnType<typeof setTimeout> | undefined

  function publish(change: Partial<Snapshot>) {
    state = { ...state, ...change }
    listeners.forEach(listener => listener())
  }

  function invalidate(keepExpiry = false) {
    clearTimeout(scheduled)
    if (!keepExpiry) clearTimeout(expiry)
    profileVersion++
    return ++generation
  }

  function clear(connectionStatus: ConnectionStatus, status: AuthStatus = 'signed-out') {
    invalidate()
    publish({ session: null, profile: null, profileError: null, connectionStatus, status })
  }

  function unavailable() {
    if (expired(state.session) || !state.session) clear('offline', 'error')
    else publish({ connectionStatus: 'offline' })
  }

  async function loadProfile(id: string) {
    if (!adapter) return
    const version = ++profileVersion
    try {
      const profile = await bounded(adapter.getProfile(id), timeout)
      if (version !== profileVersion) return
      if (profile?.id !== id) throw new Error()
      publish({ profile, profileError: null })
    } catch {
      if (version === profileVersion) publish({
        profile: null, profileError: 'Profil konnte nicht geladen werden. Bitte erneut prüfen.',
      })
    }
  }

  async function verify(session: Session, ticket: number) {
    if (!adapter || ticket !== generation) return
    try {
      const user = await bounded(adapter.getUser(), timeout)
      if (ticket !== generation) return
      if (!user || user.id !== session.user.id || expired(session)) {
        clear('connected', 'error')
        return
      }
      publish({ session: { ...session, user }, status: 'signed-in', connectionStatus: 'connected' })
      await loadProfile(user.id)
    } catch (error) {
      if (ticket !== generation) return
      if (invalidSession(error)) clear('connected', 'error')
      else unavailable()
    }
  }

  // Auth listeners may run under the SDK lock. Only publish and schedule here.
  function applySession(session: Session | null, event = '') {
    if (event === 'INITIAL_SESSION') return // getSession owns initialization
    if (!session) {
      clear(online ? 'configured' : 'offline')
      return
    }
    const same = state.session?.user.id === session.user.id
    if (event === 'SIGNED_IN' && same && !expired(session) &&
      state.session?.access_token === session.access_token &&
      state.connectionStatus === 'connected' && !state.profileError) return
    const ticket = invalidate()
    if (session.expires_at) {
      const delay = session.expires_at * 1000 - Date.now()
      if (delay > 0) expiry = setTimeout(() => void refreshConnection(), Math.ceil(delay) + 1)
    }
    publish({
      session, status: expired(session) ? 'error' : authStatusFromSession(session),
      connectionStatus: online ? connectionStatusFromSession(session) : 'offline',
      ...(!same || expired(session) ? { profile: null, profileError: null } : {}),
    })
    if (!online) {
      if (expired(session)) unavailable()
      return
    }
    scheduled = setTimeout(() => void verify(session, ticket), 0)
  }

  async function refreshConnection() {
    if (!adapter) return
    const ticket = invalidate(true)
    if (!online) {
      if (state.status === 'signed-out') publish({ connectionStatus: 'offline' })
      else unavailable()
      return
    }
    publish({ connectionStatus: 'checking', ...(expired(state.session)
      ? { status: 'error', session: null, profile: null } : {}) })
    try {
      const session = await bounded(adapter.getSession(), timeout)
      if (ticket === generation) applySession(session)
    } catch (error) {
      if (ticket !== generation) return
      if (invalidSession(error)) clear('configured', 'error')
      else unavailable()
    }
  }

  function network(available: boolean) {
    if (!adapter) return
    online = available
    if (available) void refreshConnection()
    else {
      clearTimeout(scheduled)
      generation++
      profileVersion++
      publish({ connectionStatus: 'offline', ...(state.status === 'loading' ? { status: 'error' } : {}) })
    }
  }

  async function updateDisplayName(id: string, name: string) {
    if (!adapter || state.session?.user.id !== id || state.status !== 'signed-in' ||
      expired(state.session)) {
      return { error: 'Bitte erneut anmelden.' }
    }
    const version = ++profileVersion
    try {
      const profile = await bounded(adapter.updateProfile(id, name), timeout)
      if (version !== profileVersion) return { error: 'Sitzung oder Profil geändert. Bitte erneut prüfen.' }
      if (profile.id !== id || profile.display_name !== name) throw new Error()
      publish({ profile, profileError: null })
      return {}
    } catch (error) {
      if (version === profileVersion) {
        publish({ profile: null, profileError: 'Speicherstand unklar. Bitte das Profil erneut laden.' })
        void refreshConnection()
      }
      return { error: authErrorMessage(error) }
    }
  }

  return {
    snapshot: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    start(available: boolean) {
      if (!adapter) return
      online = available
      scheduled = setTimeout(() => void refreshConnection(), 0)
      const unsubscribe = adapter.onAuthStateChange(applySession)
      return () => { invalidate(); unsubscribe() }
    },
    network, refreshConnection, updateDisplayName,
  }
}
