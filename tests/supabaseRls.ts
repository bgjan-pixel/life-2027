import { isDeepStrictEqual } from 'node:util'
import type { Database } from '../src/types/database.ts'
import { check, managed, step, type Client } from './supabaseHarness.ts'

type Table = keyof Database['public']['Tables']
type Row = Record<string, unknown>
type Result = { data: unknown; error: { code: string; message: string } | null }
const date = '2027-01-01'
const category = { name: 'RLS-Test', color: '#AA96C1' }
const named = { ...category, icon: 'Sparkles' }
const term = { school_year: '2026/27', term: '1' }

// Parents precede children. The optional grade/exam cycle starts unlinked.
const fixtures = {
  habits: { ...named, start_date: date },
  habit_frequency_history: { from_date: date, frequency_type: 'daily' },
  habit_entries: { entry_date: date },
  task_categories: category,
  school_subjects: { ...named, ...term, grading_system: 'grades', weighting_mode: 'equal' },
  tasks: { title: 'RLS-Test', due_date: date, source: 'school' },
  task_completion_history: { occurrence_date: date, completed_at: date + 'T12:00:00Z' },
  sport_categories: named,
  sport_activities: { activity_date: date },
  school_grades: { ...term, value: 2, grade_date: date, performance_type: 'Test' },
  school_exams: { exam_type: 'Test', exam_date: date },
  school_learning_sessions: { session_date: date, duration_minutes: 5 },
  school_timetable_entries: { weekday: 1, start_time: '10:00', end_time: '11:00', week_type: 'both' },
  school_holidays: { name: 'RLS-Test', start_date: date, end_date: date },
  school_learning_timers: { running: false },
  reading_books: { title: 'RLS-Test', author: 'Test', reading_status: 'reading' },
  reading_progress_entries: { page: 1, progress_date: date },
  reading_goals: { goal_year: 2099, books: 1 },
  user_settings: { settings: { synthetic: true } },
  profiles: { display_name: 'RLS-Test' },
} satisfies Record<Table, Row>

export const tables = Object.keys(fixtures) as Table[]
export const links: Partial<Record<Table, Record<string, Table>>> = {
  habit_entries: { habit_id: 'habits' },
  habit_frequency_history: { habit_id: 'habits' },
  tasks: { category_id: 'task_categories', subject_id: 'school_subjects' },
  task_completion_history: { task_id: 'tasks' },
  sport_activities: { category_id: 'sport_categories' },
  school_grades: { subject_id: 'school_subjects', exam_id: 'school_exams' },
  school_exams: { subject_id: 'school_subjects', linked_grade_id: 'school_grades' },
  school_learning_sessions: { subject_id: 'school_subjects' },
  school_timetable_entries: { subject_id: 'school_subjects' },
  school_learning_timers: { subject_id: 'school_subjects' },
  reading_progress_entries: { book_id: 'reading_books' },
}

export function denied(result: { error: { code: string; message?: string } | null }, code = '42501') {
  check(result.error?.code === code, 'Erwarteter SQLSTATE ' + code + ' fehlt')
  if (code === 'P0001') check(result.error.message === 'Unbekanntes Schulfach fuer Note.',
    'Unerwarteter Triggerfehler')
}

export function empty(result: { data: unknown[] | null; error: unknown }) {
  check(!result.error && result.data?.length === 0, 'Leere Ergebnismenge erwartet')
}

function one(result: Result, expected: Row) {
  check(!result.error && Array.isArray(result.data) && result.data.length === 1,
    'Genau eine Zeile erwartet')
  const row: Row = result.data[0]
  check(Object.entries(expected).every(([key, value]) => isDeepStrictEqual(row[key], value)),
    'Zeileninhalt weicht ab')
  return row
}

function account(client: Client, uid: string, label: string) {
  const ids = new Map(tables.map(table => [table, crypto.randomUUID() as string]))
  ids.set('profiles', uid)
  ids.set('school_learning_timers', uid)
  ids.set('user_settings', uid)
  return { client, uid, label, id: (table: Table) => ids.get(table)! }
}

