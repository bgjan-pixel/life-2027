import type {
  GradeEntry,
  GradeSystem,
  Holiday,
  LearningSession,
  Subject,
  TimetableEntry,
} from '../types/school'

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

export function validateGrade(value: number, system: GradeSystem): boolean {
  return system === 'grades'
    ? value >= 1 && value <= 6
    : value >= 0 && value <= 15
}

export function calculateAverage(
  entries: GradeEntry[],
  system: GradeSystem,
): number | null {
  const valid = entries.filter((entry) =>
    validateGrade(entry.value, system),
  )
  if (valid.length === 0) return null
  const weighted = valid.reduce(
    (sum, entry) => sum + entry.value * entry.weight,
    0,
  )
  const weights = valid.reduce((sum, entry) => sum + entry.weight, 0)
  return Math.round((weighted / weights) * 100) / 100
}

export function calculateGroupAverage(
  entries: GradeEntry[],
  system: GradeSystem,
  groups: { name: string; percentage: number }[],
): number | null {
  const groupValues = groups
    .map((group) => {
      const groupEntries = entries.filter((entry) => entry.group === group.name)
      const average = calculateAverage(groupEntries, system)
      return average === null
        ? null
        : { average, percentage: group.percentage }
    })
    .filter((item): item is { average: number; percentage: number } =>
      Boolean(item),
    )
  const percentage = groupValues.reduce(
    (sum, item) => sum + item.percentage,
    0,
  )
  if (percentage === 0) return null
  const weighted = groupValues.reduce(
    (sum, item) => sum + item.average * item.percentage,
    0,
  )
  return Math.round((weighted / percentage) * 100) / 100
}

export function calculateSubjectAverage(
  subject: Subject,
  grades: GradeEntry[],
): number | null {
  const entries = grades.filter(
    (entry) =>
      entry.subjectId === subject.id &&
      entry.schoolYear === subject.schoolYear &&
      entry.term === subject.term,
  )
  if (subject.weightingMode === 'groups' && subject.weightingGroups) {
    return calculateGroupAverage(
      entries,
      subject.gradingSystem,
      subject.weightingGroups,
    )
  }
  return calculateAverage(entries, subject.gradingSystem)
}

export function targetStatus(
  average: number | null,
  target: number | undefined,
  system: GradeSystem,
): 'Kein Ziel' | 'Ziel erreicht' | 'Auf dem Weg' | 'Noch nicht erreicht' {
  if (average === null || target === undefined) return 'Kein Ziel'
  const reached =
    system === 'grades' ? average <= target : average >= target
  if (reached) return 'Ziel erreicht'
  const distance = system === 'grades' ? average - target : target - average
  return distance <= 1 ? 'Auf dem Weg' : 'Noch nicht erreicht'
}

export function learningMinutes(
  sessions: LearningSession[],
  start?: string,
  end?: string,
): number {
  return sessions
    .filter(
      (session) =>
        (!start || session.date >= start) && (!end || session.date <= end),
    )
    .reduce((sum, session) => sum + session.durationMinutes, 0)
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

export function getWeekPlan(
  timetable: TimetableEntry[],
  date: Date,
  week: 'A' | 'B' | 'weekly',
): TimetableEntry[] {
  const weekday = date.getDay() === 0 ? 7 : date.getDay()
  return timetable
    .filter(
      (entry) =>
        entry.weekday === weekday &&
        (week==='weekly' || entry.week === 'both' || entry.week === week),
    )
    .sort((a, b) => a.startTime.localeCompare(b.startTime))
}

export function getNextHoliday(
  holidays: Holiday[],
  referenceDate: string,
): Holiday | undefined {
  return [...holidays]
    .filter((holiday) => holiday.endDate >= referenceDate)
    .sort((a, b) => a.startDate.localeCompare(b.startDate))[0]
}

export function daysUntil(date: string, referenceDate: string): number {
  return Math.ceil(
    (parseDateKey(date).getTime() - parseDateKey(referenceDate).getTime()) /
      86400000,
  )
}
