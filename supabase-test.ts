import { readFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'
import type { Database } from './src/types/database.ts'
import { SupabaseAuthAdapter } from './src/lib/auth/authAdapter.ts'
import { check, configuration, login, managed, passwordCycle, safeMessage, step } from './tests/supabaseHarness.ts'

async function run() {
  const mode = process.argv[2]
  check((mode === 'auth' || mode === 'rls' || mode === 'password') &&
    process.env.npm_lifecycle_event === 'test:supabase-' + mode &&
    !process.env.CI && !process.env.GITHUB_ACTIONS, 'Nur explizit lokal per npm starten')
  const config = await step('Testkonfiguration prüfen', async () =>
    configuration(readFileSync('.env.local', 'utf8'), process.env, mode))
  function client() {
    return createClient<Database>(config.url, config.publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    })
  }
  await managed(async defer => {
    const a = client()
    const idA = await login(a, config.a, defer)
    if (mode === 'password') {
      const adapter = new SupabaseAuthAdapter(a)
      await passwordCycle(config.a, password => adapter.updatePassword(password),
        password => managed(async close => {
          await login(client(), { ...config.a, password }, close)
        }))
      return
    }
    const b = client()
    const idB = await login(b, config.b, defer)
    check(idA !== idB, 'Identitäten müssen verschieden sein')
    if (mode === 'rls') {
      const { verifyIsolation } = await import('./tests/supabaseRls.ts')
      await verifyIsolation(client(), a, b, idA, idB)
    }
  })
}

run().then(() => console.log('Prüfung und Bereinigung erfolgreich.')).catch(error => {
  console.error(safeMessage(error))
  process.exitCode = 1
})
