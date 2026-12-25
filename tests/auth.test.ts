import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import type { AuthAdapter } from '../src/lib/auth/authAdapter.ts'
import { SupabaseAuthAdapter } from '../src/lib/auth/authAdapter.ts'
import { authErrorMessage } from '../src/lib/auth/authError.ts'
import type { AuthProfile } from '../src/lib/auth/types.ts'
import type { Session } from '@supabase/supabase-js'
import {
  callbackAttempt,
  matchesReceipt,
  pageFromHash,
  buildAuthRedirectUrl,
  cleanAuthCallbackUrl,
  parseAuthCallback,
} from '../src/lib/auth/authCallback.ts'
import {
  createAuthState,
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
  assert.equal(callback.error, true)
  assert.doesNotMatch(JSON.stringify(callback), /Abgelaufen|access_denied/)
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
  assert.equal(connectionStatusFromSession(session), 'checking')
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


function session(id: string, token = id) {
  return { access_token: token, refresh_token: 'mock', expires_in: 3600, token_type: 'bearer',
    user: { id, aud: 'test', created_at: 'mock', app_metadata: {}, last_sign_in_at: id, user_metadata: { display_name: 'Alt' } } } as Session
}

function profile(id: string, display_name = id) {
  return { id, display_name } as AuthProfile
}

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>(done => { resolve = done })
  return { promise, resolve }
}

const tick = () => new Promise(resolve => setTimeout(resolve, 0))

function fixture(initial: Session | null = null, overrides: Partial<AuthAdapter> = {}, timeout = 1000) {
  let current = initial
  let listener: (value: Session | null, event: string) => void = () => {}
  let calls = 0
  const adapter = {
    onAuthStateChange(fn) {
      listener = fn
      return () => { listener = () => {} }
    },
    async getSession() { return current },
    async getUser() { calls++; return current?.user ?? null },
    async getProfile(id) { return profile(id) },
    async updateProfile(id, name) { return profile(id, name) },
    ...overrides,
  } as AuthAdapter
  const store = createAuthState(adapter, timeout)
  const stop = store.start(true)
  return {
    ...store, adapter, stop, calls: () => calls,
    emit(value: Session | null, event = 'SIGNED_IN') {
      current = value
      listener(value, event)
    },
  }
}

test('Login, Tokenwechsel, Recovery und Passwortänderung prüfen außerhalb des Callbacks', async () => {
  const app = fixture()
  await tick()
  assert.equal(app.snapshot().status, 'signed-out')
  assert.equal(app.snapshot().connectionStatus, 'configured')
  for (const [index, event] of ['SIGNED_IN', 'TOKEN_REFRESHED', 'PASSWORD_RECOVERY', 'USER_UPDATED'].entries()) {
    app.emit(session('A', String(index)), event)
    assert.equal(app.calls(), index)
    assert.equal(app.snapshot().connectionStatus, 'checking')
    await tick()
    assert.equal(app.snapshot().connectionStatus, 'connected')
    assert.equal(app.snapshot().profile?.id, 'A')
  }
  app.emit(session('A', '3'))
  await tick()
  assert.equal(app.calls(), 4)
  app.emit(null, 'SIGNED_OUT')
  assert.equal(app.snapshot().session, null)
  assert.equal(app.snapshot().profile, null)
  assert.equal(app.snapshot().connectionStatus, 'configured')
  app.stop?.()
})

test('Wiederherstellung und INITIAL_SESSION prüfen die Sitzung nur einmal', async () => {
  const app = fixture(session('A'))
  app.emit(session('A'), 'INITIAL_SESSION')
  await tick()
  await tick()
  assert.equal(app.calls(), 1)
  assert.equal(app.snapshot().profile?.display_name, 'A')
})

