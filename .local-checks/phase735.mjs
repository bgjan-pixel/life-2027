import { accountData } from '../tests/syntheticData.ts'
import { previewCloudModel } from '../src/lib/supabase/model.ts'
import { PGlite } from '@electric-sql/pglite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { tables, fixtures, links } from '../tests/supabaseRls.ts'
import { verifyTypes } from './schemaTypes.mjs'

const A = '11111111-1111-4111-8111-111111111111',
  B = '22222222-2222-4222-8222-222222222222'
const shared = '33333333-3333-4333-8333-333333333333'
const singleton = (t) => ['school_learning_timers', 'user_settings'].includes(t)
const owner = (t) => (t === 'profiles' ? 'id' : 'user_id')
const migrations = fs
  .readdirSync('supabase/migrations')
  .filter((f) => f.endsWith('.sql'))
  .sort()
assert.equal(migrations.length, 11)
const sql = (n) =>
  fs.readFileSync('supabase/migrations/' + migrations[n - 1], 'utf8')

async function run(upgrade) {
  const db = new PGlite()
  const exec = (q) => db.exec(q)
  const rows = async (q, args = []) => (await db.query(q, args)).rows
  const expect = async (op, code) => assert.rejects(op, (e) => e.code === code)
  const login = (uid) =>
    exec("reset role;set role authenticated;set app.owner='" + uid + "'")
  const insert = async (t, obj) => {
    obj = JSON.parse(JSON.stringify(obj))
    const keys = Object.keys(obj)
    return rows(
      'insert into public.' +
        t +
        '(' +
        keys.join(',') +
        ') values(' +
        keys.map((_, i) => '$' + (i + 1)).join(',') +
        ') returning *',
      Object.values(obj),
    )
  }
  const fixture = (t, uid) => ({
    ...fixtures[t],
    user_id: uid,
    ...(singleton(t) ? {} : { id: shared }),
    ...Object.fromEntries(
      Object.keys(links[t] ?? {})
        .filter((k) =>
          t === 'reminder_rules' ? k === 'task_id' : k !== 'exam_id',
        )
        .map((k) => [k, shared]),
    ),
  })
  const users = () =>
    exec(
      "insert into auth.users(id,email) values ('" +
        A +
        "','a@test.invalid'),('" +
        B +
        "','b@test.invalid')",
    )
  const snapshot = async (list) =>
    Object.fromEntries(
      await Promise.all(
        list.map(async (t) => [t, await rows('select * from ' + t)]),
      ),
    )
  try {
    await exec(`create schema auth;
 create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb);
 create role anon;create role authenticated;
 create function auth.uid() returns uuid language sql as 'select nullif(current_setting(''app.owner'',true),'''')::uuid';
 create schema storage;
 create table storage.buckets(id text primary key,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(bucket_id text,name text,primary key(bucket_id,name));
 alter table storage.objects enable row level security;
 grant usage on schema auth,storage to anon,authenticated;
 grant select,insert,update,delete on storage.objects to anon,authenticated;`)
    const legacy = tables.filter(
      (t) =>
        ![
          'notes',
          'calendar_events',
          'focus_sessions',
          'reminder_rules',
          'trash_items',
        ].includes(t),
    )
    for (let i = 1; i <= 3; i++) await exec(sql(i))
    let before
    if (upgrade) {
      await users()
      for (const t of legacy)
        if (t !== 'profiles') await insert(t, fixture(t, A))
      await exec("update school_grades set exam_id='" + shared + "'")
      before = await snapshot(legacy)
    }
    for (let i = 4; i <= 8; i++) await exec(sql(i))
    if (upgrade) {
      await insert('reminder_rules', {
        user_id: A,
        id: shared,
        content: { kind: 'task', id: shared, clock: '09:00' },
      })
      await insert('focus_sessions', {
        user_id: A,
        id: shared,
        content: { taskId: shared, seconds: 60 },
      })
      await exec(
        'create unique index unexpected_global_key on reading_goals(id)',
      )
      await expect(() => exec(sql(9)), 'P0001')
      await exec('rollback')
      assert.equal(
        (
          await rows(
            "select pg_get_constraintdef(oid) def from pg_constraint where conrelid='habits'::regclass and contype='p'",
          )
        )[0].def,
        'PRIMARY KEY (id)',
      )
      await exec('drop index unexpected_global_key')
    }
    await exec(sql(9))
    await exec(sql(10))
    await expect(() => exec(sql(11)), 'P0001')
    await exec(
      "rollback;insert into storage.buckets values ('life-covers',false,1500000,array['image/jpeg','image/webp','image/png'])",
    )
    await exec(sql(11))
    await verifyTypes(db)
    const audit = await exec(fs.readFileSync('supabase/audit_735.sql', 'utf8'))
    const inventory = audit[1].rows
    for (const table of tables) {
      const entries = inventory.filter((row) => row.relation === table)
      const key = table === 'profiles' ? 'id' : singleton(table) ? 'user_id' : 'user_id, id'
      assert.ok(entries.some((row) => row.definition === 'PRIMARY KEY (' + key + ')'), table)
      assert.ok(entries.some((row) => row.item.startsWith('trigger ')), table)
      if (key === 'user_id, id')
        assert.ok(entries.some((row) => row.definition.includes('(user_id, updated_at, id)')), table)
    }
    if (upgrade) {
      const after = await snapshot(legacy)
      for (const t of legacy)
        assert.deepEqual(
          after[t].map((row) =>
            Object.fromEntries(
              Object.keys(before[t][0]).map((k) => [k, row[k]]),
            ),
          ),
          before[t],
          t,
        )
      for (const t of ['focus_sessions', 'reminder_rules'])
        assert.equal(
          (await rows('select task_id from ' + t))[0].task_id,
          shared,
        )
    } else await users()
    const catalog = await rows(
      `select relname,relrowsecurity,relforcerowsecurity from pg_class where relnamespace='public'::regnamespace and relkind='r'`,
    )
    assert.deepEqual(catalog.map((r) => r.relname).sort(), [...tables].sort())
    assert.ok(catalog.every((r) => r.relrowsecurity && r.relforcerowsecurity))
    const fks = await rows(
      "select conrelid::regclass::text as child,confrelid::regclass::text as parent,pg_get_constraintdef(oid) def from pg_constraint where contype='f' and connamespace='public'::regnamespace",
    )
    assert.equal(
      fks.filter(
        (f) => f.parent === 'auth.users' && f.def.endsWith('ON DELETE CASCADE'),
      ).length,
      25,
    )
    const scoped = fks.filter((f) => f.parent !== 'auth.users')
    assert.equal(scoped.length, 20)
    for (const f of scoped)
      assert.ok(
        f.def.includes(', user_id) REFERENCES ' + f.parent + '(id, user_id)'),
        f.def,
      )
    await login(A)
    for (const t of tables)
      if (
        t !== 'profiles' &&
        !(
          upgrade &&
          (legacy.includes(t) ||
            ['focus_sessions', 'reminder_rules'].includes(t))
        )
      )
        await insert(t, fixture(t, A))
    await login(B)
    for (const t of tables) {
      const foreign = owner(t) + "='" + A + "'"
      for (const q of ['select * from ', 'delete from ', 'update ']) {
        const change = q === 'update ' ? " set device_id='invalid'" : ''
        assert.equal(
          (
            await rows(
              q +
                t +
                change +
                ' where ' +
                foreign +
                (q === 'select * from ' ? '' : ' returning *'),
            )
          ).length,
          0,
        )
      }
      if (t !== 'profiles')
        await expect(
          () => insert(t, fixture(t, A)),
          t === 'school_grades' ? 'P0001' : '42501',
        )
    }
    for (const [t, fields] of Object.entries(links)) {
      for (const field of Object.keys(fields)) {
        // B has no parents yet. Other dependencies are tested separately below.
        const obj = fixture(t, B)
        if (t === 'reminder_rules') delete obj.task_id
        obj[field] = shared
        await expect(
          () => insert(t, obj),
          t === 'school_grades' ? 'P0001' : '23503',
        )
      }
    }
    for (const t of tables) {
      if (t !== 'profiles') {
        await insert(t, fixture(t, B))
        await expect(() => insert(t, fixture(t, B)), '23505')
      }
      const [old] = await rows('select * from ' + t)
      assert.equal(old[owner(t)], B)
      await expect(
        () => exec('update ' + t + ' set ' + owner(t) + "='" + A + "'"),
        t === 'school_grades' ? 'P0001' : '42501',
      )
      const deleted = await rows(
        'update ' + t + ' set deleted_at=now() where revision=$1 returning *',
        [old.revision],
      )
      assert.equal(deleted.length, 1)
      assert.equal(Number(deleted[0].revision), Number(old.revision) + 1)
      assert.equal(
        (
          await rows(
            'update ' +
              t +
              ' set deleted_at=null where revision=$1 returning *',
            [old.revision],
          )
        ).length,
        0,
      )
      assert.equal(
        (await rows('update ' + t + ' set deleted_at=null returning *'))[0]
          .deleted_at,
        null,
      )
    }
    // Every tested relation now has a valid B parent. Only the single changed
    // reference targets an id held exclusively by A.
    const foreignId = '44444444-4444-4444-8444-444444444444'
    await login(A)
    for (const parent of new Set(Object.values(links).flatMap(Object.values))) {
      await insert(parent, { ...fixture(parent, A), id: foreignId })
    }
    await login(B)
    for (const [t, fields] of Object.entries(links)) {
      for (const field of Object.keys(fields)) {
        const reset =
          t === 'reminder_rules' && field !== 'task_id' ? 'task_id=null,' : ''
        await expect(
          () =>
            rows('update ' + t + ' set ' + reset + field + '=$1', [foreignId]),
          t === 'school_grades' && field === 'subject_id' ? 'P0001' : '23503',
        )
      }
    }
    await expect(() => exec('update school_grades set value=7'), 'P0001')
    await expect(
      () => exec("update school_timetable_entries set end_time='06:00'"),
      '23514',
    )
    await expect(
      () =>
        exec("update reading_books set cover_url='data:image/png;base64,AAAA'"),
      '23514',
    )
    await expect(
      () =>
        exec(
          "update reading_books set cover_path='" + A + '/' + shared + ".jpg'",
        ),
      '23514',
    )
    await expect(() => exec("update habits set id='changed'"), '42501')
    await exec('delete from task_categories')
    assert.equal(
      (await rows('select category_id from tasks'))[0].category_id,
      null,
    )
    await exec('delete from habits')
    assert.equal((await rows('select * from habit_entries')).length, 0)
    await login(A)
    assert.equal((await rows('select * from habit_entries')).length, 1)
    assert.equal(
      (await rows('select category_id from tasks'))[0].category_id,
      shared,
    )
    // Full mapping exercise including both sides of the grade/exam cycle.
    const C = '55555555-5555-4555-8555-555555555555'
    await exec(
      "reset role;insert into auth.users(id,email) values ('" +
        C +
        "','c@test.invalid')",
    )
    await login(C)
    const model = previewCloudModel(C, accountData(C))
    for (const t of tables) {
      if (t === 'profiles') continue
      for (const row of model[t])
        await insert(t, t === 'school_grades' ? { ...row, exam_id: null } : row)
      assert.equal((await rows('select * from ' + t)).length, model[t].length)
    }
    await rows('update school_grades set exam_id=$1', [
      model.school_exams[0].id,
    ])
    assert.equal(
      (await rows('select content from reminder_rules'))[0].content.clock,
      '08:00',
    )
    assert.equal(
      (await rows('select weekly_plans from user_settings'))[0].weekly_plans[
        '2026-12-28'
      ].goals[0].done,
      true,
    )
    await exec('reset role;set role anon')
    for (const t of tables)
      for (const command of [
        'select * from ' + t,
        'insert into ' + t + ' default values',
        'update ' + t + ' set deleted_at=now()',
        'delete from ' + t,
      ])
        await expect(() => exec(command), '42501')
    const file = (uid) => uid + '/' + shared + '.jpg'
    const upload = (name) =>
      rows("insert into storage.objects values ('life-covers',$1)", [name])
    await login(A)
    await upload(file(A))
    await expect(() => upload(file(B)), '42501')
    await expect(() => upload(A + '/../test.svg'), '42501')
    await login(B)
    assert.equal((await rows('select * from storage.objects')).length, 0)
    assert.equal(
      (await rows('delete from storage.objects returning *')).length,
      0,
    )
    await upload(file(B))
    assert.equal(
      (await rows('update storage.objects set name=name returning *')).length,
      0,
    )
    assert.equal(
      (await rows('delete from storage.objects returning *')).length,
      1,
    )
    await exec("reset role;set role anon;set app.owner=''")
    assert.equal((await rows('select * from storage.objects')).length, 0)
    await expect(() => upload(file(A)), '42501')
    console.log(
      upgrade ? 'Upgrade 003' : 'Neu',
      '001–011: 25 Tabellen, 20 Fach-FKs, RLS, Revisionen, Storage-Modell OK',
    )
  } finally {
    await db.close()
  }
}
for (const upgrade of [false, true]) await run(upgrade)
