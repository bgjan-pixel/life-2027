import type {
  Task,
  TaskFilters,
  TaskView,
} from '../types/task'
import {
  getCompletedOccurrenceKeys,
  getNextOccurrence,
  getOutstandingOccurrence,
  isOccurrenceScheduled,
  parseDateKey,
} from './taskRecurrence'

function previousDateKey(value: string): string {
  const date = parseDateKey(value)
  date.setDate(date.getDate() - 1)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function taskIsCompletedOn(task: Task, date: string): boolean {
  return getCompletedOccurrenceKeys(task).has(date)
}

export function taskMatchesFilters(task: Task, filters: TaskFilters): boolean {
  if (filters.categoryId && task.categoryId !== filters.categoryId) return false
  if (filters.priority && task.priority !== filters.priority) return false
  if (filters.fromDate || filters.toDate) {
    const firstOccurrence =
      task.recurrence.type === 'once'
        ? task.dueDate
        : filters.fromDate
          ? getNextOccurrence(
              task,
              previousDateKey(filters.fromDate),
            )
          : task.dueDate
    if (!firstOccurrence) return false
    if (filters.fromDate && firstOccurrence < filters.fromDate) return false
    if (filters.toDate && firstOccurrence > filters.toDate) return false
  }
  return true
}

export function getTasksForView(
  tasks: Task[],
  view: TaskView,
  referenceDate: string,
  filters: TaskFilters = {},
): Task[] {
  const filtered = tasks.filter((task) => taskMatchesFilters(task, filters))
  const reference = parseDateKey(referenceDate)

  return filtered.filter((task) => {
    const completed = getCompletedOccurrenceKeys(task)
    const outstanding = getOutstandingOccurrence(task, referenceDate)
    const next = getNextOccurrence(task, referenceDate)

    switch (view) {
      case 'today':
        return (
          isOccurrenceScheduled(task, referenceDate) &&
          !completed.has(referenceDate)
        )
      case 'upcoming':
        return next !== undefined && parseDateKey(next) > reference
      case 'overdue':
        return outstanding !== undefined &&
          parseDateKey(outstanding) < reference
      case 'recurring':
        return task.recurrence.type !== 'once'
      case 'completed':
        return completed.size > 0
      case 'calendar':
      case 'all':
        return true
      default:
        return false
    }
  })
}

export function getDashboardTaskCounts(
  tasks: Task[],
  referenceDate: string,
) {
  const today = getTasksForView(tasks, 'today', referenceDate)
  const overdue = getTasksForView(tasks, 'overdue', referenceDate)
  const upcoming = getTasksForView(tasks, 'upcoming', referenceDate)
  const completed = tasks.reduce(
    (total, task) => total + task.completionHistory.length,
    0,
  )
  const relevant = today.length + overdue.length + upcoming.length
  const progress =
    relevant === 0
      ? 0
      : Math.round(
          (completed / (completed + relevant)) * 100,
        )

  return {
    today,
    overdue,
    upcoming,
    completed,
    progress,
  }
}
