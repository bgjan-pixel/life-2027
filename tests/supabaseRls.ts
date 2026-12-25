import { check, managed, step, type Client } from './supabaseHarness.ts'

const tableNames = [
  'profiles',
  'habits',
  'habit_frequency_history',
  'habit_entries',
  'task_categories',
  'tasks',
  'task_completion_history',
  'sport_categories',
  'sport_activities',
  'school_subjects',
  'school_grades',
  'school_exams',
  'school_learning_sessions',
  'school_timetable_entries',
  'school_holidays',
  'school_learning_timers',
  'reading_books',
  'reading_progress_entries',
  'reading_goals',
  'user_settings',
] as const

export function denied(result: { error: { code: string } | null }, code = '42501') {
  check(result.error?.code === code, 'Erwarteter SQLSTATE ' + code + ' fehlt')
}

export function empty(result: { data: unknown[] | null; error: unknown }) {
  check(!result.error && result.data?.length === 0, 'Leere Ergebnismenge erwartet')
}

export async function verifyIsolation(anon: Client, a: Client, b: Client, idA: string, idB: string) {
  const users = [
    { client: a, id: idA, label: 'A', habit: crypto.randomUUID() },
    { client: b, id: idB, label: 'B', habit: crypto.randomUUID() },
  ]
  for (const table of tableNames) {
    await step('Anonym ' + table, async () => {
      denied(await anon.from(table).select('*').limit(1))
    })
    for (const user of users) {
      await step(user.label + ' liest ' + table, async () => {
        const result = await user.client.from(table).select('*').limit(1)
        check(!result.error, 'Lesen fehlgeschlagen')
      })
    }
  }

  await managed(async defer => {
    const base = {
      name: 'Synthetischer Integrationstest', icon: 'Sparkles', color: '#AA96C1',
      start_date: '2027-01-01', is_main: false, is_archived: false, is_example: false,
    }
    const ids = users.map(user => user.habit)
    for (const { client, id, label, habit } of users) {
      await step(label + ' eigenes Profil', async () => {
        const result = await client.from('profiles').select('id').eq('id', id).single()
        check(!result.error && result.data?.id === id, 'Profil fehlt')
      })
      let inserted = false
      defer(() => step(label + ' Testdaten löschen', async () => {
        const result = await client.from('habits').delete().in('id', ids).select('id')
        check(!result.error && (!inserted || result.data?.some(row => row.id === habit)),
          'Löschung nicht bestätigt')
        empty(await client.from('habits').select('id').in('id', ids))
      }))
      await step(label + ' Habit anlegen', async () => {
        const result = await client.from('habits').insert({ ...base, id: habit, user_id: id })
        check(!result.error, 'Anlegen fehlgeschlagen')
        inserted = true
      })
    }

    for (const [index, user] of users.entries()) {
      const { client, label, id, habit } = user
      const other = users[1 - index]
      const profile = () => client.from('profiles')
      const habits = () => client.from('habits')
      const probe = (name: string, action: () => Promise<void>) => step(label + ' ' + name, action)
      await probe('fremdes Profil lesen', async () =>
        empty(await profile().select('id').eq('id', other.id)))
      await probe('fremdes Profil ändern', async () => {
        const original = await other.client.from('profiles').select('display_name').eq('id', other.id).single()
        check(!original.error && original.data, 'Profil fehlt')
        empty(await profile().update({ display_name: original.data.display_name }).eq('id', other.id).select('id'))
      })
      await probe('fremdes Profil anlegen', async () =>
        denied(await profile().insert({ id: other.id, display_name: 'Synthetischer Test' })))
      await probe('fremdes Habit lesen', async () =>
        empty(await habits().select('id').eq('id', other.habit)))
      await probe('fremdes Habit ändern', async () =>
        empty(await habits().update({ name: 'Test' }).eq('id', other.habit).select('id')))
      await probe('fremdes Habit löschen', async () =>
        empty(await habits().delete().eq('id', other.habit).select('id')))
      await probe('fremden Eigentümer eintragen', async () => {
        const extra = crypto.randomUUID()
        ids.push(extra)
        denied(await habits().insert({ ...base, id: extra, user_id: other.id }))
      })
      await probe('Eigentümer wechseln', async () =>
        denied(await habits().update({ user_id: other.id }).eq('id', habit).select('id')))
      await probe('fremder Fremdschlüssel', async () =>
        denied(await client.from('habit_entries').insert({
          id: crypto.randomUUID(), habit_id: other.habit, user_id: id, entry_date: '2027-01-01',
        }), '23503'))
    }
    for (const { client, id, label, habit } of users) {
      await step(label + ' Eigentum prüfen', async () => {
        const result = await client.from('habits').select('user_id').eq('id', habit).single()
        check(!result.error && result.data?.user_id === id, 'Eigenes Habit fehlt')
      })
    }
  })
}
