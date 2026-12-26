import { PGlite } from '@electric-sql/pglite'
import fs from 'node:fs'
const db = new PGlite()
await db.exec(
  "create schema auth; create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb);create role anon;create role authenticated;create function auth.uid() returns uuid language sql as 'select current_setting(''app.owner'',true)::uuid';grant usage on schema auth to authenticated;",
)
for (const file of fs.readdirSync('supabase/migrations').sort()) {
  if (file.endsWith('cover_policies.sql')) continue // exercised with Storage in phase735.mjs
  console.log(file)
  if (file.endsWith('sports_timer.sql'))
    await db.exec(`
 insert into sport_categories(id,user_id,name,color,icon) values ('s','11111111-1111-1111-1111-111111111111','Test','#abcdef','Bike');
 insert into school_subjects(id,user_id,name,color,icon,grading_system,school_year,term,weighting_mode) values ('sub','11111111-1111-1111-1111-111111111111','Test','#abcdef','Book','grades','2026','1','equal');
 insert into school_learning_timers(user_id,subject_id,accumulated_seconds) values ('11111111-1111-1111-1111-111111111111','sub',61);
 `)
  if (file.endsWith('catalogs.sql'))
    await db.exec(`insert into auth.users(id,email) values ('11111111-1111-1111-1111-111111111111','test@example.invalid');
 insert into reading_books(id,user_id,title,author,genre,reading_status) values ('legacy','11111111-1111-1111-1111-111111111111','Test','Test','Science, Fiction','read');`)
  try {
    await db.exec(fs.readFileSync('supabase/migrations/' + file, 'utf8'))
  } catch (e) {
    console.error(e.message)
    process.exit(1)
  }
}
const { rows } = await db.query('select genre,genres from reading_books')
if (rows[0].genres.length !== 1 || rows[0].genres[0] !== rows[0].genre)
  throw Error('migration')
console.log('legacy genre passed')
await db.exec(
  "set role authenticated;set app.owner='11111111-1111-1111-1111-111111111111'",
)
await db.exec("insert into tasks(user_id,id,title,due_date) values(auth.uid(),'task','Test',current_date)")
for (const table of ['focus_sessions', 'reminder_rules']) {
  await db.exec(
    'insert into ' +
      table +
      "(id,user_id,content,task_id) values(gen_random_uuid(),auth.uid(),'{}','task')",
  )
  if ((await db.query('select * from ' + table)).rows.length !== 1)
    throw Error('own access')
}

await db.exec(
  "set role authenticated;set app.owner='11111111-1111-1111-1111-111111111111'; insert into calendar_events(id,user_id,content) values(gen_random_uuid(),auth.uid(),'{}')",
)
if ((await db.query('select * from calendar_events')).rows.length !== 1)
  throw Error('own event')

await db.exec(
  'set role authenticated;set app.owner=\'11111111-1111-1111-1111-111111111111\'; insert into notes(id,user_id,content) values(gen_random_uuid(),auth.uid(),\'{"title":"Test"}\')',
)
if ((await db.query('select * from notes')).rows.length !== 1)
  throw Error('own note')

await db.exec(
  `set role authenticated;set app.owner='22222222-2222-2222-2222-222222222222';`,
)
for (const table of [
  'focus_sessions',
  'reminder_rules',
  'calendar_events',
  'notes',
  'sport_categories',
  'school_learning_timers',
]) {
  if ((await db.query('select * from ' + table)).rows.length)
    throw Error('foreign read')
  if (
    (await db.query('update ' + table + ' set revision=2 returning user_id'))
      .rows.length
  )
    throw Error('foreign update')
}
if ((await db.query('select * from reading_books')).rows.length)
  throw Error('foreign read')
if (
  (await db.query("update reading_books set genres='{}' returning id")).rows
    .length
)
  throw Error('foreign update')
await db.exec("set app.owner='11111111-1111-1111-1111-111111111111'")
if ((await db.query('select * from reading_books')).rows.length !== 1)
  throw Error('own read')
console.log('isolated book RLS passed')
if (
  (
    await db.query(
      "select * from school_learning_timers where mode='stopwatch' and accumulated_seconds=61",
    )
  ).rows.length !== 1
)
  throw Error('timer migration')
if (
  (
    await db.query(
      'update sport_categories set archived=true,sort_order=2 returning id',
    )
  ).rows.length !== 1
)
  throw Error('sport migration')
console.log('sport and timer migration and RLS passed')
for (const table of ['notes', 'calendar_events', 'reading_books']) {
  const changed = await db.query(
    'update ' +
      table +
      ' set deleted_at=now() where deleted_at is null returning id',
  )
  if (changed.rows.length !== 1) throw Error('soft delete')
  const restored = await db.query(
    'update ' +
      table +
      ' set deleted_at=null where deleted_at is not null returning id',
  )
  if (restored.rows.length !== 1) throw Error('restore')
}
console.log('isolated soft delete and restore passed')
await db.close()
