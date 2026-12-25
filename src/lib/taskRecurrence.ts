import type { Task, TaskRecurrence } from '../types/task'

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

function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate()
}

function addMonthsClamped(anchor: Date, monthCount: number): Date {
  const targetMonth = anchor.getMonth() + monthCount
  const targetYear = anchor.getFullYear() + Math.floor(targetMonth / 12)
  const normalizedMonth = ((targetMonth % 12) + 12) % 12
  const day = Math.min(
    anchor.getDate(),
    daysInMonth(targetYear, normalizedMonth),
  )
  return new Date(targetYear, normalizedMonth, day)
}

function addYearsClamped(anchor: Date, yearCount: number): Date {
  const targetYear = anchor.getFullYear() + yearCount
  const day = Math.min(
    anchor.getDate(),
    daysInMonth(targetYear, anchor.getMonth()),
  )
  return new Date(targetYear, anchor.getMonth(), day)
}

export function recurrenceStep(recurrence: TaskRecurrence): {
  unit: 'days' | 'months'
  amount: number
} {
  switch (recurrence.type) {
    case 'daily':
      return { unit: 'days', amount: 1 }
    case 'weekly':
      return { unit: 'days', amount: 7 }
    case 'biweekly':
      return { unit: 'days', amount: 14 }
    case 'triweekly':
      return { unit: 'days', amount: 21 }
    case 'monthly':
      return { unit: 'months', amount: 1 }
    case 'yearly':
      return { unit: 'months', amount: 12 }
    case 'custom':
      if (recurrence.unit === 'months') {
        return {
          unit: 'months',
          amount: Math.max(1, recurrence.interval ?? 1),
        }
      }
      return {
        unit: 'days',
        amount: Math.max(
          1,
          (recurrence.interval ?? 1) * (recurrence.unit === 'weeks' ? 7 : 1),
        ),
      }
    default:
      return { unit: 'days', amount: 0 }
  }
}

export function addRecurrenceStep(
  anchor: Date,
  recurrence: TaskRecurrence,
  stepCount: number,
): Date {
  const step = recurrenceStep(recurrence)
  if (step.amount === 0) return new Date(anchor)
  if (step.unit === 'days') {
    const result = new Date(anchor)
    result.setDate(result.getDate() + step.amount * stepCount)
    return result
  }
  if (recurrence.type === 'yearly') {
    return addYearsClamped(anchor, stepCount)
  }
  return addMonthsClamped(anchor, step.amount * stepCount)
}

// Seek from the original anchor so month-end clamping and local DST changes
// never shift the schedule of later occurrences.
function near(anchor: Date, target: Date, rule: TaskRecurrence) {
  const { unit, amount } = recurrenceStep(rule)
  const span =
    unit === 'months'
      ? (target.getFullYear() - anchor.getFullYear()) * 12 +
        target.getMonth() -
        anchor.getMonth()
      : Math.round((target.getTime() - anchor.getTime()) / 86400000)
  return Math.max(0, Math.floor(span / amount) - 1)
}

export function scheduledOnOrAfter(
  task: Pick<Task, 'dueDate' | 'recurrence'>,
  date: string,
) {
  if (task.recurrence.type === 'once' || date <= task.dueDate)
    return task.dueDate
  const anchor = parseDateKey(task.dueDate),
    target = parseDateKey(date)
  if (recurrenceStep(task.recurrence).amount <= 0) return task.dueDate
  let step = near(anchor, target, task.recurrence)
  let candidate = addRecurrenceStep(anchor, task.recurrence, step)
  while (candidate < target)
    candidate = addRecurrenceStep(anchor, task.recurrence, ++step)
  return toDateKey(candidate)
}
export function isOccurrenceScheduled(task: Task, occurrenceDate: string) {
  return getScheduledDates(task, occurrenceDate, occurrenceDate).length === 1
}

export function getScheduledDates(
  task: Pick<Task, 'dueDate' | 'recurrence'>,
  rangeStart: string,
  rangeEnd: string,
): string[] {
  const start = parseDateKey(rangeStart)
  const end = parseDateKey(rangeEnd)
  const anchor = parseDateKey(task.dueDate)
  if (end < anchor) return []
  if (task.recurrence.type === 'once') {
    return anchor >= start && anchor <= end ? [task.dueDate] : []
  }
  if (recurrenceStep(task.recurrence).amount <= 0) return []

  const result: string[] = []
  let step = near(anchor, start, task.recurrence)
  let candidate = addRecurrenceStep(anchor, task.recurrence, step)
  while (candidate <= end) {
    if (candidate >= start) result.push(toDateKey(candidate))
    step += 1
    candidate = addRecurrenceStep(anchor, task.recurrence, step)
  }
  return result
}

export function getCompletedOccurrenceKeys(task: Task): Set<string> {
  return new Set(task.completionHistory.map((item) => item.occurrenceDate))
}

export function getOutstandingOccurrence(
  task: Task,
  referenceDate: string,
): string | undefined {
  const reference = parseDateKey(referenceDate)
  const anchor = parseDateKey(task.dueDate)
  const completed = getCompletedOccurrenceKeys(task)
  if (task.recurrence.type === 'once') {
    return anchor <= reference && !completed.has(task.dueDate)
      ? task.dueDate
      : undefined
  }
  if (recurrenceStep(task.recurrence).amount <= 0) return undefined

  let step = 0
  let candidate = anchor
  while (candidate <= reference) {
    const key = toDateKey(candidate)
    if (!completed.has(key)) return key
    step += 1
    candidate = addRecurrenceStep(anchor, task.recurrence, step)
  }

  return undefined
}

export function getNextOccurrence(
  task: Task,
  referenceDate: string,
): string | undefined {
  const reference = parseDateKey(referenceDate)
  const anchor = parseDateKey(task.dueDate)
  const completed = getCompletedOccurrenceKeys(task)
  if (task.recurrence.type === 'once') {
    return anchor > reference && !completed.has(task.dueDate)
      ? task.dueDate
      : undefined
  }
  if (recurrenceStep(task.recurrence).amount <= 0) return undefined

  let step = near(anchor, reference, task.recurrence)
  let candidate = addRecurrenceStep(anchor, task.recurrence, step)
  while (candidate <= reference) {
    step += 1
    candidate = addRecurrenceStep(anchor, task.recurrence, step)
  }
  while (completed.has(toDateKey(candidate))) {
    step += 1
    candidate = addRecurrenceStep(anchor, task.recurrence, step)
  }
  return toDateKey(candidate)
}

export function toggleTaskOccurrence(task: Task, occurrenceDate: string): Task {
  const completed = task.completionHistory.some(
    (item) => item.occurrenceDate === occurrenceDate,
  )
  return {
    ...task,
    completionHistory: completed
      ? task.completionHistory.filter(
          (item) => item.occurrenceDate !== occurrenceDate,
        )
      : [
          ...task.completionHistory,
          {
            occurrenceDate,
            completedAt: new Date().toISOString(),
          },
        ],
    updatedAt: new Date().toISOString(),
  }
}
