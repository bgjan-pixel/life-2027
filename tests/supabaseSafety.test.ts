import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { configuration, login, managed, passwordCycle, type Client } from './supabaseHarness.ts'
import { denied, empty, links, tables } from './supabaseRls.ts'

const uid = '11111111-1111-4111-8111-111111111111'
const source = `VITE_SUPABASE_URL=https://test.invalid
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_fake_local
SUPABASE_TEST_EMAIL_A=a@example.invalid
SUPABASE_TEST_EMAIL_B=b@example.invalid
SUPABASE_TEST_PASSWORD_A=first
SUPABASE_TEST_PASSWORD_A=" # = $ ! "
SUPABASE_TEST_PASSWORD_B='x=y#z'
SUPABASE_SYNTHETIC_UID_A=${uid}
SUPABASE_SYNTHETIC_UID_B=22222222-2222-4222-8222-222222222222`
const { a, b } = configuration(source, {}, 'rls')

test('Lokale Tests verwenden eine feste Liste unabhängig von vollständiger Konfiguration', () => {
  const { scripts } = JSON.parse(readFileSync('package.json', 'utf8'))
  const files = ['taskRecurrence','sportStats','schoolCalculations','readingCalculations',
    'statistics','storage','storageSchema','supabaseConfig','auth','supabaseMigration','supabaseSafety','cloudModel','metrics','analytics']
  assert.equal(scripts.test, 'node --experimental-strip-types --test ' +
    files.map(file => 'tests/' + file + '.test.ts').join(' '))
  for (const hook of ['pretest','posttest','prebuild','postbuild','prelint','postlint']) {
    assert.equal(scripts[hook], undefined)
  }
  for (const mode of ['auth','rls','password']) {
    assert.equal(scripts['test:supabase-' + mode], 'node --experimental-strip-types supabase-test.ts ' + mode)
  }
  assert.doesNotMatch(readFileSync('.github/workflows/ci.yml', 'utf8'), /supabase-test|test:supabase/)
})

test('Node liest Anführungszeichen, Sonderzeichen und letzte Definition, Prozess hat Vorrang', () => {
  assert.equal(a.password, ' # = $ ! ')
  assert.equal(b.password, 'x=y#z')
  assert.equal(configuration(source, { SUPABASE_TEST_PASSWORD_B: ' override ' }, 'auth').b.password, ' override ')
  assert.throws(() => configuration(source, { SUPABASE_TEST_PASSWORD_B: '' }, 'auth'))
  assert.throws(() => configuration(source, { SUPABASE_TEST_EMAIL_B: a.email }, 'auth'))
  assert.throws(() => configuration(source, { SUPABASE_SYNTHETIC_UID_A: '' }, 'password'))
  assert.throws(() => configuration(source, { SUPABASE_SYNTHETIC_UID_B: '' }, 'rls'))
})

function fake(id: string, close: () => void) {
  const user = { id, email: a.email, email_confirmed_at: 'confirmed' }
  return { auth: {
    signInWithPassword: async () => ({ data: { user, session: { user } }, error: null }),
    signOut: async ({ scope }: { scope: string }) => {
      assert.equal(scope, 'local')
      close()
      return { error: null }
    },
  } } as unknown as Client
}

test('Falsche Identität B stoppt vor Schreibzugriffen und beide Abmeldungen laufen', async () => {
  const closed: string[] = []
  await assert.rejects(managed(async defer => {
    await login(fake(uid, () => closed.push('A')), a, defer)
    await login(fake(uid, () => { closed.push('B'); throw Error('private') }), b, defer)
  }), (error: Error) => {
    assert.match(error.message, /Anmeldung Konto B.*Identität.*\n.*Abmeldung Konto B/)
    assert.doesNotMatch(error.message, /private/)
    return true
  })
  assert.deepEqual(closed, ['B','A'])
})

test('Keine Wiederherstellung nach fehlgeschlagenem Wechsel', async () => {
  let calls = 0
  await assert.rejects(passwordCycle(a, async () => { calls++; throw Error() }, async () => {}), /Passwortwechsel/)
  assert.equal(calls, 1)
})

test('Genau eine Wiederherstellung und Verifikation beider Passwörter', async () => {
  const writes: string[] = []
  const checks: string[] = []
  await passwordCycle(a, async value => { writes.push(value) }, async value => { checks.push(value) })
  assert.equal(writes.length, 2)
  assert.equal(writes[1], a.password)
  assert.deepEqual(checks, writes)
})

test('Primärfehler bleibt bei fehlgeschlagener Wiederherstellung erhalten', async () => {
  let calls = 0
  await assert.rejects(passwordCycle(a, async () => {
    if (++calls === 2) throw Error('private')
  }, async () => { throw Error('private') }), /Temporäres Passwort.*\n.*Wiederherstellung/)
  assert.equal(calls, 2)
})

test('Nur erwartete SQL-Fehler und echte leere Ergebnisse gelten', () => {
  denied({ error: { code: '42501' } })
  assert.throws(() => denied({ error: { code: '23505' } }))
  assert.throws(() => denied({ error: null }))
  assert.throws(() => empty({ data: null, error: null }))
  assert.throws(() => empty({ data: [{}], error: null }))
})

test('RLS-Suite erfasst alle Tabellen und zusammengesetzten Fremdschlüssel', () => {
  const sql = ['001_phase7_3_profiles', '002_phase7_3_tracker_tables']
    .map(name => readFileSync('supabase/migrations/202612230' + name + '.sql', 'utf8')).join('\n')
  const schema = [...sql.matchAll(/create table if not exists public\.(\w+)/gi)].map(match => match[1])
  assert.equal(schema.length, 20)
  const extension=['006_personal','007_planner','008_alerts_focus'].map(name=>readFileSync('supabase/migrations/202612250'+name+'.sql','utf8')).join('\n')+readFileSync('supabase/migrations/202612260010_sync_model.sql','utf8')
  assert.deepEqual([...tables].sort(), [...schema,...Array.from(extension.matchAll(/create table public[.](\w+)/gi),v=>v[1])].sort())
  const keys = [...sql.matchAll(/alter table public\.(\w+)\s+add constraint \w+\s+foreign key \((\w+), user_id\)\s+references public\.(\w+)/gi)]
  assert.equal(keys.length, 14)
  const extra=Array.from(extension.matchAll(/constraint (focus|reminder)_\w+_fk foreign key \((\w+),user_id\) references public[.](\w+)/gi),m=>[m[1]==='focus'?'focus_sessions':'reminder_rules',m[2],m[3]])
  assert.equal(extra.length,6)
  assert.deepEqual(tables.flatMap(table => Object.entries(links[table] ?? {})
    .map(([field, parent]) => [table, field, parent])).sort(), keys.map(match => match.slice(1)).concat(extra).sort())
})

test('Beliebige Triggerfehler sind kein Isolationsnachweis', () => {
  assert.throws(() => denied({ error: { code: 'P0001', message: 'anderer Fehler' } }, 'P0001'))
})
