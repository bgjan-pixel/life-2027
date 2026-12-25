import type { Book, ReadingGoal, ReadingStatus } from '../types/reading'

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

export function validatePageValue(page: number, totalPages?: number): boolean {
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
  const unique = new Map<string, Book>()
  for (const book of books)
    if (
      book.status === 'read' &&
      book.completionDate &&
      parseDateKey(book.completionDate).getFullYear() === year
    )
      unique.set(book.id, book)
  return [...unique.values()]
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
    bookPercentage: Math.min(
      100,
      goal.books > 0 ? Math.round((completed.length / goal.books) * 100) : 0,
    ),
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
    (book) => book.completionDate?.slice(0, 7) === monthKey,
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
    for (const genre of bookGenres(book))
      genreMap.set(genre, (genreMap.get(genre) ?? 0) + 1)
  })
  const labels = [
    'Jan',
    'Feb',
    'Mär',
    'Apr',
    'Mai',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Okt',
    'Nov',
    'Dez',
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
        (book) => parseDateKey(book.completionDate!).getMonth() === index,
      ).length,
    })),
    monthlyPages: labels.map((label, index) => ({
      month: index + 1,
      label,
      pages: pages(
        yearBooks.filter(
          (book) => parseDateKey(book.completionDate!).getMonth() === index,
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

export function bookGenres(book?: Pick<Book, 'genre' | 'genres'>) {
  return [
    ...new Set([...(book?.genres ?? []), ...(book?.genre ? [book.genre] : [])]),
  ]
}

export function matchesReadingFilters(
  book: Book,
  rating: string,
  genre: string,
  status: string,
  year: string,
) {
  return (
    (!rating ||
      (rating === 'none'
        ? book.rating === undefined
        : book.rating !== undefined &&
          Math.floor(book.rating) === Number(rating))) &&
    (!genre || bookGenres(book).includes(genre)) &&
    (!status || book.status === status) &&
    (!year ||
      (book.status === 'read' && book.completionDate?.slice(0, 4) === year))
  )
}

export function finishBook(book: Book, now = new Date()): Book {
  if (book.status === 'read') return book
  return {
    ...book,
    status: 'read',
    completionDate: toDateKey(now),
    currentPage: book.totalPages ?? book.currentPage,
    updatedAt: now.toISOString(),
  }
}

// Abschlussdaten bezeichnen Kalendertage. Bei einem Zeitstempel gilt das
// mitgelieferte Kalenderdatum unabhängig von der Zeitzone des Lesegeräts.
export function normalizeCompletionDate(input:unknown){
 if(input===null||input==='')return undefined
 if(typeof input!=='string')return input
 const value=input.trim()
 const german=/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(value)
 if(german)return [german[3],german[2].padStart(2,'0'),german[1].padStart(2,'0')].join('-')
 if(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value)&&Number.isFinite(Date.parse(value)))return value.slice(0,10)
 return value
}
