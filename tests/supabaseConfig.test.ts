import assert from 'node:assert/strict'
import test from 'node:test'
import {
  SupabaseConfigurationError,
  validateSupabaseEnvironment,
} from '../src/lib/supabase/config.ts'

test('gültige Supabase-Umgebungsvariablen werden akzeptiert', () => {
  const config = validateSupabaseEnvironment({
    VITE_SUPABASE_URL: 'https://project-ref.supabase.co',
    VITE_SUPABASE_PUBLISHABLE_KEY:
      'sb_publishable_test_key_1234567890',
  })

  assert.equal(config.url, 'https://project-ref.supabase.co')
  assert.equal(
    config.publishableKey,
    'sb_publishable_test_key_1234567890',
  )
})

test('fehlende Supabase-Variablen erzeugen verständlichen Fehler', () => {
  assert.throws(
    () => validateSupabaseEnvironment({}),
    SupabaseConfigurationError,
  )
})

test('ungültige URL und nicht öffentliche Keys werden abgelehnt', () => {
  assert.throws(
    () =>
      validateSupabaseEnvironment({
        VITE_SUPABASE_URL: 'not-a-url',
        VITE_SUPABASE_PUBLISHABLE_KEY:
          'sb_publishable_test_key_1234567890',
      }),
    SupabaseConfigurationError,
  )
  assert.throws(
    () =>
      validateSupabaseEnvironment({
        VITE_SUPABASE_URL: 'https://project-ref.supabase.co',
        VITE_SUPABASE_PUBLISHABLE_KEY: 'secret-service-role-key',
      }),
    SupabaseConfigurationError,
  )
})
