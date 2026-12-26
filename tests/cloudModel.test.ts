import test from 'node:test'
import assert from 'node:assert/strict'
import { accountData } from './syntheticData.ts'
import { previewCloudModel, coverPath } from '../src/lib/supabase/model.ts'
import { tables } from './supabaseRls.ts'

test('Zuordnung aller Tracker mit unveränderten IDs und getrennten Profilen', () => {
  const a = crypto.randomUUID(),
    b = crypto.randomUUID()
  const input = accountData(a),
    original = structuredClone(input)
  const first = previewCloudModel(a, input),
    second = previewCloudModel(b, accountData(b))
  assert.deepEqual(input, original)
  assert.deepEqual(first, previewCloudModel(a, input))
  assert.deepEqual(
    Object.keys(first).sort(),
    tables.filter((t) => t !== 'profiles').sort(),
  )
  for (const list of Object.values(first)) {
    assert.ok(list.length)
    assert.ok(list.every((v) => v.user_id === a))
  }
  assert.equal(first.task_categories[0].id, second.task_categories[0].id)
  assert.equal(first.tasks[0].category_id, first.task_categories[0].id)
  assert.equal(first.reminder_rules[0].task_id, 'task-a')
  assert.equal(first.focus_sessions[0].subject_id, 'subject-a')
  assert.equal(first.school_grades[0].exam_id, first.school_exams[0].id)
  assert.equal(first.school_exams[0].linked_grade_id, first.school_grades[0].id)
  assert.deepEqual(first.user_settings[0].weekly_plans, input.spaces![a].weeks)
  assert.doesNotMatch(
    JSON.stringify(first.user_settings),
    /collapsed|browser|sound/,
  )
  assert.throws(() => previewCloudModel(b, input))
  assert.throws(() => previewCloudModel('guest', input))
  assert.throws(() =>
    previewCloudModel(a, {
      ...input,
      spaces: { ...input.spaces, ...accountData(b).spaces },
    }),
  )
})
test('Cover trennen und Pfade, Dateityp und Größe begrenzen', () => {
  const a = crypto.randomUUID(),
    id = crypto.randomUUID(),
    d = accountData(a)
  assert.equal(coverPath(a, id, 'image/jpeg', 1500000), a + '/' + id + '.jpg')
  assert.throws(() => coverPath(a, '../x', 'image/jpeg', 1))
  assert.throws(() => coverPath(a, id, 'image/svg+xml', 1))
  assert.throws(() => coverPath(a, id, 'image/png', 1500001))
  const book = d.reading.books[0]
  book.coverUrl = 'data:image/png;base64,AAAA'
  assert.throws(() => previewCloudModel(a, d))
  assert.ok(book.coverUrl.startsWith('data:'))
  book.coverUrl = 'https://example.invalid/cover.png'
  assert.equal(
    previewCloudModel(a, d).reading_books[0].cover_url,
    book.coverUrl,
  )
})
test('Kollisionen bei abgeleiteten IDs werden nicht still überschrieben', () => {
  const owner = crypto.randomUUID(),
    d = accountData(owner)
  d.habits[0].entries.push(d.habits[0].entries[0])
  assert.throws(() => previewCloudModel(owner, d))
})

test('Profilkorrekturen werden nicht als unveränderter Altbestand projiziert', () => {
  const owner=crypto.randomUUID()
  const data=accountData(owner)
  data.spaces![owner].habitDays=[{
    id:data.habits[0].id, created:data.habits[0].createdAt,
    date:'2027-01-10',count:3,changedAt:'2027-01-15T12:00:00Z'
  }]
  assert.throws(()=>previewCloudModel(owner,data),/Kontomigration/)
})
