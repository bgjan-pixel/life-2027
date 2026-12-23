import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

function migration(name: string): string {
  return readFileSync(
    new URL(`../supabase/migrations/${name}`, import.meta.url),
    'utf8',
  )
}

test('Profile-Migration erstellt Trigger und Benutzerzuordnung', () => {
  const sql = migration('202612230001_phase7_3_profiles.sql')

  assert.match(sql, /create table if not exists public\.profiles/)
  assert.match(sql, /references auth\.users\(id\) on delete cascade/)
  assert.match(sql, /create trigger on_auth_user_created/)
  assert.match(sql, /on conflict \(id\) do nothing/)
})

test('Tracker-Migration enthält alle vorhandenen Datenbereiche', () => {
  const sql = migration('202612230002_phase7_3_tracker_tables.sql')

  for (const table of [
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
    'reading_books',
    'reading_progress_entries',
    'reading_goals',
    'user_settings',
  ]) {
    assert.match(sql, new RegExp(`create table if not exists public\\.${table}`))
  }

  assert.match(sql, /deleted_at timestamptz/)
  assert.match(sql, /revision bigint/)
  assert.match(sql, /device_id text/)
  assert.match(sql, /school_learning_timers/)
  assert.match(sql, /on delete set null \(category_id\)/)
  assert.match(sql, /on delete restrict/)
  assert.match(sql, /on delete set null \(exam_id\)/)
  assert.match(sql, /on delete set null \(linked_grade_id\)/)
  assert.match(sql, /where deleted_at is null/)
  assert.match(sql, /enable row level security/)
  assert.match(sql, /force row level security/)
  assert.match(sql, /create or replace function public\.check_habit_frequency/)
  assert.match(sql, /create or replace function public\.check_school_subject_target/)
  assert.match(sql, /create or replace function public\.check_school_grade_value/)
  assert.match(sql, /create or replace function public\.check_reading_progress_page/)
  assert.match(sql, /create trigger habit_frequency_history_check_weekdays/)
  assert.match(sql, /create trigger school_subjects_check_target/)
  assert.match(sql, /create trigger school_grades_check_value/)
  assert.match(sql, /create trigger reading_progress_entries_check_page/)
  assert.match(sql, /raise exception using/)
  assert.match(sql, /end if;/)
})

test('RLS-Migration erlaubt ausschließlich eigene Daten', () => {
  const sql = migration('202612230003_phase7_3_rls.sql')

  assert.match(sql, /enable row level security/)
  assert.match(sql, /force row level security/)
  assert.match(sql, /auth\.uid\(\) = user_id/)
  assert.match(sql, /auth\.uid\(\) = id/)
  assert.match(sql, /revoke all on table public/)
  assert.match(sql, /grant select, insert, update, delete/)
  assert.match(sql, /create policy/)
  assert.match(sql, /drop policy if exists/)
  assert.match(sql, /school_learning_timers/)
})
