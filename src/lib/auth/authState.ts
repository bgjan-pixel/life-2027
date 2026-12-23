import type { Session } from '@supabase/supabase-js'
import type { AuthStatus, ConnectionStatus } from './types'

export function authStatusFromSession(
  session: Session | null,
): AuthStatus {
  return session ? 'signed-in' : 'signed-out'
}

export function connectionStatusFromSession(
  session: Session | null,
): ConnectionStatus {
  return session ? 'connected' : 'configured'
}
