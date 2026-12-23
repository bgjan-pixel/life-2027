import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import {
  createClient,
  type SupabaseClient,
} from '@supabase/supabase-js'
import type { Database } from '../src/types/database.ts'
import { SupabaseAuthAdapter } from '../src/lib/auth/authAdapter.ts'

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

interface IntegrationEnvironment {
  url: string
  publishableKey: string
  emailA: string
  passwordA: string
  emailB: string
  passwordB: string
}

function parseEnvironmentFile(path: string): Record<string, string> {
  try {
    return Object.fromEntries(
      readFileSync(path, 'utf8')
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line && !line.startsWith('#'))
        .map((line) => {
          const separator = line.indexOf('=')
          return [
            line.slice(0, separator).trim(),
            line.slice(separator + 1).trim(),
          ]
        }),
    )
  } catch {
    return {}
  }
}

function integrationEnvironment(): IntegrationEnvironment | null {
  const fileEnvironment = parseEnvironmentFile('.env.local')
  const environment = { ...fileEnvironment, ...process.env }
  const url = environment.VITE_SUPABASE_URL
  const publishableKey =
    environment.VITE_SUPABASE_PUBLISHABLE_KEY
  const emailA = environment.SUPABASE_TEST_EMAIL_A
  const passwordA = environment.SUPABASE_TEST_PASSWORD_A
  const emailB = environment.SUPABASE_TEST_EMAIL_B
  const passwordB = environment.SUPABASE_TEST_PASSWORD_B

  if (
    !url ||
    !publishableKey ||
    !emailA ||
    !passwordA ||
    !emailB ||
    !passwordB
  ) {
    return null
  }

  return {
    url,
    publishableKey,
    emailA,
    passwordA,
    emailB,
    passwordB,
  }
}

function client(
  environment: IntegrationEnvironment,
): SupabaseClient<Database> {
  return createClient<Database>(
    environment.url,
    environment.publishableKey,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    },
  )
}

async function signIn(
  clientInstance: SupabaseClient<Database>,
  email: string,
  password: string,
) {
  const result = await clientInstance.auth.signInWithPassword({
    email,
    password,
  })
  assert.equal(result.error, null)
  assert.ok(result.data.user)
  return result.data.user
}

async function signOut(
  clientInstance: SupabaseClient<Database>,
) {
  const result = await clientInstance.auth.signOut()
  assert.equal(result.error, null)
}

async function assertNoRows(
  promise: PromiseLike<{ data: unknown[] | null; error: unknown }>,
) {
  const result = await promise
  assert.equal(result.error, null)
  assert.deepEqual(result.data ?? [], [])
}

const environment = integrationEnvironment()

