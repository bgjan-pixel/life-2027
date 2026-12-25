import type { Session, User } from '@supabase/supabase-js'

export type AuthStatus =
  | 'loading'
  | 'signed-out'
  | 'signed-in'
  | 'error'

export type ConnectionStatus =
  | 'configuration-error'
  | 'configured'
  | 'checking'
  | 'connected'
  | 'offline'

export type AuthCallbackMode = 'confirm' | 'reset'

export interface AuthProfile {
  id: string
  display_name: string
  avatar_url: string | null
  created_at: string
  updated_at: string
}

export interface AuthActionResult {
  error?: string
}

export interface AuthContextValue {
  status: AuthStatus
  session: Session | null
  user: User | null
  profile: AuthProfile | null
  profileError: string | null
  connectionStatus: ConnectionStatus
  configurationError: string | null
  callbackMode: AuthCallbackMode | null
  callbackPending: boolean
  callbackError: string | null
  signUp(
    displayName: string,
    email: string,
    password: string,
  ): Promise<AuthActionResult>
  signIn(email: string, password: string): Promise<AuthActionResult>
  resendConfirmation(email: string): Promise<AuthActionResult>
  resetPassword(email: string): Promise<AuthActionResult>
  updatePassword(password: string): Promise<AuthActionResult>
  updateDisplayName(displayName: string): Promise<AuthActionResult>
  signOut(): Promise<AuthActionResult>
  refreshConnection(): Promise<void>
  clearCallback(): void
}
