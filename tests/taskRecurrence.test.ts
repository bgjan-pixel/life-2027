import { taskRows, getDashboardTaskCounts } from '../src/lib/taskSelectors.ts'
import assert from 'node:assert/strict'
import test from 'node:test'
import type { Task } from '../src/types/task'
import {
  addRecurrenceStep,
  getCompletedOccurrenceKeys,
  getOutstandingOccurrence,
  getScheduledDates,
  parseDateKey,
  toDateKey,
  toggleTaskOccurrence,
} from '../src/lib/taskRecurrence.ts'

function task(overrides: Partial<Task> = {}): Task {
  return {
    id: 'task-1',
    title: 'Testaufgabe',
    description: '',
    dueDate: '2027-01-31',
    priority: 'medium',
    recurrence: { type: 'monthly' },
    completionHistory: [],
    createdAt: '2027-01-01T00:00:00.000Z',
    updatedAt: '2027-01-01T00:00:00.000Z',
    ...overrides,
  }
}

test('monatliche Wiederholung bleibt am ursprünglichen Monatsende', () => {
  const monthly = task()
  assert.deepEqual(getScheduledDates(monthly, '2027-01-01', '2027-04-30'), [
    '2027-01-31',
    '2027-02-28',
    '2027-03-31',
    '2027-04-30',
  ])
})

test('jährliche Wiederholung berücksichtigt Schaltjahre', () => {
  const yearly = task({
    dueDate: '2024-02-29',
    recurrence: { type: 'yearly' },
  })
  assert.equal(
    toDateKey(
      addRecurrenceStep(parseDateKey(yearly.dueDate), yearly.recurrence, 1),
    ),
    '2025-02-28',
  )
})

test('benutzerdefinierte Wochenintervalle verwenden den ursprünglichen Plan', () => {
  const custom = task({
    dueDate: '2027-01-01',
    recurrence: { type: 'custom', interval: 2, unit: 'weeks' },
  })
  assert.deepEqual(getScheduledDates(custom, '2027-01-01', '2027-02-20'), [
    '2027-01-01',
    '2027-01-15',
    '2027-01-29',
    '2027-02-12',
  ])
})

test('verspätetes Abhaken verschiebt die nächste Wiederholung nicht', () => {
  const daily = task({
    dueDate: '2027-01-01',
    recurrence: { type: 'daily' },
  })
  const completed = toggleTaskOccurrence(daily, '2027-01-01')
  assert.equal(getOutstandingOccurrence(completed, '2027-01-03'), '2027-01-02')
})

test('doppeltes Abhaken erzeugt keinen zweiten Historieneintrag', () => {
  const original = task()
  const completed = toggleTaskOccurrence(original, '2027-01-31')
  const toggledBack = toggleTaskOccurrence(completed, '2027-01-31')
  assert.equal(getCompletedOccurrenceKeys(toggledBack).size, 0)
  assert.equal(
    toggleTaskOccurrence(completed, '2027-01-31').completionHistory.length,
    0,
  )
})

test('Hausaufgabe verschwindet überall und lässt sich wieder öffnen', () => {
  const date = '2027-01-31'
  const done = toggleTaskOccurrence(
    task({ source: 'school', recurrence: { type: 'once' } }),
    date,
  )
  for (const view of ['today', 'upcoming', 'overdue', 'all'] as const)
    assert.equal(taskRows([done], view, date).length, 0)
  assert.equal(getDashboardTaskCounts([done], date).today.length, 0)
  assert.equal(taskRows([done], 'completed', date).length, 1)
  assert.equal(
    taskRows([toggleTaskOccurrence(done, date)], 'today', date).length,
    1,
  )
})
test('Alle erledigten Vorkommen einzeln filtern und richtigen offenen Termin wählen', () => {
  const t = task({
    recurrence: { type: 'daily' },
    completionHistory: ['2027-01-31', '2027-02-02'].map((occurrenceDate) => ({
      occurrenceDate,
      completedAt: occurrenceDate + 'T12:00:00Z',
    })),
  })
  const date = '2027-02-03'
  assert.equal(taskRows([t], 'completed', date).length, 2)
  assert.equal(
    taskRows([t], 'completed', date, { fromDate: '2027-02-01' }, 'TEST')[0]
      .occurrenceDate,
    '2027-02-02',
  )
  assert.equal(taskRows([t], 'completed', date, { priority: 'high' }).length, 0)
  assert.equal(taskRows([t], 'overdue', date)[0].occurrenceDate, '2027-02-01')
  assert.equal(taskRows([t], 'today', date)[0].occurrenceDate, date)
  assert.equal(taskRows([t], 'upcoming', date)[0].occurrenceDate, '2027-02-04')
  assert.equal(
    toggleTaskOccurrence(t, '2027-01-31').completionHistory.length,
    1,
  )
})