test(
  'Supabase RLS isoliert zwei synthetische Testkonten',
  {
    skip:
      !environment &&
      'SUPABASE_TEST_EMAIL_A/B und SUPABASE_TEST_PASSWORD_A/B fehlen',
  },
  async () => {
    assert.ok(environment)
    const anon = client(environment)
    const userA = client(environment)
    const userB = client(environment)
    const userAData = await signIn(
      userA,
      environment.emailA,
      environment.passwordA,
    )
    const userBData = await signIn(
      userB,
      environment.emailB,
      environment.passwordB,
    )

    const createdIds: string[] = []
    let aHabitId = ''
    let bHabitId = ''

    try {
      for (const tableName of tableNames) {
        const anonResult = await anon
          .from(tableName)
          .select('*')
          .limit(1)
        assert.ok(
          anonResult.error,
          `Anonyme Abfrage für ${tableName} war möglich.`,
        )

        const aResult = await userA
          .from(tableName)
          .select('*')
          .limit(1)
        assert.equal(
          aResult.error,
          null,
          `Konto A konnte ${tableName} nicht lesen.`,
        )

        const bResult = await userB
          .from(tableName)
          .select('*')
          .limit(1)
        assert.equal(
          bResult.error,
          null,
          `Konto B konnte ${tableName} nicht lesen.`,
        )
      }

      const profileA = await userA
        .from('profiles')
        .select('id, display_name')
        .eq('id', userAData.id)
        .maybeSingle()
      assert.equal(profileA.error, null)
      assert.equal(profileA.data?.id, userAData.id)

      const profileB = await userB
        .from('profiles')
        .select('id, display_name')
        .eq('id', userBData.id)
        .maybeSingle()
      assert.equal(profileB.error, null)
      assert.equal(profileB.data?.id, userBData.id)

      const profileCrossRead = await userA
        .from('profiles')
        .select('id')
        .eq('id', userBData.id)
      await assertNoRows(profileCrossRead)

      const profileCrossUpdate = await userA
        .from('profiles')
        .update({ display_name: 'Manipulierter Testname' })
        .eq('id', userBData.id)
        .select('id')
      await assertNoRows(profileCrossUpdate)

      const profileCrossInsert = await userA
        .from('profiles')
        .insert({
          id: userBData.id,
          display_name: 'Manipuliertes Profil',
        })
      assert.ok(profileCrossInsert.error)

      const profileCrossReadB = await userB
        .from('profiles')
        .select('id')
        .eq('id', userAData.id)
      await assertNoRows(profileCrossReadB)

      const profileCrossUpdateB = await userB
        .from('profiles')
        .update({ display_name: 'Manipulierter Testname B' })
        .eq('id', userAData.id)
        .select('id')
      await assertNoRows(profileCrossUpdateB)

      const profileCrossInsertB = await userB
        .from('profiles')
        .insert({
          id: userAData.id,
          display_name: 'Manipuliertes Profil B',
        })
      assert.ok(profileCrossInsertB.error)

      aHabitId = crypto.randomUUID()
      bHabitId = crypto.randomUUID()
      createdIds.push(aHabitId, bHabitId)

      const habitBase = {
        name: 'Synthetischer Integrationstest',
        icon: 'Sparkles',
        color: '#AA96C1',
        start_date: '2027-01-01',
        is_main: false,
        is_archived: false,
        is_example: false,
      }

      const insertA = await userA
        .from('habits')
        .insert({
          id: aHabitId,
          user_id: userAData.id,
          ...habitBase,
        })
      assert.equal(insertA.error, null)

      const insertB = await userB
        .from('habits')
        .insert({
          id: bHabitId,
          user_id: userBData.id,
          ...habitBase,
        })
      assert.equal(insertB.error, null)

      const crossRead = await userA
        .from('habits')
        .select('id')
        .eq('id', bHabitId)
      await assertNoRows(crossRead)

      const crossReadB = await userB
        .from('habits')
        .select('id')
        .eq('id', aHabitId)
      await assertNoRows(crossReadB)

      const crossUpdate = await userA
        .from('habits')
        .update({ name: 'Manipuliert' })
        .eq('id', bHabitId)
        .select('id')
      await assertNoRows(crossUpdate)

      const crossUpdateB = await userB
        .from('habits')
        .update({ name: 'Manipuliert B' })
        .eq('id', aHabitId)
        .select('id')
      await assertNoRows(crossUpdateB)

      const crossDelete = await userA
        .from('habits')
        .delete()
        .eq('id', bHabitId)
        .select('id')
      await assertNoRows(crossDelete)

      const crossDeleteB = await userB
        .from('habits')
        .delete()
        .eq('id', aHabitId)
        .select('id')
      await assertNoRows(crossDeleteB)

      const manipulatedInsert = await userA
        .from('habits')
        .insert({
          id: crypto.randomUUID(),
          user_id: userBData.id,
          ...habitBase,
        })
      assert.ok(manipulatedInsert.error)

      const manipulatedInsertB = await userB
        .from('habits')
        .insert({
          id: crypto.randomUUID(),
          user_id: userAData.id,
          ...habitBase,
        })
      assert.ok(manipulatedInsertB.error)

      const manipulatedUpdate = await userA
        .from('habits')
        .update({ user_id: userBData.id })
        .eq('id', aHabitId)
        .select('id')
      assert.ok(
        manipulatedUpdate.error ||
          (manipulatedUpdate.data?.length ?? 0) === 0,
      )

      const manipulatedUpdateB = await userB
        .from('habits')
        .update({ user_id: userAData.id })
        .eq('id', bHabitId)
        .select('id')
      assert.ok(
        manipulatedUpdateB.error ||
          (manipulatedUpdateB.data?.length ?? 0) === 0,
      )

      const ownHabit = await userA
        .from('habits')
        .select('user_id')
        .eq('id', aHabitId)
        .maybeSingle()
      assert.equal(ownHabit.error, null)
      assert.equal(ownHabit.data?.user_id, userAData.id)

      const crossForeignKey = await userA
        .from('habit_entries')
        .insert({
          id: crypto.randomUUID(),
          habit_id: bHabitId,
          user_id: userAData.id,
          entry_date: '2027-01-01',
        })
      assert.ok(crossForeignKey.error)

      const crossForeignKeyB = await userB
        .from('habit_entries')
        .insert({
          id: crypto.randomUUID(),
          habit_id: aHabitId,
          user_id: userBData.id,
          entry_date: '2027-01-01',
        })
      assert.ok(crossForeignKeyB.error)

      const bHabitStillExists = await userB
        .from('habits')
        .select('id')
        .eq('id', bHabitId)
        .maybeSingle()
      assert.equal(bHabitStillExists.error, null)
      assert.equal(bHabitStillExists.data?.id, bHabitId)
    } finally {
      await userA
        .from('habits')
        .delete()
        .in('id', createdIds)
      await userB
        .from('habits')
        .delete()
        .in('id', createdIds)
      await signOut(userA)
      await signOut(userB)
    }
  },
)

test(
  'Passwortänderung über die Kontoeinstellungen funktioniert und wird wiederhergestellt',
  {
    skip:
      !environment &&
      'SUPABASE_TEST_EMAIL_A und SUPABASE_TEST_PASSWORD_A fehlen',
  },
  async () => {
    assert.ok(environment)
    const clientA = client(environment)
    const adapter = new SupabaseAuthAdapter(clientA)
    const originalPassword = environment.passwordA
    const newPassword =
      `Integration${crypto.randomUUID().replaceAll('-', '').slice(0, 16)}X1`

    try {
      await adapter.signIn(environment.emailA, originalPassword)
      await adapter.updatePassword(newPassword)
      await adapter.signOut()
      await adapter.signIn(environment.emailA, newPassword)
      await adapter.updatePassword(originalPassword)
      await adapter.signOut()
      await adapter.signIn(environment.emailA, originalPassword)
    } finally {
      try {
        await adapter.signIn(environment.emailA, originalPassword)
      } catch {
        await adapter.signIn(environment.emailA, newPassword)
      }
      try {
        await adapter.updatePassword(originalPassword)
      } finally {
        await adapter.signOut()
      }
    }
  },
)
