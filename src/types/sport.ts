export interface SportCategory {
  id: string
  name: string
  color: string
  icon: string
  isStandard: boolean
  archived?:boolean
}

export interface SportActivity {
  id: string
  categoryId: string
  date: string
  durationMinutes?: number
  notes: string
  createdAt: string
  updatedAt: string
}

export type SportPeriod = 'week' | 'month' | 'year'

export interface SportStats {
  totalActivities: number
  totalHours: number
  byCategory: {
    category: SportCategory
    count: number
    durationMinutes: number
  }[]
  monthly: {
    month: number
    label: string
    count: number
  }[]
}
