export type TaskPriority = 'low' | 'medium' | 'high'

export type RecurrenceType =
  | 'once'
  | 'daily'
  | 'weekly'
  | 'biweekly'
  | 'triweekly'
  | 'monthly'
  | 'yearly'
  | 'custom'

export type CustomRecurrenceUnit = 'days' | 'weeks' | 'months'

export interface TaskRecurrence {
  type: RecurrenceType
  interval?: number
  unit?: CustomRecurrenceUnit
}

export interface TaskCompletion {
  occurrenceDate: string
  completedAt: string
}

export interface TaskCategory {
  icon?: string
  archived?: boolean
  template?: string
  id: string
  name: string
  color: string
}

export interface Task {
  id: string
  title: string
  description: string
  dueDate: string
  dueTime?: string
  priority: TaskPriority
  categoryId?: string
  recurrence: TaskRecurrence
  source?: 'school'
  subjectId?: string
  completionHistory: TaskCompletion[]
  createdAt: string
  updatedAt: string
}

export type TaskView =
  | 'today'
  | 'upcoming'
  | 'overdue'
  | 'all'
  | 'recurring'
  | 'completed'
  | 'calendar'

export interface TaskFilters {
  categoryId?: string
  priority?: TaskPriority
  fromDate?: string
  toDate?: string
}