export async function verifyIsolation(anon: Client, a: Client, b: Client, idA: string, idB: string) {
  const users = [account(a, idA, 'A'), account(b, idB, 'B')]
  const marker = 'rls-' + crypto.randomUUID()
  const gradeIds: string[] = []
  let passed = 0
  async function probe(name: string, action: () => Promise<void>) {
    await step(name, action)
    passed++
  }

  await managed(async defer => {
    for (const table of tables) {
      const profile = table === 'profiles'
      const owner = profile ? 'id' : 'user_id'
      const key = table === 'school_learning_timers' || table === 'user_settings' ? 'user_id' : 'id'
      const singleton = key === owner
      const refs = Object.entries(links[table] ?? {}) as [string, Table][]
      const ids = table === 'school_grades' ? gradeIds : []
      ids.push(...users.map(user => user.id(table)))
      // Dynamic probes also submit fields intentionally excluded from ProfileUpdate.
      const from = (client: Client) => client.from(table as Exclude<Table, 'profiles'>)
      const created = new Set<string>()
      const originals = new Map<string, Row>()
      const gradeCode = table === 'school_grades' ? 'P0001' : '42501'
      const patch = { device_id: marker + '-updated' }
      const payload = (user: typeof users[number]): Row => ({
        ...fixtures[table], [key]: user.id(table), [owner]: user.uid, device_id: marker,
        ...Object.fromEntries(refs.filter(([field]) => field !== 'exam_id')
          .map(([field, parent]) => [field, user.id(parent)])),
      })
      const extra = (user: typeof users[number]) => {
        const row = payload(user)
        if (!singleton) {
          row.id = crypto.randomUUID()
          ids.push(String(row.id))
        }
        return row
      }

      for (const user of users) {
        await step(table + ' Ausgangszustand ' + user.label, async () => {
          const result = await from(user.client).select('*').in(key, ids)
          if (profile) originals.set(user.uid, one(result, { id: user.uid }))
          else empty(result)
        })
      }

      // Register before any writes, including negative probes with uncertain outcomes.
      for (const user of users) {
        const db = () => from(user.client)
        const original = originals.get(user.uid)
        defer(() => step(table + ' Endkontrolle ' + user.label, async () => {
          const result = await db().select('*').in(key, ids)
          if (original) one(result, original)
          else empty(result)
        }))
      }
      for (const user of users) {
        const db = () => from(user.client)
        const original = originals.get(user.uid)
        const id = user.id(table)
        if (original) defer(() => step('Profil wiederherstellen ' + user.label, async () => {
          const result = await db().select('*').eq(key, id)
          check(!result.error, 'Profilstatus unklar')
          if (result.data?.length) one(result, original)
          else one(await db().insert(original).select(), original)
        }))
        defer(() => step(table + ' Bereinigung ' + user.label, async () => {
          const result = await db().delete().in(key, ids).eq(owner, user.uid)
            .in('device_id', [marker, patch.device_id]).select()
          if (created.has(id)) {
            one(result, { [key]: id, [owner]: user.uid, ...patch })
            passed++
          } else empty(result)
        }))
      }

      const anonymous = () => from(anon)
      const target = ids[0]

      await probe(table + ' anonym INSERT', async () => denied(await anonymous().insert(extra(users[0]))))

      for (const [i, user] of users.entries()) {
        const other = users[1 - i]
        const db = () => from(user.client)
        const id = user.id(table)
        const name = table + ' ' + user.label
        const original = originals.get(user.uid)
        if (original) await step(name + ' Profil sichern und freigeben', async () => {
          one(await db().delete().eq(key, id).eq('revision', String(original.revision)).select(), original)
        })
        if (table === 'school_learning_timers') {
          await probe(name + ' INSERT subject_id', async () =>
            denied(await db().insert({ ...payload(user), subject_id: other.id('school_subjects') }), '23503'))
        }
        await probe(name + ' eigenes INSERT', async () => {
          one(await db().insert(payload(user)).select(), { [key]: id, [owner]: user.uid, device_id: marker })
          created.add(id)
        })
        await probe(name + ' eigenes UPDATE', async () => {
          one(await db().update(patch).eq(key, id).select(), { [key]: id, [owner]: user.uid, ...patch })
        })
      }
      await probe(table + ' anonym SELECT', async () => denied(await anonymous().select().eq(key, target)))
      await probe(table + ' anonym UPDATE', async () =>
        denied(await anonymous().update({ device_id: marker }).eq(key, target)))
      await probe(table + ' anonym DELETE', async () => denied(await anonymous().delete().eq(key, target)))

      for (const [i, user] of users.entries()) {
        const other = users[1 - i]
        const db = () => from(user.client)
        const id = user.id(table)
        const foreign = other.id(table)
        const name = table + ' ' + user.label
        await probe(name + ' fremdes SELECT', async () => empty(await db().select().eq(key, foreign)))
        await probe(name + ' fremdes UPDATE', async () =>
          empty(await db().update({ device_id: marker }).eq(key, foreign).select()))
        await probe(name + ' fremdes DELETE', async () => empty(await db().delete().eq(key, foreign).select()))
        await probe(name + ' falscher Eigentümer', async () => denied(await db().insert(extra(other)), gradeCode))
        await probe(name + ' Eigentümerwechsel', async () =>
          denied(await db().update({ [owner]: other.uid } as Row).eq(key, id), gradeCode))
        for (const [field, parent] of refs) {
          if (field === 'exam_id') continue // tested after exams exist
          const code = table === 'school_grades' ? 'P0001' : '23503'
          const change: Row = { [field]: other.id(parent) }
          if (!singleton) await probe(name + ' INSERT ' + field, async () =>
            denied(await db().insert({ ...extra(user), ...change }), code))
          await probe(name + ' UPDATE ' + field, async () =>
            denied(await db().update(change).eq(key, id), code))
        }
        if (table === 'school_exams') {
          const grades = () => user.client.from('school_grades')
          const exam_id = other.id(table)
          const grade = user.id('school_grades')
          await probe('school_grades ' + user.label + ' UPDATE exam_id', async () =>
            denied(await grades().update({ exam_id }).eq('id', grade), '23503'))
          await probe('school_grades ' + user.label + ' INSERT exam_id', async () => {
            const source = one(await grades().select().eq('id', grade), { ...patch })
            const extraGrade = crypto.randomUUID()
            gradeIds.push(extraGrade)
            denied(await grades().insert({ ...source, id: extraGrade, exam_id }), '23503')
          })
        }
      }
      for (const user of users) await probe(table + ' eigenes SELECT ' + user.label, async () => {
        one(await from(user.client).select().eq(key, user.id(table)),
          { [key]: user.id(table), [owner]: user.uid, ...patch })
      })
    }
  })
  console.log(passed + ' RLS-Prüfungen erfolgreich, 40 Endkontrollen bestanden.')
}
