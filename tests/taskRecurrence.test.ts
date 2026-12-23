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
  assert.deepEqual(
    getScheduledDates(monthly, '2027-01-01', '2027-04-30'),
    ['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30'],
  )
})

test('jährliche Wiederholung berücksichtigt Schaltjahre', () => {
  const yearly = task({
    dueDate: '2024-02-29',
    recurrence: { type: 'yearly' },
  })
  assert.equal(
    toDateKey(
      addRecurrenceStep(
        parseDateKey(yearly.dueDate),
        yearly.recurrence,
        1,
      ),
    ),
    '2025-02-28',
  )
})

test('benutzerdefinierte Wochenintervalle verwenden den ursprünglichen Plan', () => {
  const custom = task({
    dueDate: '2027-01-01',
    recurrence: { type: 'custom', interval: 2, unit: 'weeks' },
  })
  assert.deepEqual(
    getScheduledDates(custom, '2027-01-01', '2027-02-20'),
    ['2027-01-01', '2027-01-15', '2027-01-29', '2027-02-12'],
  )
})

test('verspätetes Abhaken verschiebt die nächste Wiederholung nicht', () => {
  const daily = task({
    dueDate: '2027-01-01',
    recurrence: { type: 'daily' },
  })
  const completed = toggleTaskOccurrence(daily, '2027-01-01')
  assert.equal(
    getOutstandingOccurrence(completed, '2027-01-03'),
    '2027-01-02',
  )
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
