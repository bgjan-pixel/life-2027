import type {
  Habit,
  HabitFrequency,
  HabitPeriod,
  HabitProgress,
} from '../types/habit'
import {
  addDays,
  endOfMonth,
  endOfWeek,
  endOfYear,
  fromDateKey,
  startOfMonth,
  startOfWeek,
  startOfYear,
  toDateKey,
} from './date'

function currentFrequency(habit: Habit, date: Date): HabitFrequency {
  const dateKey = toDateKey(date)
  const match = [...habit.frequencyHistory]
    .sort((a, b) => b.fromDate.localeCompare(a.fromDate))
    .find((history) => history.fromDate <= dateKey)

  return match?.frequency ?? habit.frequencyHistory[0]?.frequency ?? {
    type: 'daily',
  }
}
function periodBounds(period: HabitPeriod, referenceDate: Date) {
  if (period === 'week') {
    return { start: startOfWeek(referenceDate), end: endOfWeek(referenceDate) }
  }
  if (period === 'month') {
    return { start: startOfMonth(referenceDate), end: endOfMonth(referenceDate) }
  }
  return { start: startOfYear(referenceDate), end: endOfYear(referenceDate) }
}

function clampDate(date: Date, start: Date, end: Date): Date {
  if (date < start) return start
  if (date > end) return end
  return date
}

function frequencyExpectedForDay(
  frequency: HabitFrequency,
  date: Date,
): number {
  if (frequency.type === 'daily') return 1
  if (frequency.type === 'weekdays') {
    return frequency.weekdays?.includes(date.getDay()) ? 1 : 0
  }
  if (frequency.type === 'weekly') {
    return (frequency.count ?? 0) / 7
  }
  return (frequency.count ?? 0) /
    new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
}

export function calculateHabitProgress(
  habit: Habit,
  period: HabitPeriod,
  referenceDate: Date,
): HabitProgress {
  const bounds = periodBounds(period, referenceDate)
  const habitStart = fromDateKey(habit.startDate)
  const periodStart = clampDate(habitStart, bounds.start, bounds.end)
  const periodEnd = clampDate(referenceDate, bounds.start, bounds.end)

  if (periodStart > periodEnd) {
    return { habit, completed: 0, expected: 0, percentage: 0 }
  }

  let expected = 0
  let cursor = new Date(periodStart)
  while (cursor <= periodEnd) {
    expected += frequencyExpectedForDay(currentFrequency(habit, cursor), cursor)
    cursor = addDays(cursor, 1)
  }

  const validEntries = new Set(
    habit.entries.filter((entry) => {
      const date = fromDateKey(entry)
      return date >= periodStart && date <= periodEnd
    }),
  )
  const completed = validEntries.size
  const percentage =
    expected > 0 ? Math.min(100, Math.round((completed / expected) * 100)) : 0

  return {
    habit,
    completed,
    expected: Math.round(expected * 100) / 100,
    percentage,
  }
}

export function calculateYearProgress(referenceDate: Date) {
  const year = 2027
  const start = new Date(year, 0, 1)
  const end = new Date(year, 11, 31)
  const totalDays = Math.round((end.getTime() - start.getTime()) / 86400000) + 1

  if (referenceDate < start) {
    return { percentage: 0, elapsedDays: 0, remainingDays: totalDays }
  }
  if (referenceDate > end) {
    return { percentage: 100, elapsedDays: totalDays, remainingDays: 0 }
  }

  const elapsedDays =
    Math.round((referenceDate.getTime() - start.getTime()) / 86400000) + 1
  return {
    percentage: Math.round((elapsedDays / totalDays) * 100),
    elapsedDays,
    remainingDays: totalDays - elapsedDays,
  }
}

