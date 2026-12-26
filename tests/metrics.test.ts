import test from 'node:test'
import assert from 'node:assert/strict'
import { dailyScore, preservePlan } from '../src/lib/score.ts'
import { defaults, spaceSchema, widget } from '../src/lib/personal.ts'
import { recordDay } from '../src/lib/habitDays.ts'
import {
  aggregate,
  series,
  metric,
  previous,
  days,
  meets,
  weekSummary,
  withMeasurement,
  sleepMinutes,
  summarize,
} from '../src/lib/metrics.ts'
import {
  createTracker,
  definition,
  templates,
  type Measurement,
} from '../src/lib/trackerModel.ts'
import { syntheticData } from './syntheticData.ts'
const date = '2027-01-11',
  today = '2027-01-31',
  range = { start: date, end: '2027-01-17' }
const sample = (value: number, day = date): Measurement => ({
  id: crypto.randomUUID(),
  date: day,
  value,
  created: '2027-01-11T00:00:00Z',
  changed: '2027-01-12T00:00:00Z',
  zone: 'Europe/Berlin',
  note: '',
})
test('Daily Score 8/10 zählt pro Quelle und Termin einmal', () => {
  const d = syntheticData()
  d.habits = Array.from({ length: 6 }, (_, i) => ({
    ...d.habits[0],
    id: String(i),
    entries: i === 5 ? [] : [date, date],
    frequencyHistory: [{ fromDate: date, frequency: { type: 'daily' } }],
  }))
  d.tasks = Array.from({ length: 4 }, (_, i) => ({
    ...d.tasks[0],
    id: String(i),
    completionHistory: i === 3 ? [] : d.tasks[0].completionHistory,
  }))
  d.tasks.push(d.tasks[0])
  const score = dailyScore(d, defaults(), date, today)
  assert.equal(score.value, 80)
  assert.deepEqual(score.habit, { planned: 6, done: 5 })
  assert.deepEqual(score.task, { planned: 4, done: 3 })
})
test('Kein Plan und Zukunft bleiben leer, offene Wiederholung ergibt null Punkte', () => {
  const d = syntheticData(),
    s = defaults()
  assert.equal(dailyScore(d, s, '2027-01-12', today).value, null)
  assert.equal(dailyScore(d, s, '2027-02-01', today).value, null)
  assert.equal(dailyScore(d, s, '2027-01-18', today).value, 0)
  assert.equal(dailyScore(d, s, date, today).value, 100)
})
test('Mengen zählen nur mit Tagesbindung und Korrekturen aktualisieren die Woche', () => {
  const d = syntheticData(),
    h = d.habits[0],
    s = defaults()
  const corrected = recordDay(s, h, date, 4, new Date(2027, 0, 20))
  assert.equal(dailyScore(d, corrected, date, today).habit.planned, 0)
  s.assignments = [{ id: h.id, created: h.createdAt, date }]
  assert.equal(dailyScore(d, s, date, today).value, 50)
  assert.equal(weekSummary(d, s, date, today).mean, 50)
  const next = recordDay(s, h, date, 4, new Date(2027, 0, 20))
  assert.equal(weekSummary(d, next, date, today).mean, 100)
  assert.equal(dailyScore(d, next, '2027-01-02', today).value, 100)
})
test('Frühere Pläne überstehen Terminwechsel, Frequenzwechsel, Archiv und Löschen', () => {
  const d = syntheticData(),
    after = structuredClone(d)
  after.tasks[0].dueDate = '2027-01-25'
  after.habits[0].isArchived = true
  const s = preservePlan(d, after, defaults(), '2027-01-14')
  assert.equal(dailyScore(after, s, date, today).value, 100)
  assert.equal(dailyScore(after, s, '2027-01-02', today).value, 100)
  after.tasks[0].completionHistory = []
  assert.equal(dailyScore(after, s, date, today).value, 0)
  const empty = { tasks: [], habits: [] }
  const next = preservePlan(after, empty, s, '2027-01-16')
  assert.equal(dailyScore(empty, next, date, today).value, 0)
  assert.equal(dailyScore(empty, next, '2027-01-02', today).value, 100)
  assert.equal(dailyScore(empty, next, '2027-01-25', today).value, null)
})
test('Vorlagen, eigene Einheit, Bewertungsskala und zwei unabhängige Widgets', () => {
  for (const name of Object.keys(templates))
    assert.ok(definition.safeParse({ ...createTracker(name), name }).success)
  const t = createTracker('Stimmung')
  assert.throws(() => withMeasurement(t, sample(11), today))
  assert.equal(
    spaceSchema.safeParse({ ...defaults(), trackers: [t, t] }).success,
    false,
  )
  assert.ok(
    spaceSchema.safeParse({
      ...defaults(),
      trackers: [t],
      layout: ['a', 'b'].map((instance) => ({
        ...widget('metric'),
        instance,
        settings: {
          tracker: t.id,
          period: instance === 'a' ? 'today' : 'month',
        },
      })),
    }).success,
  )
})
test('Messwert null, Lücken, nachträgliche Änderung, doppelte und zukünftige Messungen', () => {
  const t = createTracker('Bildschirmzeit')
  const entry = sample(0)
  const first = withMeasurement(t, entry, today)
  assert.throws(() => withMeasurement(first, sample(90), today))
  assert.throws(() => withMeasurement(first, sample(80, '2027-02-01'), today))
  const second = withMeasurement(first, sample(90, '2027-01-13'), today)
  const rows = series(second, syntheticData(), defaults(), range, today)
  assert.deepEqual(
    rows.slice(0, 3).map((r) => r.value),
    [0, null, 90],
  )
  assert.equal(summarize(rows, second).mean, 45)
  assert.equal(
    withMeasurement(first, { ...entry, value: 40 }, today).entries.length,
    1,
  )
})
test('Aggregation, Zieltypen und zeitlich gültige Schwellen', () => {
  const v = [3, 9, 6]
  assert.deepEqual(
    [
      aggregate(v, 'sum'),
      aggregate(v, 'mean'),
      aggregate(v, 'last'),
      aggregate(v, 'min'),
      aggregate(v, 'max'),
    ],
    [18, 6, 6, 3, 9],
  )
  const g = {
    type: 'min' as const,
    period: 'day' as const,
    value: 3,
    upper: 6,
    from: date,
  }
  for (const type of ['min', 'max', 'range', 'exact'] as const)
    assert.ok(meets({ ...g, type }, 3))
  const t = createTracker('Schritte')
  t.targets = [g, { ...g, from: '2027-01-12', value: 8 }]
  t.entries = [sample(4), sample(4, '2027-01-12')]
  assert.equal(
    summarize(series(t, syntheticData(), defaults(), range, today), t).rate,
    50,
  )
})
test('Schlaf über Mitternacht und reale Dauer beim Zeitwechsel', () => {
  const zone = process.env.TZ
  try {
    process.env.TZ = 'Europe/Berlin'
    assert.equal(sleepMinutes(date, '23:30', '07:45'), 495)
    assert.equal(sleepMinutes('2027-03-28', '23:00', '07:00'), 420)
    assert.equal(sleepMinutes('2027-10-31', '23:00', '07:00'), 540)
    assert.throws(() => sleepMinutes('2027-03-28', '02:15', '07:00'))
    process.env.TZ = 'UTC'
    assert.equal(sleepMinutes('2027-03-28', '23:00', '07:00'), 480)
  } finally {
    if (zone === undefined) delete process.env.TZ
    else process.env.TZ = zone
  }
})
test('Kalenderzeiträume mit Schaltjahr, Monats- und Jahreswechsel', () => {
  assert.equal(
    days(previous({ start: '2028-03-01', end: '2028-03-31' }, 'month')).length,
    29,
  )
  assert.equal(
    previous({ start: '2028-01-01', end: '2028-12-31' }, 'year').end,
    '2027-12-31',
  )
  assert.equal(
    weekSummary(syntheticData(), defaults(), '2028-01-01', today).week,
    '2027-12-27',
  )
})
test('Modulquellen übernehmen eindeutige Einheiten ohne Kopien oder erfundene Seiten', () => {
  const d = syntheticData(),
    s = defaults()
  d.sportActivities.push(d.sportActivities[0])
  const original = structuredClone(d)
  const total = (id: Parameters<typeof metric>[0]) =>
    summarize(series(metric(id), d, s, range, today), metric(id)).sum
  assert.equal(total('sport'), 45)
  assert.equal(total('workouts'), 1)
  assert.equal(total('pages'), null)
  assert.equal(total('tasks'), 1)
  assert.equal(total('tasksPlan'), 1)
  assert.deepEqual(d, original)
})

