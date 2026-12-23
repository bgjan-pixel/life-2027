export type HabitFrequencyType = 'daily' | 'weekdays' | 'weekly' | 'monthly'

export interface HabitFrequency {
  type: HabitFrequencyType
  count?: number
  weekdays?: number[]
}

export interface HabitFrequencyHistory {
  fromDate: string
  frequency: HabitFrequency
}

export interface Habit {
  id: string
  name: string
  icon: string
  color: string
  startDate: string
  isMain: boolean
  isArchived: boolean
  isExample: boolean
  entries: string[]
  frequencyHistory: HabitFrequencyHistory[]
  createdAt: string
  updatedAt: string
}

export type HabitPeriod = 'week' | 'month' | 'year'

export interface HabitProgress {
  habit: Habit
  completed: number
  expected: number
  percentage: number
}
