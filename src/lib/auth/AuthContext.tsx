import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Session, User } from '@supabase/supabase-js'
import {
  supabase,
  supabaseClientResult,
} from '../supabase/client'
import {
  SupabaseAuthAdapter,
  type AuthAdapter,
} from './authAdapter'
import {
  buildAuthRedirectUrl,
  cleanAuthCallbackUrl,
  parseAuthCallback,
} from './authCallback'
import { authErrorMessage } from './authError'
import {
  authStatusFromSession,
  connectionStatusFromSession,
} from './authState'
import type {
  AuthActionResult,
  AuthContextValue,
  AuthProfile,
  AuthStatus,
  ConnectionStatus,
} from './types'
import { AuthContext } from './context'

interface AuthProviderProps {
  children: ReactNode
}
export function AuthProvider({ children }: AuthProviderProps) {
  const adapter = useMemo<AuthAdapter | null>(
    () => (supabase ? new SupabaseAuthAdapter(supabase) : null),
    [],
  )
  const [status, setStatus] = useState<AuthStatus>(
    adapter ? 'loading' : 'error',
  )
  const [session, setSession] = useState<Session | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<AuthProfile | null>(null)
  const [connectionStatus, setConnectionStatus] =
    useState<ConnectionStatus>(
      adapter ? 'checking' : 'configuration-error',
    )
  const [configurationError] = useState<string | null>(
    supabaseClientResult.error?.message ?? null,
  )
  const [callbackMode, setCallbackMode] = useState<
    'confirm' | 'reset' | null
  >(null)
  const [callbackError, setCallbackError] = useState<string | null>(null)

  const applySession = useCallback(
    (nextSession: Session | null) => {
      setSession(nextSession)
      setUser(nextSession?.user ?? null)
      setStatus(authStatusFromSession(nextSession))
      setConnectionStatus(
        nextSession
          ? 'checking'
          : adapter
            ? 'configured'
            : 'configuration-error',
      )
      if (!nextSession) setProfile(null)
    },
    [adapter],
  )

  const loadProfile = useCallback(
    async (userId: string) => {
      if (!adapter) return
      try {
        const nextProfile = await adapter.getProfile(userId)
        setProfile(nextProfile)
      } catch {
        setProfile(null)
      }
    },
    [adapter],
  )

  useEffect(() => {
    let active = true
    if (!adapter) {
      return
    }
    const currentAdapter = adapter

    const unsubscribe = currentAdapter.onAuthStateChange((nextSession) => {
      if (!active) return
      applySession(nextSession)
      if (nextSession) {
        void loadProfile(nextSession.user.id)
      }
    })

    async function initialize() {
      try {
        const callback = parseAuthCallback(window.location.href)
        setCallbackMode(callback.mode)

        if (callback.error) {
          setCallbackError(
            callback.errorDescription ??
              'Der Authentifizierungs-Link ist ungültig oder abgelaufen.',
          )
        }

        if (callback.code) {
          await currentAdapter.exchangeCodeForSession(callback.code)
        }

        const nextSession = await currentAdapter.getSession()
        if (!active) return
        applySession(nextSession)

        if (nextSession) {
          await loadProfile(nextSession.user.id)
          try {
            await currentAdapter.getUser()
            if (active) setConnectionStatus('connected')
          } catch {
            if (active) setConnectionStatus('offline')
          }
        } else {
          setConnectionStatus(connectionStatusFromSession(null))
        }

        if (callback.code || callback.error) {
          window.history.replaceState(
            null,
            '',
            cleanAuthCallbackUrl(window.location.href),
          )
        }
      } catch (error) {
        if (!active) return
        setCallbackError(authErrorMessage(error))
        setStatus('error')
        setConnectionStatus('offline')
      }
    }

    void initialize()
    return () => {
      active = false
      unsubscribe()
    }
  }, [adapter, applySession, loadProfile])

  const signUp = useCallback(
    async (
      displayName: string,
      email: string,
      password: string,
    ): Promise<AuthActionResult> => {
      if (!adapter) {
        return { error: 'Supabase ist nicht korrekt konfiguriert.' }
      }
      try {
        await adapter.signUp(
          displayName,
          email,
          password,
          buildAuthRedirectUrl(window.location.href, 'confirm'),
        )
        return {}
      } catch (error) {
        return { error: authErrorMessage(error) }
      }
    },
    [adapter],
  )

  const signIn = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      if (!adapter) {
        return { error: 'Supabase ist nicht korrekt konfiguriert.' }
      }
      try {
        await adapter.signIn(email, password)
        return {}
      } catch (error) {
        return { error: authErrorMessage(error) }
      }
    },
    [adapter],
  )

  const resendConfirmation = useCallback(
    async (email: string): Promise<AuthActionResult> => {
      if (!adapter) {
        return { error: 'Supabase ist nicht korrekt konfiguriert.' }
      }
      try {
        await adapter.resendConfirmation(
          email,
          buildAuthRedirectUrl(window.location.href, 'confirm'),
        )
        return {}
      } catch (error) {
        return { error: authErrorMessage(error) }
      }
    },
    [adapter],
  )

  const resetPassword = useCallback(
    async (email: string): Promise<AuthActionResult> => {
      if (!adapter) {
        return { error: 'Supabase ist nicht korrekt konfiguriert.' }
      }
      try {
        await adapter.resetPassword(
          email,
          buildAuthRedirectUrl(window.location.href, 'reset'),
        )
        return {}
      } catch (error) {
        return { error: authErrorMessage(error) }
      }
    },
    [adapter],
  )

  const updatePassword = useCallback(
    async (password: string): Promise<AuthActionResult> => {
      if (!adapter) {
        return { error: 'Supabase ist nicht korrekt konfiguriert.' }
      }
      try {
        await adapter.updatePassword(password)
        return {}
      } catch (error) {
        return { error: authErrorMessage(error) }
      }
    },
    [adapter],
  )

  const updateDisplayName = useCallback(
    async (displayName: string): Promise<AuthActionResult> => {
      if (!adapter || !user) {
        return { error: 'Du bist nicht angemeldet.' }
      }
      try {
        await adapter.updateDisplayName(displayName)
        const nextProfile = await adapter.updateProfile(
          user.id,
          displayName,
        )
        setProfile(nextProfile)
        return {}
      } catch (error) {
        return { error: authErrorMessage(error) }
      }
    },
    [adapter, user],
  )

  const signOut = useCallback(
    async (): Promise<AuthActionResult> => {
      if (!adapter) {
        return { error: 'Supabase ist nicht korrekt konfiguriert.' }
      }
      try {
        await adapter.signOut()
        applySession(null)
        return {}
      } catch (error) {
        return { error: authErrorMessage(error) }
      }
    },
    [adapter, applySession],
  )

  const refreshConnection = useCallback(async () => {
    if (!adapter) {
      setConnectionStatus('configuration-error')
      return
    }
    setConnectionStatus('checking')
    try {
      const nextSession = await adapter.getSession()
      if (!nextSession) {
        setConnectionStatus('configured')
        return
      }
      await adapter.getUser()
      setConnectionStatus('connected')
    } catch {
      setConnectionStatus('offline')
    }
  }, [adapter])

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      session,
      user,
      profile,
      connectionStatus,
      configurationError,
      callbackMode,
      callbackError,
      signUp,
      signIn,
      resendConfirmation,
      resetPassword,
      updatePassword,
      updateDisplayName,
      signOut,
      refreshConnection,
      clearCallback: () => {
        setCallbackMode(null)
        setCallbackError(null)
      },
    }),
    [
      status,
      session,
      user,
      profile,
      connectionStatus,
      configurationError,
      callbackMode,
      callbackError,
      signUp,
      signIn,
      resendConfirmation,
      resetPassword,
      updatePassword,
      updateDisplayName,
      signOut,
      refreshConnection,
    ],
  )

  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  )
}
