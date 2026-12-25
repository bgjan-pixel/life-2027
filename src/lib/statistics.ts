import { frequencyForDate } from './frequency.ts'
import type { Habit } from '../types/habit'
import type { Task, TaskCategory } from '../types/task'
import type { SportActivity, SportCategory } from '../types/sport'
import type { SchoolData } from '../types/school'
import type { ReadingData } from '../types/reading'
import {
  calculateSubjectAverage,
  learningMinutes,
  targetStatus,
} from './schoolCalculations.ts'
import {
  calculateReadingGoal,
  readingStatistics,
} from './readingCalculations.ts'
import { getScheduledDates } from './taskRecurrence.ts'

export type StatisticPeriod =
  'today' | 'week' | 'month' | 'quarter' | 'year' | 'custom'

export interface DateRange {
  start: string
  end: string
}

export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function parseDateKey(value: string): Date {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function getPeriodRange(
  period: StatisticPeriod,
  reference: Date,
  customStart?: string,
  customEnd?: string,
): DateRange {
  if (period === 'custom' && customStart && customEnd) {
    return { start: customStart, end: customEnd }
  }
  const start = new Date(reference)
  const end = new Date(reference)
  if (period === 'today') {
    start.setHours(0, 0, 0, 0)
    end.setHours(0, 0, 0, 0)
  } else if (period === 'week') {
    const day = (start.getDay() + 6) % 7
    start.setDate(start.getDate() - day)
    end.setTime(start.getTime())
    end.setDate(start.getDate() + 6)
  } else if (period === 'month') {
    start.setDate(1)
    end.setMonth(end.getMonth() + 1, 0)
  } else if (period === 'quarter') {
    const quarterMonth = Math.floor(start.getMonth() / 3) * 3
    start.setMonth(quarterMonth, 1)
    end.setMonth(quarterMonth + 3, 0)
  } else {
    start.setMonth(0, 1)
    end.setMonth(11, 31)
  }
  return { start: toDateKey(start), end: toDateKey(end) }
}

export function shiftPeriod(
  period: StatisticPeriod,
  reference: Date,
  offset: number,
): Date {
  const result = new Date(reference)
  if (period === 'today') result.setDate(result.getDate() + offset)
  else if (period === 'week') result.setDate(result.getDate() + offset * 7)
  else if (period === 'month') result.setMonth(result.getMonth() + offset, 1)
  else if (period === 'quarter')
    result.setMonth(result.getMonth() + offset * 3, 1)
  else if (period === 'year') result.setFullYear(result.getFullYear() + offset)
  return result
}

function expectedForDate(habit: Habit, date: string): number {
  const frequency = frequencyForDate(habit, date)
  const current = parseDateKey(date)
  if (frequency.type === 'daily') return 1
  if (frequency.type === 'weekdays') {
    return frequency.weekdays?.includes(current.getDay()) ? 1 : 0
  }
  if (frequency.type === 'weekly') return (frequency.count ?? 0) / 7
  return (
    (frequency.count ?? 0) /
    new Date(current.getFullYear(), current.getMonth() + 1, 0).getDate()
  )
}

export function habitStatistics(
  habits: Habit[],
  range: DateRange,
  referenceDate: Date,
) {
  const today = toDateKey(referenceDate)
  const active = habits.filter((habit) => !habit.isArchived)
  const perHabit = active.map((habit) => {
    let expected = 0
    let completed = 0
    const cursor = parseDateKey(range.start)
    const end = parseDateKey(range.end)
    const todayDate = parseDateKey(today)
    while (cursor <= end) {
      const key = toDateKey(cursor)
      if (key >= habit.startDate && cursor <= todayDate) {
        expected += expectedForDate(habit, key)
        if (habit.entries.includes(key)) completed += 1
      }
      cursor.setDate(cursor.getDate() + 1)
    }
    const streaks = calculateHabitStreaks(habit, range, referenceDate)
    return {
      habit,
      completed,
      expected: Math.round(expected * 100) / 100,
      percentage:
        expected > 0
          ? Math.min(100, Math.round((completed / expected) * 100))
          : 0,
      currentStreak: streaks.current,
      longestStreak: streaks.longest,
    }
  })
  const average =
    perHabit.length === 0
      ? 0
      : Math.round(
          (perHabit.reduce((sum, item) => sum + item.percentage, 0) /
            perHabit.length) *
            10,
        ) / 10

  const heatmap: {
    date: string
    count: number
    planned: boolean
    future: boolean
    completedHabits: string[]
  }[] = []
  const cursor = parseDateKey(range.start)
  const end = parseDateKey(range.end)
  while (cursor <= end) {
    const key = toDateKey(cursor)
    const plannedHabits = active.filter(
      (habit) => key >= habit.startDate && expectedForDate(habit, key) > 0,
    )
    const completedHabits = plannedHabits
      .filter((habit) => habit.entries.includes(key))
      .map((habit) => habit.name)
    heatmap.push({
      date: key,
      count: completedHabits.length,
      planned: plannedHabits.length > 0,
      future: key > today,
      completedHabits,
    })
    cursor.setDate(cursor.getDate() + 1)
  }

  return { average, perHabit, heatmap }
}

function calculateHabitStreaks(
  habit: Habit,
  range: DateRange,
  referenceDate: Date,
) {
  const frequency = frequencyForDate(habit, range.end)
  const cursor = parseDateKey(range.start)
  const end = parseDateKey(range.end)
  const today = toDateKey(referenceDate)
  let current = 0
  let longest = 0
  let running = 0

  if (frequency.type === 'weekly' || frequency.type === 'monthly') {
    const bucket = frequency.type === 'weekly' ? 7 : 30
    const target = frequency.count ?? 0
    let bucketStart = new Date(cursor)
    while (bucketStart <= end && toDateKey(bucketStart) <= today) {
      let completed = 0
      const bucketEnd = new Date(bucketStart)
      bucketEnd.setDate(bucketEnd.getDate() + bucket - 1)
      const iteration = new Date(bucketStart)
      while (
        iteration <= bucketEnd &&
        iteration <= end &&
        toDateKey(iteration) <= today
      ) {
        const key = toDateKey(iteration)
        if (habit.entries.includes(key)) completed += 1
        iteration.setDate(iteration.getDate() + 1)
      }
      if (completed >= target) {
        running += 1
        longest = Math.max(longest, running)
      } else if (toDateKey(bucketEnd) <= today && bucketEnd <= end) {
        running = 0
      }
      bucketStart.setDate(bucketStart.getDate() + bucket)
    }
    current = running
  } else {
    while (cursor <= end) {
      const key = toDateKey(cursor)
      const planned =
        key >= habit.startDate &&
        key <= today &&
        expectedForDate(habit, key) > 0
      if (planned) {
        if (habit.entries.includes(key)) {
          running += 1
          longest = Math.max(longest, running)
        } else {
          running = 0
        }
      }
      cursor.setDate(cursor.getDate() + 1)
    }
    current = running
  }
  return { current, longest }
}

export function taskStatistics(
  tasks: Task[],
  categories: TaskCategory[],
  range: DateRange,
) {
  let completed = 0
  let open = 0
  let overdue = 0
  const datesDone: string[] = []
  const today = toDateKey(new Date())
  const byCategory = categories.map((category) => ({
    category,
    count: 0,
  }))
  const byPriority = { low: 0, medium: 0, high: 0 }
  const recurring = { scheduled: 0, completed: 0 }

  for (const task of tasks) {
    const dates = getScheduledDates(task, range.start, range.end)
    const completionKeys = new Set(
      task.completionHistory.map((entry) => entry.occurrenceDate),
    )
    for (const date of dates) {
      const done = completionKeys.has(date)
      if (done) {
        completed += 1
        datesDone.push(date)
        const category = byCategory.find(
          (item) => item.category.id === task.categoryId,
        )
        if (category) category.count += 1
        byPriority[task.priority] += 1
      } else {
        open += 1
        if (date < today) overdue += 1
      }
      if (task.recurrence.type !== 'once') {
        recurring.scheduled += 1
        if (done) recurring.completed += 1
      }
    }
  }
  const total = completed + open
  return {
    completed,
    open,
    overdue,
    datesDone,
    quote: total === 0 ? 0 : Math.round((completed / total) * 100),
    byCategory,
    byPriority,
    recurring,
  }
}

export function sportStatistics(
  activities: SportActivity[],
  categories: SportCategory[],
  range: DateRange,
) {
  const filtered = activities.filter(
    (activity) => activity.date >= range.start && activity.date <= range.end,
  )
  const minutes = filtered.reduce(
    (sum, activity) => sum + (activity.durationMinutes ?? 0),
    0,
  )
  const byCategory = categories.map((category) => ({
    category,
    count: filtered.filter((activity) => activity.categoryId === category.id)
      .length,
  }))
  const days =
    Math.round(
      (parseDateKey(range.end).getTime() -
        parseDateKey(range.start).getTime()) /
        86400000,
    ) + 1
  return {
    minutes,
    count: filtered.length,
    activeDays: new Set(filtered.map((a) => a.date)).size,
    mean: minutes
      ? Math.round(
          minutes /
            filtered.filter((a) => a.durationMinutes !== undefined).length,
        )
      : null,
    hours: Math.round((minutes / 60) * 10) / 10,
    byCategory,
    averagePerWeek:
      Math.round((filtered.length / Math.max(1, days / 7)) * 10) / 10,
    mostActive:
      byCategory.filter((i) => i.count).sort((a, b) => b.count - a.count)[0]
        ?.category.name ?? '—',
  }
}

export function schoolStatistics(school: SchoolData, range: DateRange) {
  const gradeEntries = school.grades.filter(
    (grade) => grade.date >= range.start && grade.date <= range.end,
  )
  const subjects = school.subjects
    .filter((subject) => !subject.isArchived)
    .map((subject) => {
      const entries = gradeEntries.filter(
        (entry) => entry.subjectId === subject.id,
      )
      const average = calculateSubjectAverage(subject, entries)
      return {
        subject,
        history: entries.sort((a, b) => a.date.localeCompare(b.date)),
        average,
        targetStatus: targetStatus(
          average,
          subject.target,
          subject.gradingSystem,
        ),
      }
    })
  const learningBySubject = school.subjects.map((subject) => ({
    subject,
    minutes: learningMinutes(
      school.learningSessions.filter(
        (session) => session.subjectId === subject.id,
      ),
      range.start,
      range.end,
    ),
  }))
  return {
    subjects,
    learningBySubject,
    exams: school.exams.filter(
      (exam) => exam.date >= range.start && exam.date <= range.end,
    ).length,
  }
}

export function readingStatisticsForRange(
  reading: ReadingData,
  range: DateRange,
  referenceDate: Date,
) {
  const completed = reading.books.filter(
    (book) =>
      book.status === 'read' &&
      book.completionDate &&
      book.completionDate >= range.start &&
      book.completionDate <= range.end,
  )
  const authors = new Map<string, number>()
  const ratings = new Map<number, number>()
  for (const book of completed) {
    authors.set(book.author, (authors.get(book.author) ?? 0) + 1)
    if (book.rating)
      ratings.set(book.rating, (ratings.get(book.rating) ?? 0) + 1)
  }
  const withPages = completed.filter((b) => b.totalPages)
  const stats = readingStatistics(completed, referenceDate)
  const goal = reading.goals.find(
    (item) => item.year === referenceDate.getFullYear(),
  )
  const goalStats = calculateReadingGoal(
    reading.books,
    goal ?? { year: referenceDate.getFullYear(), books: 12 },
  )
  return {
    goalBooks: goal?.books ?? 12,
    calendar: readingStatistics(reading.books, referenceDate),
    averageDurationDays: stats.averageDurationDays,
    completedBooks: completed.length,
    authors: [...authors]
      .map(([author, count]) => ({ author, count }))
      .sort((a, b) => b.count - a.count),
    averagePages: withPages.length
      ? Math.round(
          withPages.reduce((n, b) => n + (b.totalPages ?? 0), 0) /
            withPages.length,
        )
      : null,
    ratings: [...ratings]
      .sort(([a], [b]) => a - b)
      .map(([rating, value]) => ({ name: String(rating), value })),
    dates: completed.map((b) => b.completionDate!),
    pages: completed.reduce((sum, book) => sum + (book.totalPages ?? 0), 0),
    goalStats,
    averageRating: stats.averageRating,
    genreCounts: stats.genreCounts,
  }
}

export function quantify(n: number, one: string, many: string) {
  return n.toLocaleString('de-DE') + ' ' + (n === 1 ? one : many)
}
export function schoolMeans(
  subjects: {
    subject: { gradingSystem: 'grades' | 'points' }
    average: number | null
  }[],
) {
  return (['grades', 'points'] as const).flatMap((system) => {
    const values = subjects.flatMap((s) =>
      s.subject.gradingSystem === system && s.average !== null
        ? [s.average]
        : [],
    )
    return values.length
      ? [
          {
            system,
            mean: values.reduce((sum, n) => sum + n, 0) / values.length,
          },
        ]
      : []
  })
}

export function trainingDays(
  completed: string[],
  planned: string[],
  range: DateRange,
) {
  const days = new Map<
    string,
    { date: string; completed: number; planned: number }
  >()
  function count(date: string, kind: 'completed' | 'planned') {
    if (date < range.start || date > range.end) return
    const day = days.get(date) ?? { date, completed: 0, planned: 0 }
    day[kind]++
    days.set(date, day)
  }
  for (const date of completed) count(date, 'completed')
  for (const date of planned) count(date, 'planned')
  return [...days.values()].sort((a, b) => a.date.localeCompare(b.date))
}
