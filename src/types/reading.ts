export type ReadingStatus =
  'wishlist' | 'want' | 'reading' | 'read' | 'paused' | 'abandoned'

export interface ReadingProgressEntry {
  id: string
  page: number
  date: string
  createdAt: string
}

export interface Book {
  id: string
  title: string
  author: string
  totalPages?: number
  currentPage: number
  genre?: string
  genres?: string[]
  metadata?: Record<string, string>
  coverUrl?: string
  language?: string
  startDate?: string
  completionDate?: string
  rating?: number
  status: ReadingStatus
  notes: string
  review: string
  favoriteQuotes: string
  insights: string
  isArchived: boolean
  isExample: boolean
  progressHistory: ReadingProgressEntry[]
  createdAt: string
  updatedAt: string
}

export interface ReadingGoal {
  year: number
  books: number
  pages?: number
}

export interface ReadingData {
 goalYear?:number
  customGenres?: string[]
  hiddenGenres?: string[]
  preferences?: Record<string, string[]>
  books: Book[]
  goals: ReadingGoal[]
}
