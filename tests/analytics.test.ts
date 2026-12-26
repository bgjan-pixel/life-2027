import test from 'node:test'
import assert from 'node:assert/strict'
import {
  comparisonRange,
  analysis,
  initial,
  resolve,
  valid,
  delta,
  stateOf,
  catalog,
  report,
  measure,
  overview,
  presets,
} from '../src/lib/analytics.ts'
import { defaults, spaceSchema, widget } from '../src/lib/personal.ts'
import { weekSummary, days } from '../src/lib/metrics.ts'
import { createTracker } from '../src/lib/trackerModel.ts'
import { syntheticData } from './syntheticData.ts'

const today = '2028-03-01',
  feb = resolve('lastMonth', today)
test('Kalenderperioden, Schaltjahr, Jahreswechsel und rollierende Fenster', () => {
  assert.deepEqual(comparisonRange('month', today, resolve('month', today)), {
    start: '2028-02-01',
    end: '2028-02-01',
  })
  assert.equal(
    comparisonRange('month', '2028-03-30', resolve('month', today)).end,
    '2028-02-29',
  )
  assert.deepEqual(feb, { start: '2028-02-01', end: '2028-02-29' })
  assert.equal(resolve('lastWeek', '2027-01-03').start, '2026-12-21')
  assert.equal(resolve('yesterday', today).end, '2028-02-29')
  assert.equal(resolve('lastYear', today).start, '2027-01-01')
  for (const k of Object.keys(presets) as (keyof typeof presets)[]) {
    const r = resolve(k, today, feb)
    assert.ok(valid(r))
    assert.ok(resolve(k, today, feb, -1).end < r.start)
    if (k.startsWith('days')) assert.equal(days(r).length, Number(k.slice(4)))
  }
  assert.equal(resolve('custom', today, feb, 1).end, '2028-03-29')
  assert.equal(valid({ start: '2001-01-01', end: today }), false)
})
test('Vergleich ohne Division durch Null oder Behandlung fehlender Daten als Messung', () => {
  assert.deepEqual(delta(3, 2), { change: 1, percent: 50 })
  assert.deepEqual(delta(5, 0), { change: 5, percent: null })
  assert.deepEqual(delta(0, null), { change: null, percent: null })
  assert.equal(delta(0, 5).percent, -100)
})
test('Kalender unterscheidet Zukunft, Lücke und Null', () => {
  assert.deepEqual(
    [
      stateOf(feb.end, null, today),
      stateOf(today, 0, today),
      stateOf(today, -3, today),
      stateOf('2028-03-02', null, today),
    ],
    ['missing', 'zero', 'value', 'future'],
  )
})
test('Fünf Reihen, getrennte Einheiten, Archiv und Modulsichtbarkeit', () => {
  const s = defaults()
  const t = createTracker('Schritte')
  t.archived = true
  s.trackers = [t]
  const keys = ['t:' + t.id, 'sport', 'study', 'score', 'books']
  const a = initial(keys)
  a.name = 'Test'
  const items = catalog(s).filter((x) => keys.includes(x.key))
  assert.equal(items.length, 5)
  assert.equal(new Set(items.map((x) => x.unit)).size, 4)
  assert.ok(analysis.safeParse(a).success)
  assert.ok(
    !analysis.safeParse({ ...a, lines: [...a.lines, a.lines[0]] }).success,
  )
  assert.ok(
    !analysis.safeParse({ ...a, lines: [a.lines[0], a.lines[0]] }).success,
  )
  assert.ok(!analysis.safeParse({ ...a, rule: 'custom' }).success)
  s.hidden.push('sport')
  assert.equal(
    catalog(s).some((x) => x.key === 'sport'),
    false,
  )
})
test('Zwei unabhängige Instanzen, gültige Verweise und eindeutige Analyse-IDs', () => {
  const a = { ...initial(), name: 'Test' }
  const s = defaults()
  s.analytics = { saved: [a], cards: ['score'] }
  assert.deepEqual(overview(s), ['score'])
  s.layout = [
    { ...widget('analysis'), linked: a.id, instance: 'a' },
    { ...widget('analysis'), snapshot: a, instance: 'b' },
  ]
  assert.ok(spaceSchema.safeParse(s).success)
  s.layout[1].linked = a.id
  assert.ok(!spaceSchema.safeParse(s).success)
  delete s.layout[1].linked
  s.analytics.saved.push(a)
  assert.ok(!spaceSchema.safeParse(s).success)
})
test('Mittel über Messungen, echte Null, Zielversion, Korrektur, Löschen und Wochenrekord', () => {
  const s = defaults(),
    data = syntheticData(),
    t = createTracker('Schritte')
  t.entries = [
    ['2028-02-01', 2],
    ['2028-02-28', 0],
    ['2028-02-29', 8],
  ].map(([date, value]) => ({
    id: crypto.randomUUID(),
    date: String(date),
    value: Number(value),
    note: '',
    zone: 'UTC',
    created: today + 'T00:00:00Z',
    changed: today + 'T00:00:00Z',
  }))
  t.targets = [
    { from: feb.start, type: 'min', period: 'day', value: 1, upper: 1 },
    { from: feb.end, type: 'min', period: 'day', value: 10, upper: 10 },
  ]
  s.trackers = [t]
  s.analytics = { saved: [], cards: ['t:' + t.id] }
  const item = catalog(s).at(-1)!
  const v = report(item, data, s, feb, today)
  assert.equal(v.days, 3)
  assert.equal(v.mean, 10 / 3)
  assert.equal(v.rate, 100 / 3)
  assert.equal(measure(item, v, 'auto'), 10)
  assert.equal(measure(item, v, 'mean'), 10 / 3)
  assert.equal(report(item, data, s, feb, today), v)
  const w = weekSummary(data, s, today, today)
  assert.equal(w.trackers[0].records?.high, 8)
  assert.equal(w.selected[0].mean, 4)
  const updated = {
    ...s,
    trackers: [{ ...t, entries: [{ ...t.entries[0], value: 9 }] }],
  }
  assert.equal(
    report(catalog(updated).at(-1)!, data, updated, feb, today).sum,
    9,
  )
})

test('Mehrjahresdaten, 48 Tracker, 150 Analysen und wiederholte Abfragen', () => {
  const s = defaults(),
    data = syntheticData()
  const r = { start: '2019-01-01', end: '2028-12-31' }
  const dates = days(r)
  s.trackers = Array.from({ length: 48 }, (_, i) => {
    const t = createTracker('Schritte')
    t.entries = dates
      .filter((_, j) => j % 24 === i % 24)
      .map((date) => ({
        date,
        id: crypto.randomUUID(),
        note: '',
        value: i,
        zone: 'Europe/Berlin',
        created: today + 'T00:00:00Z',
        changed: today + 'T00:00:00Z',
      }))
    return t
  })
  const sources = catalog(s).filter((x) => x.key.startsWith('t:'))
  s.analytics = {
    saved: Array.from({ length: 150 }, (_, i) => ({
      ...initial(sources.slice(i % 40, (i % 40) + 5).map((x) => x.key)),
      name: 'Test ' + i,
      rule: 'custom',
      fixed: r,
    })),
  }
  assert.ok(spaceSchema.safeParse(s).success)
  for (const [i, t] of sources.entries()) {
    const first = report(t, data, s, r, today)
    assert.equal(first.rows.length, 3653)
    assert.equal(first.mean, i)
    assert.equal(first.rows.at(-1)?.value, null)
    assert.equal(report(t, data, s, r, today), first)
  }
})
