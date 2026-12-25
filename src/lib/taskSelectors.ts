import type { Task, TaskFilters, TaskView } from '../types/task'
import {
  getCompletedOccurrenceKeys,
  getNextOccurrence,
  getOutstandingOccurrence,
  isOccurrenceScheduled,
  parseDateKey,
  toDateKey,
} from './taskRecurrence.ts'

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

interface TaskRow {
  task: Task
  occurrenceDate: string
  completedAt?: string
}
export function taskRows(
  tasks: Task[],
  view: TaskView,
  today: string,
  filters: TaskFilters = {},
  search = '',
): TaskRow[] {
  const rows: TaskRow[] = []
  const within = (day: string) =>
    (!filters.fromDate || day >= filters.fromDate) &&
    (!filters.toDate || day <= filters.toDate)
  for (const task of tasks) {
    if (filters.categoryId && filters.categoryId !== task.categoryId) continue
    if (filters.priority && filters.priority !== task.priority) continue
    if (
      ![task.title, task.description]
        .join(' ')
        .toLowerCase()
        .includes(search.trim().toLowerCase())
    )
      continue
    if (view === 'completed') {
      for (const entry of task.completionHistory) {
        if (within(toDateKey(new Date(entry.completedAt))))
          rows.push({ task, ...entry })
      }
      continue
    }
    if (view === 'recurring' && task.recurrence.type === 'once') continue
    let date: string | undefined
    if (view === 'today') {
      if (isOccurrenceScheduled(task, today) && !taskIsCompletedOn(task, today))
        date = today
    } else if (view === 'upcoming') {
      date = getNextOccurrence(
        task,
        filters.fromDate && filters.fromDate > today
          ? previousDateKey(filters.fromDate)
          : today,
      )
    } else {
      date = filters.fromDate
        ? getNextOccurrence(task, previousDateKey(filters.fromDate))
        : (getOutstandingOccurrence(task, today) ??
          getNextOccurrence(task, today))
      if (view === 'overdue' && date && date >= today) continue
    }
    if (date && within(date)) rows.push({ task, occurrenceDate: date })
  }
  return rows.sort((a, b) =>
    a.completedAt && b.completedAt
      ? Date.parse(b.completedAt) - Date.parse(a.completedAt)
      : a.occurrenceDate.localeCompare(b.occurrenceDate),
  )
}

export function getTasksForView(
  tasks: Task[],
  view: TaskView,
  today: string,
  filters: TaskFilters = {},
) {
  if (view === 'calendar') return tasks
  return [
    ...new Set(taskRows(tasks, view, today, filters).map((row) => row.task)),
  ]
}

export function getDashboardTaskCounts(tasks: Task[], referenceDate: string) {
  const today = getTasksForView(tasks, 'today', referenceDate)
  const overdue = getTasksForView(tasks, 'overdue', referenceDate)
  const upcoming = getTasksForView(tasks, 'upcoming', referenceDate)
  const completed = tasks.reduce(
    (total, task) => total + task.completionHistory.length,
    0,
  )
  const relevant = today.length + overdue.length + upcoming.length
  const progress =
    relevant === 0 ? 0 : Math.round((completed / (completed + relevant)) * 100)

  return {
    today,
    overdue,
    upcoming,
    completed,
    progress,
  }
}