test('Verspätete initiale Sitzung und Benutzerabfrage überschreiben Konto B nicht', async () => {
  const pending = deferred<Session | null>()
  const user = deferred<Session['user']>()
  const app = fixture(null, { getSession: () => pending.promise, getUser: () => user.promise })
  await tick()
  app.emit(session('A'))
  await tick()
  app.adapter.getUser = async () => session('B').user
  app.emit(session('B'))
  await tick()
  pending.resolve(session('A'))
  user.resolve(session('A').user)
  await tick()
  assert.equal(app.snapshot().session?.user.id, 'B')
  assert.equal(app.snapshot().profile?.id, 'B')
})

test('Verspätete Profilantwort nach Wechsel und Abmeldung wird verworfen', async () => {
  const old = deferred<AuthProfile>()
  const app = fixture(null, { getProfile: async id => id === 'A' ? old.promise : profile(id) })
  app.emit(session('A'))
  await tick()
  app.emit(session('B'))
  assert.equal(app.snapshot().profile, null)
  await tick()
  old.resolve(profile('A'))
  await tick()
  assert.equal(app.snapshot().profile?.id, 'B')
  const save = deferred<AuthProfile>()
  app.adapter.updateProfile = () => save.promise
  const result = app.updateDisplayName('B', 'Neu')
  app.emit(null, 'SIGNED_OUT')
  save.resolve(profile('B', 'Neu'))
  assert.ok((await result).error)
  assert.equal(app.snapshot().profile, null)
})

test('Offline, Reconnect und manuelle Wiederholung nach Netzwerkfehler', async () => {
  const app = fixture(null, { getUser: async () => { throw new TypeError('fetch') } })
  app.emit(session('A'))
  await tick()
  assert.equal(app.snapshot().connectionStatus, 'offline')
  assert.equal(app.snapshot().status, 'signed-in')
  app.adapter.getUser = async () => session('A').user
  app.network(true)
  await tick()
  await tick()
  assert.equal(app.snapshot().connectionStatus, 'connected')
  app.network(false)
  assert.equal(app.snapshot().connectionStatus, 'offline')
  app.network(true)
  await app.refreshConnection()
  await tick()
  assert.equal(app.snapshot().profile?.id, 'A')
})

test('Hängende Initialisierung endet und lässt sich erneut prüfen', async () => {
  const app = fixture(null, { getSession: () => new Promise(() => {}) }, 5)
  await new Promise(resolve => setTimeout(resolve, 30))
  assert.equal(app.snapshot().status, 'error')
  assert.equal(app.snapshot().connectionStatus, 'offline')
  app.adapter.getSession = async () => null
  await app.refreshConnection()
  assert.equal(app.snapshot().status, 'signed-out')
})

test('Ungültige, abgelaufene oder fremde Sitzung wird nicht als aktiv geführt', async () => {
  for (const getUser of [async () => { throw { status: 401 } }, async () => null,
    async () => session('B').user]) {
    const app = fixture(null, { getUser })
    app.emit(session('A'))
    await tick()
    assert.equal(app.snapshot().session, null)
    assert.equal(app.snapshot().status, 'error')
    assert.equal(app.snapshot().connectionStatus, 'connected')
  }
  const app = fixture()
  app.emit({ ...session('A'), expires_at: 1 })
  await tick()
  assert.equal(app.snapshot().session, null)
})

test('Profiländerung verwendet nur die bestätigte Profilzeile und ignoriert alte Leseantworten', async () => {
  const pending = deferred<AuthProfile>()
  const app = fixture(null, { getProfile: () => pending.promise })
  app.emit(session('A'))
  await tick()
  assert.deepEqual(await app.updateDisplayName('A', 'Neu'), {})
  pending.resolve(profile('A', 'Alt'))
  await tick()
  assert.equal(app.snapshot().profile?.display_name, 'Neu')
  assert.equal(app.snapshot().session?.user.user_metadata.display_name, 'Alt')
})