test('Ein späterer Regelwechsel verändert den früheren Frequenzplan nicht', () => {
  const before = syntheticData(),
    next = structuredClone(before)
  next.habits[0].frequencyHistory = [
    { fromDate: '2027-01-01', frequency: { type: 'monthly', count: 5 } },
  ]
  const plan = preservePlan(before, next, defaults(), '2027-01-16')
  assert.equal(dailyScore(next, plan, '2027-01-02', today).value, 100)
  assert.equal(dailyScore(next, plan, '2027-01-19', today).value, null)
  const saved = recordDay(
    plan,
    before.habits[0],
    '2027-01-02',
    0,
    new Date(2027, 0, 20),
  )
  assert.equal(dailyScore(next, saved, '2027-01-02', today).value, 0)
})
test('Leseseiten nur zwischen benachbarten Tagen und Wochenmittel ohne fehlende Tage', () => {
  const data = syntheticData()
  data.reading.books[0].progressHistory = [10, 20, 50].map((page, i) => ({
    id: String(i),
    page,
    date: ['2027-01-11', '2027-01-12', '2027-01-15'][i],
    createdAt: '2027-01-16T00:00:00Z',
  }))
  const s = defaults(),
    sleep = createTracker('Schlafdauer'),
    screen = createTracker('Bildschirmzeit')
  sleep.entries = [sample(480), sample(510, '2027-01-13')]
  screen.entries = [sample(0), sample(90, '2027-01-14')]
  s.trackers = [sleep, screen]
  assert.deepEqual(
    series(metric('pages'), data, s, range, today).map((v) => v.value),
    [null, 10, null, null, null, null, null],
  )
  const summary = weekSummary(data, s, date, today)
  assert.equal(summary.trackers.find((t) => t.type === 'sleep')?.mean, 495)
  assert.equal(summary.trackers.find((t) => t.type === 'screen')?.mean, 45)
  assert.equal(summary.sport, 45)
  assert.equal(summary.mean, 100)
})
