import assert from 'node:assert/strict'
import test from 'node:test'
import { defaultSportCategories } from '../src/data/defaultSportCategories.ts'
import {
  calculateSportStats,
  filterActivitiesByRange,
  getPeriodRange,
} from '../src/lib/sportStats.ts'
import type { SportActivity } from '../src/types/sport'

function activity(
  id: string,
  categoryId: string,
  date: string,
  durationMinutes?: number,
): SportActivity {
  return {
    id,
    categoryId,
    date,
    durationMinutes,
    notes: '',
    createdAt: '2027-01-01T00:00:00.000Z',
    updatedAt: '2027-01-01T00:00:00.000Z',
  }
}

test('Datumsfilter berücksichtigt nur Einheiten im gewünschten Bereich', () => {
  const activities = [
    activity('one', 'tennis', '2027-01-10', 60),
    activity('two', 'gym', '2027-01-20', 30),
    activity('three', 'cardio', '2027-02-01', 45),
  ]
  assert.deepEqual(
    filterActivitiesByRange(activities, '2027-01-10', '2027-01-31').map(
      (item) => item.id,
    ),
    ['one', 'two'],
  )
})

test('Einheiten ohne Dauer zählen zur Anzahl, aber nicht zur Sportdauer', () => {
  const activities = [
    activity('one', 'tennis', '2027-01-10', 60),
    activity('two', 'tennis', '2027-01-11'),
  ]
  const stats = calculateSportStats(activities, defaultSportCategories)
  assert.equal(stats.totalActivities, 2)
  assert.equal(stats.totalHours, 1)
  assert.equal(
    stats.byCategory.find((item) => item.category.id === 'tennis')?.count,
    2,
  )
})

test('Monatsstatistik zählt Einheiten im richtigen Monat', () => {
  const activities = [
    activity('one', 'gym', '2027-01-31', 30),
    activity('two', 'gym', '2027-02-01', 30),
    activity('three', 'gym', '2027-02-28', 30),
  ]
  const stats = calculateSportStats(activities, defaultSportCategories)
  assert.equal(stats.monthly[0].count, 1)
  assert.equal(stats.monthly[1].count, 2)
})

test('Wochenbereich beginnt am Montag und endet am Sonntag', () => {
  const range = getPeriodRange('week', new Date(2027, 0, 6))
  assert.deepEqual(range, {
    start: '2027-01-04',
    end: '2027-01-10',
  })
})