test('Unklare Schreibantwort wird als Fehler gemeldet und der Serverstand erneut gelesen', async () => {
  let stored = 'Alt'
  const app = fixture(null, {
    async updateProfile(_id, name) { stored = name; throw new Error('private') },
    async getProfile(id) { return profile(id, stored) },
  })
  app.emit(session('A'))
  await tick()
  const result = await app.updateDisplayName('A', 'Neu')
  assert.ok(result.error)
  assert.doesNotMatch(result.error, /private/)
  await tick()
  await tick()
  assert.equal(app.snapshot().profile?.display_name, 'Neu')
  app.adapter.updateProfile = async () => profile('B', 'Falsch')
  assert.ok((await app.updateDisplayName('A', 'Falsch')).error)
})

test('Fehlendes Profil zeigt keinen alten Metadatenwert und erholt sich beim Neuladen', async () => {
  const app = fixture(null, { getProfile: async () => null })
  app.emit(session('A'))
  await tick()
  assert.ok(app.snapshot().profileError)
  assert.equal(app.snapshot().profile, null)
  assert.equal(app.snapshot().connectionStatus, 'connected')
  app.adapter.getProfile = async id => profile(id)
  await app.refreshConnection()
  await tick()
  assert.equal(app.snapshot().profileError, null)
  assert.equal(app.snapshot().profile?.id, 'A')
})

test('Beide Hash-Formen und Query-Callbacks führen zur gleichen internen Seite', () => {
  for (const mode of ['reset', 'confirm']) {
    for (const hash of ['#/auth/' + mode, '#/auth-' + mode]) {
      assert.equal(pageFromHash(hash), 'auth-' + mode)
      assert.equal(parseAuthCallback('https://test.invalid/' + hash).mode, mode)
      assert.equal(callbackAttempt('https://test.invalid/' + hash).pending, false)
      assert.equal(parseAuthCallback('https://test.invalid/' + hash + '?code=mock').code, 'mock')
    }
    assert.equal(cleanAuthCallbackUrl('https://test.invalid/?keep=1&auth=' + mode +
      '&code=mock&sb_flow_id=flow'), '/?keep=1#/auth/' + mode)
  }
})

test('PKCE wird einmal verarbeitet, Reload ist an Konto, Anmeldung und Frist gebunden', async () => {
  const attempt = callbackAttempt('https://test.invalid/?auth=reset&code=mock&sb_flow_id=flow')
  let calls = 0
  const exchange = async (code: string, flow?: string) => {
    calls++
    assert.equal(code, 'mock')
    assert.equal(flow, 'flow')
    return session('A')
  }
  const [receipt, second] = await Promise.all([attempt.run(exchange), attempt.run(exchange)])
  assert.equal(calls, 1)
  assert.ok(receipt)
  assert.equal(receipt, second)
  assert.equal(matchesReceipt(receipt, session('A')), true)
  assert.equal(matchesReceipt(receipt, session('B')), false)
  assert.equal(matchesReceipt({ ...receipt, login: 'other' }, session('A')), false)
  assert.equal(matchesReceipt({ ...receipt, until: 0 }, session('A')), false)
})

test('Fehlerlinks und Direktaufrufe lösen keinen Austausch aus, verbrauchte Codes keinen Erfolg', async () => {
  let calls = 0
  const exchange = async () => { calls++; throw Error('private') }
  for (const path of ['#/auth-reset', '?auth=confirm', '?auth=reset&code=x#/auth/confirm',
    '?code=x&error_code=otp_expired', '#error=access_denied&error_description=private',
    '?code=x&code=y', '#/auth/reset?access_token=private']) {
    const url = 'https://test.invalid/' + path
    assert.equal(await callbackAttempt(url).run(exchange), null)
    assert.doesNotMatch(cleanAuthCallbackUrl(url), /private|error|code=/)
  }
  assert.equal(calls, 0)
  const attempt = callbackAttempt('https://test.invalid/?auth=confirm&code=used')
  assert.equal(await attempt.run(exchange), null)
  assert.equal(await attempt.run(exchange), null)
  assert.equal(calls, 1)
  assert.doesNotMatch(authErrorMessage(Error('private')), /private/)
})

