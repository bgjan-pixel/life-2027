import type {
  SportActivity,
  SportCategory,
  SportPeriod,
  SportStats,
} from '../types/sport'

export function parseDateKey(value: string): Date {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function toDateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function startOfWeek(date: Date): Date {
  const result = new Date(date)
  const day = result.getDay()
  result.setDate(result.getDate() - ((day + 6) % 7))
  result.setHours(0, 0, 0, 0)
  return result
}

export function endOfWeek(date: Date): Date {
  const result = startOfWeek(date)
  result.setDate(result.getDate() + 6)
  return result
}

export function getPeriodRange(
  period: SportPeriod,
  referenceDate: Date,
): { start: string; end: string } {
  let start: Date
  let end: Date

  if (period === 'week') {
    start = startOfWeek(referenceDate)
    end = endOfWeek(referenceDate)
  } else if (period === 'month') {
    start = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), 1)
    end = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth() + 1,
      0,
    )
  } else {
    start = new Date(referenceDate.getFullYear(), 0, 1)
    end = new Date(referenceDate.getFullYear(), 11, 31)
  }

  return { start: toDateKey(start), end: toDateKey(end) }
}

export function filterActivitiesByRange(
  activities: SportActivity[],
  start: string,
  end: string,
): SportActivity[] {
  return activities.filter(
    (activity) => activity.date >= start && activity.date <= end,
  )
}

export function calculateSportStats(
  activities: SportActivity[],
  categories: SportCategory[],
  rangeStart?: string,
  rangeEnd?: string,
): SportStats {
  const filtered =
    rangeStart && rangeEnd
      ? filterActivitiesByRange(activities, rangeStart, rangeEnd)
      : activities

  const byCategory = categories.map((category) => {
    const matching = filtered.filter(
      (activity) => activity.categoryId === category.id,
    )
    return {
      category,
      count: matching.length,
      durationMinutes: matching.reduce(
        (total, activity) => total + (activity.durationMinutes ?? 0),
        0,
      ),
    }
  })

  const monthNames = [
    'Jan',
    'Feb',
    'Mär',
    'Apr',
    'Mai',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Okt',
    'Nov',
    'Dez',
  ]
  const monthly = monthNames.map((label, index) => ({
    month: index + 1,
    label,
    count: filtered.filter(
      (activity) => parseDateKey(activity.date).getMonth() === index,
    ).length,
  }))

  const totalMinutes = filtered.reduce(
    (total, activity) => total + (activity.durationMinutes ?? 0),
    0,
  )

  return {
    totalActivities: filtered.length,
    totalHours: Math.round((totalMinutes / 60) * 10) / 10,
    byCategory,
    monthly,
  }
}
