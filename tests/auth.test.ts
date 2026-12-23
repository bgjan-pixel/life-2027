import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import type { Session } from '@supabase/supabase-js'
import {
  buildAuthRedirectUrl,
  cleanAuthCallbackUrl,
  parseAuthCallback,
} from '../src/lib/auth/authCallback.ts'
import {
  authStatusFromSession,
  connectionStatusFromSession,
} from '../src/lib/auth/authState.ts'
import {
  validateEmail,
  validateLogin,
  validatePassword,
  validateRegistration,
} from '../src/lib/auth/authValidation.ts'

test('Auth-Callbacks werden ohne Konflikt zur Hash-Navigation gelesen', () => {
  const callback = parseAuthCallback(
    'http://localhost:5173/?auth=reset&code=callback-code#/auth/reset',
  )

  assert.equal(callback.mode, 'reset')
  assert.equal(callback.code, 'callback-code')
  assert.equal(
    buildAuthRedirectUrl(
      'http://localhost:5173/#/settings',
      'confirm',
    ),
    'http://localhost:5173/?auth=confirm#/auth/confirm',
  )
  assert.equal(
    cleanAuthCallbackUrl(
      'http://localhost:5173/?auth=reset&code=callback-code#/auth/reset',
    ),
    '/#/auth/reset',
  )
})

test('Auth-Callback-Fehler werden verständlich weitergegeben', () => {
  const callback = parseAuthCallback(
    'http://localhost:5173/?auth=confirm&error=access_denied&error_description=Abgelaufen',
  )

  assert.equal(callback.mode, 'confirm')
  assert.equal(callback.error, 'access_denied')
  assert.equal(callback.errorDescription, 'Abgelaufen')
})

test('Anmelde-, Registrierungs- und Passwortvalidierung funktionieren', () => {
  assert.equal(validateEmail('person@example.com').valid, true)
  assert.equal(validateEmail('ungueltig').valid, false)
  assert.equal(validateLogin('person@example.com', 'x').valid, true)
  assert.equal(validateLogin('person@example.com', '').valid, false)
  assert.equal(validatePassword('Abcdef12').valid, true)
  assert.equal(validatePassword('abcdef12').valid, false)
  assert.equal(
    validateRegistration(
      'Testperson',
      'person@example.com',
      'Abcdef12',
      'Abcdef12',
    ).valid,
    true,
  )
  assert.equal(
    validateRegistration(
      'Testperson',
      'person@example.com',
      'Abcdef12',
      'Abcdef13',
    ).valid,
    false,
  )
})

test('Session-Zustände unterscheiden Anmeldung und Verbindung', () => {
  const session = { user: { id: 'test-user' } } as Session

  assert.equal(authStatusFromSession(null), 'signed-out')
  assert.equal(authStatusFromSession(session), 'signed-in')
  assert.equal(connectionStatusFromSession(null), 'configured')
  assert.equal(connectionStatusFromSession(session), 'connected')
})

test('Authentifizierung berührt keine lokalen Tracker-Daten', () => {
  const authContext = readFileSync(
    new URL('../src/lib/auth/AuthContext.tsx', import.meta.url),
    'utf8',
  )
  const authAdapter = readFileSync(
    new URL('../src/lib/auth/authAdapter.ts', import.meta.url),
    'utf8',
  )

  assert.doesNotMatch(authContext, /appStorage|life-2027\.data\.v2/)
  assert.doesNotMatch(authAdapter, /appStorage|life-2027\.data\.v2/)
})

test('Kontoeinstellungen verwenden die Auth-Password-Update-Methode', () => {
  const accountSettings = readFileSync(
    new URL('../src/components/AccountSettings.tsx', import.meta.url),
    'utf8',
  )

  assert.match(accountSettings, /auth\.updatePassword/)
})