test('SDK-Adapter verwendet passende Redirects für Registrierung, erneute Mail und Reset', async () => {
  const calls: unknown[] = []
  const track = async (...args: unknown[]) => { calls.push(args); return { error: null } }
  const adapter = new SupabaseAuthAdapter({ auth: {
    signUp: track, resend: track, resetPasswordForEmail: track,
  } } as never)
  const base = 'https://test.invalid/?code=private#/settings'
  const confirm = buildAuthRedirectUrl(base, 'confirm')
  const reset = buildAuthRedirectUrl(base, 'reset')
  const email = 'a@example.invalid'
  await adapter.signUp('Test', email, 'mock', confirm)
  await adapter.resendConfirmation(email, confirm)
  await adapter.resetPassword(email, reset)
  assert.deepEqual(calls, [
    [{ email, password: 'mock', options: { emailRedirectTo: confirm, data: { display_name: 'Test' } } }],
    [{ type: 'signup', email, options: { emailRedirectTo: confirm } }],
    [email, { redirectTo: reset }],
  ])
  assert.equal(reset, 'https://test.invalid/?auth=reset#/auth/reset')
})


test('Abmeldung während einer Prüfung verwirft auch die verspätete Fehlerantwort', async () => {
  const request = deferred<Session['user'] | null>()
  const app = fixture(null, { getUser: () => request.promise })
  app.emit(session('A'))
  await tick()
  app.emit(null, 'SIGNED_OUT')
  request.resolve(null)
  await tick()
  assert.equal(app.snapshot().status, 'signed-out')
  assert.equal(app.snapshot().connectionStatus, 'configured')
})

test('Offline ablaufende Sitzung verschwindet bis zur erfolgreichen Wiederherstellung', async () => {
  const app = fixture()
  app.emit({ ...session('A'), expires_at: (Date.now() + 20) / 1000 })
  app.network(false)
  await new Promise(resolve => setTimeout(resolve, 50))
  assert.equal(app.snapshot().session, null)
  assert.equal(app.snapshot().connectionStatus, 'offline')
  app.emit(session('B'))
  app.network(true)
  await tick()
  await tick()
  assert.equal(app.snapshot().profile?.id, 'B')
})

test('SDK-Adapter leitet Events weiter und meldet das Abo beim Abbau ab', async () => {
  const events: string[] = []
  const current = session('A')
  const adapter = new SupabaseAuthAdapter({ auth: {
    onAuthStateChange(listener: (event: string, value: Session) => void) {
      listener('TOKEN_REFRESHED', current)
      return { data: { subscription: { unsubscribe: () => events.push('stop') } } }
    },
    async exchangeCodeForSession(code: string, options: { flowId: string }) {
      assert.equal(code, 'mock')
      assert.equal(options.flowId, 'flow')
      return { data: { session: current }, error: null }
    },
    async signInWithPassword() { return { error: Error('invalid login credentials') } },
    async updateUser() { return { error: Error('password') } },
    async signOut() { return { error: null } },
  } } as never)
  const stop = adapter.onAuthStateChange((value, event) => {
    assert.equal(value, current)
    events.push(event)
  })
  stop()
  assert.deepEqual(events, ['TOKEN_REFRESHED', 'stop'])
  assert.equal(await adapter.exchangeCodeForSession('mock', 'flow'), current)
  await assert.rejects(adapter.signIn('a@example.invalid', 'mock'), /invalid login credentials/)
  await assert.rejects(adapter.updatePassword('mock'), /password/)
  await adapter.signOut()
})

test('Konfigurationsfehler bleibt auch bei Netzwerkereignissen erhalten', async () => {
  const app = createAuthState(null)
  app.network(false)
  app.network(true)
  await app.refreshConnection()
  assert.equal(app.snapshot().connectionStatus, 'configuration-error')
})
