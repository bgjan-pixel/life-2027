import assert from 'node:assert/strict'
import test from 'node:test'
import type { Habit } from '../src/types/habit'
import type { Task, TaskCategory } from '../src/types/task'
import {
  getPeriodRange,
  habitStatistics,
  shiftPeriod,
  taskStatistics,
} from '../src/lib/statistics.ts'

function habit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: 'habit',
    name: 'Wasser',
    icon: 'Droplets',
    color: '#AA96C1',
    startDate: '2027-01-01',
    isMain: true,
    isArchived: false,
    isExample: false,
    entries: ['2027-01-01', '2027-01-02'],
    frequencyHistory: [
      { fromDate: '2027-01-01', frequency: { type: 'daily' } },
    ],
    createdAt: '',
    updatedAt: '',
    ...overrides,
  }
}

test('Zeitraumauswahl unterstützt Monat, Quartal und Jahr', () => {
  assert.deepEqual(getPeriodRange('month', new Date(2027, 1, 15)), {
    start: '2027-02-01',
    end: '2027-02-28',
  })
  assert.deepEqual(getPeriodRange('quarter', new Date(2027, 4, 15)), {
    start: '2027-04-01',
    end: '2027-06-30',
  })
  assert.deepEqual(getPeriodRange('year', new Date(2027, 6, 1)), {
    start: '2027-01-01',
    end: '2027-12-31',
  })
})

test('Monats- und Jahreswechsel verschiebt den Referenzzeitraum', () => {
  assert.equal(shiftPeriod('month', new Date(2027, 0, 15), 1).getMonth(), 1)
  assert.equal(
    shiftPeriod('year', new Date(2027, 0, 15), 1).getFullYear(),
    2028,
  )
})

test('Habit-Erfüllung berücksichtigt historische Frequenz', () => {
  const result = habitStatistics(
    [
      habit({
        frequencyHistory: [
          { fromDate: '2027-01-01', frequency: { type: 'daily' } },
          {
            fromDate: '2027-01-03',
            frequency: { type: 'weekly', count: 2 },
          },
        ],
        entries: ['2027-01-01', '2027-01-02', '2027-01-03'],
      }),
    ],
    { start: '2027-01-01', end: '2027-01-05' },
    new Date(2027, 0, 5),
  )
  assert.equal(result.perHabit[0].completed, 3)
  assert.equal(result.perHabit[0].expected, 2.86)
})

test('Heatmap unterscheidet geplante, erfüllte und zukünftige Tage', () => {
  const result = habitStatistics(
    [habit({ entries: ['2027-01-01'] })],
    { start: '2027-01-01', end: '2027-01-03' },
    new Date(2027, 0, 2),
  )
  assert.equal(result.heatmap[0].count, 1)
  assert.equal(result.heatmap[1].planned, true)
  assert.equal(result.heatmap[1].count, 0)
  assert.equal(result.heatmap[2].future, true)
})

test('Aufgabenstatistik zählt jeden vorgesehenen Termin genau einmal', () => {
  const task: Task = {
    id: 'task',
    title: 'Aufgabe',
    description: '',
    dueDate: '2027-01-01',
    priority: 'medium',
    recurrence: { type: 'daily' },
    completionHistory: [
      { occurrenceDate: '2027-01-01', completedAt: '' },
      { occurrenceDate: '2027-01-01', completedAt: '' },
    ],
    createdAt: '',
    updatedAt: '',
  }
  const categories: TaskCategory[] = []
  const result = taskStatistics([task], categories, {
    start: '2027-01-01',
    end: '2027-01-03',
  })
  assert.equal(result.completed, 1)
  assert.equal(result.open, 2)
})

test('Leere Datensätze ergeben keine Division durch null', () => {
  const result = habitStatistics(
    [],
    { start: '2027-01-01', end: '2027-01-31' },
    new Date(2027, 0, 31),
  )
  assert.equal(result.average, 0)
  assert.equal(result.perHabit.length, 0)
})

test('Archivierte Habits werden nicht ausgewertet', () => {
  const result = habitStatistics(
    [habit({ isArchived: true })],
    { start: '2027-01-01', end: '2027-01-31' },
    new Date(2027, 0, 31),
  )
  assert.equal(result.perHabit.length, 0)
})

import { defaults } from '../src/lib/personal.ts'
import { resolvePage, statisticsArea } from '../src/lib/modules.ts'
import { quantify, schoolMeans } from '../src/lib/statistics.ts'
test('Bereichsstatistik hängt nur vom eigenen aktiven Modul ab', () => {
  const s = defaults()
  s.hidden = ['statistics']
  assert.equal(resolvePage('statistics', s), 'dashboard')
  for (const id of ['reading', 'school', 'sport', 'tasks', 'habits'] as const) {
    const route = 'statistics/' + id
    assert.equal(resolvePage(route, s), 'statistics')
    assert.equal(statisticsArea(route, s), id)
    assert.equal(resolvePage(route, { ...s, hidden: [id] }), 'dashboard')
  }
  assert.equal(resolvePage('statistics/notes', s), 'dashboard')
})
test('Kennzahlen verwenden Singular nur für eins', () => {
  for (const [one, many] of [
    ['Buch', 'Bücher'],
    ['Einheit', 'Einheiten'],
    ['Prüfung', 'Prüfungen'],
  ]) {
    for (const n of [0, 1, 2])
      assert.equal(quantify(n, one, many), n + ' ' + (n === 1 ? one : many))
  }
})
test('Fachmittel nach System getrennt, fehlende Werte ignoriert', () => {
  const subjects = (
    [
      ['grades', 2],
      ['points', 14],
      ['grades', 1],
      ['points', null],
    ] as const
  ).map(([gradingSystem, average]) => ({ subject: { gradingSystem }, average }))
  assert.deepEqual(schoolMeans(subjects), [
    { system: 'grades', mean: 1.5 },
    { system: 'points', mean: 14 },
  ])
})

import { trainingDays } from '../src/lib/statistics.ts'
test('Trainingskalender trennt Planung und erfasste Einheiten am gleichen Tag', () => {
  const date = '2026-12-25'
  assert.deepEqual(
    trainingDays([date, date, '2026-12-24'], [date, '2026-12-26'], {
      start: date,
      end: date,
    }),
    [{ date, completed: 2, planned: 1 }],
  )
})
