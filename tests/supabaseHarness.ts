import { parseEnv } from 'node:util'
import { validateSupabaseEnvironment } from '../src/lib/supabase/config.ts'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '../src/types/database.ts'

export type Client = SupabaseClient<Database>
export type Mode = 'auth' | 'rls' | 'password'
export type Account = { label: 'A' | 'B'; email: string; password: string; id?: string }

class SafeFailure extends Error {}
export function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new SafeFailure(message)
}

export function configuration(source: string, env: NodeJS.ProcessEnv, mode: Mode) {
  const values = { ...parseEnv(source), ...env }
  const config = validateSupabaseEnvironment({
    VITE_SUPABASE_URL: values.VITE_SUPABASE_URL,
    VITE_SUPABASE_PUBLISHABLE_KEY: values.VITE_SUPABASE_PUBLISHABLE_KEY,
  })
  function account(label: Account['label']): Account {
    const email = values['SUPABASE_TEST_EMAIL_' + label]?.trim().toLowerCase()
    const password = values['SUPABASE_TEST_PASSWORD_' + label]
    check(email && /^[^@\s]+@[^@\s]+$/.test(email) && password, 'Konfiguration Konto ' + label)
    const id = values['SUPABASE_SYNTHETIC_UID_' + label]?.toLowerCase()
    if (mode === 'rls' || (mode === 'password' && label === 'A')) {
      check(id && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id),
        'Freigabe für synthetisches Konto ' + label + ' fehlt')
    }
    return { label, email, password, id }
  }
  const a = account('A')
  const b = account('B')
  check(a.email !== b.email && (!a.id || a.id !== b.id), 'Getrennte Testkonten erforderlich')
  return { ...config, a, b }
}

export function safeMessage(error: unknown) {
  return error instanceof SafeFailure ? error.message : 'Unerwarteter Fehler (Details geschützt)'
}

export async function step<T>(name: string, action: () => Promise<T>): Promise<T> {
  try {
    return await action()
  } catch (error) {
    throw new SafeFailure(name + ': ' + safeMessage(error))
  }
}

type Cleanup = () => Promise<void>
export async function managed(action: (defer: (cleanup: Cleanup) => void) => Promise<void>) {
  const cleanups: Cleanup[] = []
  const errors: string[] = []
  try {
    await action(cleanup => cleanups.unshift(cleanup))
  } catch (error) {
    errors.push(safeMessage(error))
  }
  for (const cleanup of cleanups) {
    try {
      await cleanup()
    } catch (error) {
      errors.push('Bereinigung: ' + safeMessage(error))
    }
  }
  check(!errors.length, errors.join('\n'))
}

export async function login(client: Client, account: Account, defer: (cleanup: Cleanup) => void) {
  const { label, email, password, id } = account
  return step('Anmeldung Konto ' + label, async () => {
    const { data, error } = await client.auth.signInWithPassword({ email, password })
    if (data.session) defer(() => step('Abmeldung Konto ' + label, async () => {
      const result = await client.auth.signOut({ scope: 'local' })
      check(!result.error, 'Abmeldung fehlgeschlagen')
    }))
    check(!error, error?.code === 'invalid_credentials' ? 'Invalid login credentials' : 'Login abgelehnt')
    const user = data.user
    check(user?.id && data.session?.user.id === user.id && user.email?.toLowerCase() === email &&
      user.email_confirmed_at && (!id || id === user.id), 'Identität nicht bestätigt')
    return user.id
  })
}

export async function passwordCycle(
  account: Account,
  change: (password: string) => Promise<void>,
  verify: (password: string) => Promise<void>,
) {
  check(account.label === 'A' && account.id, 'Keine Freigabe für Konto A')
  const temporary = 'T9!' + crypto.randomUUID()
  let changed = false
  await managed(async defer => {
    await step('Passwortwechsel A (bei unklarem Status manuell prüfen)', () => change(temporary))
    changed = true
    defer(async () => {
      if (!changed) return
      await step('Wiederherstellung A fehlgeschlagen, manueller Reset erforderlich',
        () => change(account.password))
      changed = false
    })
    await step('Temporäres Passwort A', () => verify(temporary))
  })
  await step('Wiederhergestelltes Passwort A', () => verify(account.password))
}
