import type {
  Session,
  SupabaseClient,
  User,
} from '@supabase/supabase-js'
import type { Database } from '../../types/database'
import type { AuthProfile } from './types'

export interface AuthAdapter {
  getSession(): Promise<Session | null>
  getUser(): Promise<User | null>
  onAuthStateChange(
    listener: (session: Session | null) => void,
  ): () => void
  signUp(
    displayName: string,
    email: string,
    password: string,
    redirectTo: string,
  ): Promise<void>
  signIn(email: string, password: string): Promise<void>
  resendConfirmation(email: string, redirectTo: string): Promise<void>
  resetPassword(email: string, redirectTo: string): Promise<void>
  exchangeCodeForSession(code: string): Promise<void>
  updatePassword(password: string): Promise<void>
  updateDisplayName(displayName: string): Promise<void>
  signOut(): Promise<void>
  getProfile(userId: string): Promise<AuthProfile | null>
  updateProfile(
    userId: string,
    displayName: string,
  ): Promise<AuthProfile>
}

export class SupabaseAuthAdapter implements AuthAdapter {
  private readonly client: SupabaseClient<Database>

  constructor(client: SupabaseClient<Database>) {
    this.client = client
  }

  async getSession(): Promise<Session | null> {
    const result = await this.client.auth.getSession()
    if (result.error) throw result.error
    return result.data.session
  }

  async getUser(): Promise<User | null> {
    const result = await this.client.auth.getUser()
    if (result.error) throw result.error
    return result.data.user
  }

  onAuthStateChange(
    listener: (session: Session | null) => void,
  ): () => void {
    const result = this.client.auth.onAuthStateChange(
      (_event, session) => listener(session),
    )
    return () => result.data.subscription.unsubscribe()
  }

  async signUp(
    displayName: string,
    email: string,
    password: string,
    redirectTo: string,
  ): Promise<void> {
    const result = await this.client.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectTo,
        data: { display_name: displayName },
      },
    })
    if (result.error) throw result.error
  }

  async signIn(email: string, password: string): Promise<void> {
    const result = await this.client.auth.signInWithPassword({
      email,
      password,
    })
    if (result.error) throw result.error
  }

  async resendConfirmation(
    email: string,
    redirectTo: string,
  ): Promise<void> {
    const result = await this.client.auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo: redirectTo },
    })
    if (result.error) throw result.error
  }

  async resetPassword(
    email: string,
    redirectTo: string,
  ): Promise<void> {
    const result = await this.client.auth.resetPasswordForEmail(email, {
      redirectTo,
    })
    if (result.error) throw result.error
  }

  async exchangeCodeForSession(code: string): Promise<void> {
    const result =
      await this.client.auth.exchangeCodeForSession(code)
    if (result.error) throw result.error
  }

  async updatePassword(password: string): Promise<void> {
    const result = await this.client.auth.updateUser({ password })
    if (result.error) throw result.error
  }

  async updateDisplayName(displayName: string): Promise<void> {
    const result = await this.client.auth.updateUser({
      data: { display_name: displayName },
    })
    if (result.error) throw result.error
  }

  async signOut(): Promise<void> {
    const result = await this.client.auth.signOut()
    if (result.error) throw result.error
  }

  async getProfile(userId: string): Promise<AuthProfile | null> {
    const result = await this.client
      .from('profiles')
      .select('id, display_name, avatar_url, created_at, updated_at')
      .eq('id', userId)
      .maybeSingle()
    if (result.error) throw result.error
    return result.data
  }

  async updateProfile(
    userId: string,
    displayName: string,
  ): Promise<AuthProfile> {
    const result = await this.client
      .from('profiles')
      .update({ display_name: displayName })
      .eq('id', userId)
      .select('id, display_name, avatar_url, created_at, updated_at')
      .single()
    if (result.error) throw result.error
    return result.data
  }
}
