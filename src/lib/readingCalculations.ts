import type {
  Book,
  ReadingGoal,
  ReadingStatus,
} from '../types/reading'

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

export function validatePageValue(
  page: number,
  totalPages?: number,
): boolean {
  return (
    Number.isFinite(page) &&
    Number.isInteger(page) &&
    page >= 0 &&
    (!totalPages || page <= totalPages)
  )
}

export function calculateReadingProgress(book: Book): {
  percentage: number
  remainingPages?: number
} {
  if (!book.totalPages) {
    return { percentage: 0 }
  }
  const percentage = Math.min(
    100,
    Math.round((book.currentPage / book.totalPages) * 100),
  )
  return {
    percentage,
    remainingPages: Math.max(0, book.totalPages - book.currentPage),
  }
}

export function updateReadingProgress(
  book: Book,
  nextPage: number,
  date = toDateKey(new Date()),
): Book {
  if (!validatePageValue(nextPage, book.totalPages)) return book
  const history = [...book.progressHistory]
  const existing = history.findIndex((entry) => entry.date === date)
  const entry = {
    id: existing >= 0 ? history[existing].id : crypto.randomUUID(),
    page: nextPage,
    date,
    createdAt: new Date().toISOString(),
  }
  if (existing >= 0) history[existing] = entry
  else history.push(entry)

  return {
    ...book,
    currentPage: nextPage,
    progressHistory: history.sort((a, b) => a.date.localeCompare(b.date)),
    updatedAt: new Date().toISOString(),
  }
}

export function completedBooksForYear(books: Book[], year: number): Book[] {
  return books.filter(
    (book) =>
      book.status === 'read' &&
      book.completionDate &&
      parseDateKey(book.completionDate).getFullYear() === year,
  )
}

export function calculateReadingGoal(
  books: Book[],
  goal: ReadingGoal,
): {
  completedBooks: number
  completedPages: number
  bookPercentage: number
  pagePercentage?: number
  remainingBooks: number
  remainingPages?: number
} {
  const completed = completedBooksForYear(books, goal.year)
  const completedPages = completed.reduce(
    (sum, book) => sum + (book.totalPages ?? 0),
    0,
  )
  return {
    completedBooks: completed.length,
    completedPages,
    bookPercentage: Math.min(100, Math.round((completed.length / goal.books) * 100)),
    pagePercentage:
      goal.pages === undefined
        ? undefined
        : Math.min(100, Math.round((completedPages / goal.pages) * 100)),
    remainingBooks: Math.max(0, goal.books - completed.length),
    remainingPages:
      goal.pages === undefined
        ? undefined
        : Math.max(0, goal.pages - completedPages),
  }
}

export function readingStatistics(
  books: Book[],
  referenceDate: Date,
): {
  weekBooks: number
  monthBooks: number
  yearBooks: number
  weekPages: number
  monthPages: number
  yearPages: number
  averageRating: number | null
  averageDurationDays: number | null
  genreCounts: { genre: string; count: number }[]
  monthlyBooks: { month: number; label: string; count: number }[]
  monthlyPages: { month: number; label: string; pages: number }[]
} {
  const completed = books.filter(
    (book) => book.status === 'read' && book.completionDate,
  )
  const startOfWeek = new Date(referenceDate)
  const day = startOfWeek.getDay()
  startOfWeek.setDate(startOfWeek.getDate() - ((day + 6) % 7))
  const weekKey = toDateKey(startOfWeek)
  const monthKey = `${referenceDate.getFullYear()}-${String(
    referenceDate.getMonth() + 1,
  ).padStart(2, '0')}`
  const year = referenceDate.getFullYear()
  const inRange = (book: Book, start: string, end: string) =>
    Boolean(
      book.completionDate &&
        book.completionDate >= start &&
        book.completionDate <= end,
    )
  const weekEnd = new Date(startOfWeek)
  weekEnd.setDate(weekEnd.getDate() + 6)
  const weekBooks = completed.filter((book) =>
    inRange(book, weekKey, toDateKey(weekEnd)),
  )
  const monthBooks = completed.filter(
    (book) =>
      book.completionDate?.slice(0, 7) === monthKey,
  )
  const yearBooks = completed.filter(
    (book) =>
      book.completionDate &&
      parseDateKey(book.completionDate).getFullYear() === year,
  )
  const pages = (items: Book[]) =>
    items.reduce((sum, book) => sum + (book.totalPages ?? 0), 0)
  const ratings = completed
    .map((book) => book.rating)
    .filter((rating): rating is number => rating !== undefined)
  const durations = completed
    .filter((book) => book.startDate && book.completionDate)
    .map(
      (book) =>
        (parseDateKey(book.completionDate!).getTime() -
          parseDateKey(book.startDate!).getTime()) /
        86400000,
    )
  const genreMap = new Map<string, number>()
  completed.forEach((book) => {
    if (!book.genre) return
    genreMap.set(book.genre, (genreMap.get(book.genre) ?? 0) + 1)
  })
  const labels = [
    'Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun',
    'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez',
  ]
  return {
    weekBooks: weekBooks.length,
    monthBooks: monthBooks.length,
    yearBooks: yearBooks.length,
    weekPages: pages(weekBooks),
    monthPages: pages(monthBooks),
    yearPages: pages(yearBooks),
    averageRating:
      ratings.length === 0
        ? null
        : Math.round(
            (ratings.reduce((sum, rating) => sum + rating, 0) /
              ratings.length) *
              100,
          ) / 100,
    averageDurationDays:
      durations.length === 0
        ? null
        : Math.round(
            (durations.reduce((sum, value) => sum + value, 0) /
              durations.length) *
              10,
          ) / 10,
    genreCounts: [...genreMap.entries()].map(([genre, count]) => ({
      genre,
      count,
    })),
    monthlyBooks: labels.map((label, index) => ({
      month: index + 1,
      label,
      count: yearBooks.filter(
        (book) =>
          parseDateKey(book.completionDate!).getMonth() === index,
      ).length,
    })),
    monthlyPages: labels.map((label, index) => ({
      month: index + 1,
      label,
      pages: pages(
        yearBooks.filter(
          (book) =>
            parseDateKey(book.completionDate!).getMonth() === index,
        ),
      ),
    })),
  }
}

export function statusLabel(status: ReadingStatus): string {
  const labels: Record<ReadingStatus, string> = {
    wishlist: 'Wunschliste',
    want: 'Möchte ich lesen',
    reading: 'Aktuell am Lesen',
    read: 'Gelesen',
    paused: 'Pausiert',
    abandoned: 'Abgebrochen',
  }
  return labels[status]
}
