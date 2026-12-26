import type { Habit } from '../types/habit'
import type { Space } from './personal.ts'
import { frequencyForDate } from './frequency.ts'
import { fromDateKey, toDateKey } from './date.ts'

export function allowsCount(h: Habit, date: string) {
  const type = frequencyForDate(h, date).type
  return type === 'weekly' || type === 'monthly'
}
export function eligible(h: Habit, date: string, today: string) {
  if (
    !/^\d{4}-\d\d-\d\d$/.test(date) ||
    date < h.startDate ||
    date > today ||
    toDateKey(fromDateKey(date)) !== date
  )
    return false
  const f = frequencyForDate(h, date)
  return (
    f.type !== 'weekdays' || !!f.weekdays?.includes(fromDateKey(date).getDay())
  )
}
export function dayCount(h: Habit, date: string) {
  return h.entries.includes(date)
    ? allowsCount(h, date)
      ? (h.amounts?.[date] ?? 1)
      : 1
    : 0
}
// Overlay only this profile's corrections on shared legacy rows. Zero is a removal.
export function corrected(h: Habit, s: Space): Habit {
  const days = s.habitDays?.filter(
    (row) => row.id === h.id && row.created === h.createdAt,
  )
  if (!days?.length) return h
  const entries = new Set(h.entries),
    amounts: Record<string, number> = {}
  for (const d of days) {
    if (d.count) {
      entries.add(d.date)
      amounts[d.date] = d.count
    } else entries.delete(d.date)
  }
  return { ...h, entries: [...entries].sort(), amounts }
}
export function recordDay(
  s: Space,
  h: Habit,
  date: string,
  amount?: number,
  now = new Date(),
): Space {
  const today = toDateKey(now)
  const count = amount ?? (dayCount(h, date) ? 0 : 1)
  if (
    !Number.isSafeInteger(count) ||
    count < 0 ||
    count > 99999 ||
    (!allowsCount(h, date) && count > 1)
  )
    return s
  if (
    !eligible(h, date, today) &&
    !(count === 0 && date <= today && h.entries.includes(date))
  )
    return s
  const days = (s.habitDays ?? []).filter(
    (row) =>
      row.id !== h.id || row.created !== h.createdAt || row.date !== date,
  )
  return {
    ...s,
    habitDays: [
      ...days,
      {
        id: h.id,
        created: h.createdAt,
        date,
        count,
        changedAt: now.toISOString(),
      },
    ],
  }
}

export function calculateHabitStreaks(
  habit: Habit,
  range: { start: string; end: string },
  referenceDate: Date,
) {
  const today = toDateKey(referenceDate)
  let current = 0,
    longest = 0
  const cursor = fromDateKey(
    range.start > habit.startDate ? range.start : habit.startDate,
  )
  const end = fromDateKey(range.end < today ? range.end : today)
  while (cursor <= end) {
    const key = toDateKey(cursor)
    const f = frequencyForDate(habit, key)
    const until = new Date(cursor)
    if (f.type === 'weekly')
      until.setDate(cursor.getDate() + ((7 - cursor.getDay()) % 7))
    if (f.type === 'monthly') until.setMonth(cursor.getMonth() + 1, 0)
    let actual = 0,
      target = 0
    const change = habit.frequencyHistory
      .filter((v) => v.fromDate > key)
      .map((v) => v.fromDate)
      .sort()[0]
    if (change && change <= toDateKey(until)) {
      until.setTime(fromDateKey(change).getTime())
      until.setDate(until.getDate() - 1)
    }
    until.setHours(0, 0, 0, 0)
    while (cursor <= end && cursor <= until) {
      const d = toDateKey(cursor),
        expected =
          f.type === 'weekly'
            ? (f.count ?? 0) / 7
            : f.type === 'monthly'
              ? (f.count ?? 0) /
                new Date(
                  cursor.getFullYear(),
                  cursor.getMonth() + 1,
                  0,
                ).getDate()
              : Number(eligible(habit, d, today))
      target += expected
      if (expected > 0) actual += dayCount(habit, d)
      cursor.setDate(cursor.getDate() + 1)
    }
    if (!target) continue
    if (actual + 1e-8 >= target && (until <= end || actual >= (f.count ?? 1)))
      longest = Math.max(longest, ++current)
    else if (until <= end && toDateKey(until) < today) current = 0
  }
  return { current, longest }
}
