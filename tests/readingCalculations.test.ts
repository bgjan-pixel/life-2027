import assert from 'node:assert/strict'
import test from 'node:test'
import {
  calculateReadingGoal,
  calculateReadingProgress,
  readingStatistics,
  updateReadingProgress,
  validatePageValue,
} from '../src/lib/readingCalculations.ts'
import type { Book, ReadingGoal } from '../src/types/reading'

function book(overrides: Partial<Book> = {}): Book {
  return {
    id: 'book',
    title: 'Testbuch',
    author: 'Autor',
    totalPages: 200,
    currentPage: 50,
    status: 'reading',
    notes: '',
    review: '',
    favoriteQuotes: '',
    insights: '',
    isArchived: false,
    isExample: false,
    progressHistory: [],
    createdAt: '',
    updatedAt: '',
    ...overrides,
  }
}

test('Lesefortschritt und verbleibende Seiten werden berechnet', () => {
  assert.deepEqual(calculateReadingProgress(book()), {
    percentage: 25,
    remainingPages: 150,
  })
})

test('Bücher ohne Gesamtseitenzahl bleiben verwaltbar', () => {
  assert.deepEqual(
    calculateReadingProgress(book({ totalPages: undefined })),
    { percentage: 0 },
  )
  assert.equal(validatePageValue(50, undefined), true)
})

test('ungültige Seitenangaben werden abgelehnt', () => {
  assert.equal(validatePageValue(-1, 200), false)
  assert.equal(validatePageValue(201, 200), false)
  assert.equal(validatePageValue(1.5, 200), false)
})

test('Korrektur überschreibt denselben Tageswert ohne Doppelung', () => {
  const updated = updateReadingProgress(book(), 80, '2027-01-10')
  const corrected = updateReadingProgress(updated, 75, '2027-01-10')
  assert.equal(corrected.currentPage, 75)
  assert.equal(corrected.progressHistory.length, 1)
  assert.equal(corrected.progressHistory[0].page, 75)
})

test('Jahresleseziel darf überschritten werden', () => {
  const goal: ReadingGoal = { year: 2027, books: 12 }
  const books = Array.from({ length: 15 }, (_, index) =>
    book({
      id: `book-${index}`,
      status: 'read',
      completionDate: `2027-01-${String(index + 1).padStart(2, '0')}`,
    }),
  )
  const result = calculateReadingGoal(books, goal)
  assert.equal(result.completedBooks, 15)
  assert.equal(result.bookPercentage, 100)
  assert.equal(result.remainingBooks, 0)
})

test('Abschlussdatum ordnet Bücher dem richtigen Lesejahr zu', () => {
  const books = [
    book({ id: 'a', status: 'read', completionDate: '2027-12-31' }),
    book({ id: 'b', status: 'read', completionDate: '2028-01-01' }),
  ]
  assert.equal(calculateReadingGoal(books, { year: 2027, books: 1 }).completedBooks, 1)
})

test('Monats- und Jahresstatistiken nutzen tatsächliche Daten', () => {
  const stats = readingStatistics(
    [
      book({
        id: 'a',
        status: 'read',
        completionDate: '2027-01-15',
        totalPages: 300,
        rating: 4,
      }),
      book({
        id: 'b',
        status: 'read',
        completionDate: '2027-02-10',
        totalPages: 200,
        rating: 5,
      }),
    ],
    new Date(2027, 0, 20),
  )
  assert.equal(stats.monthBooks, 1)
  assert.equal(stats.yearBooks, 2)
  assert.equal(stats.yearPages, 500)
  assert.equal(stats.averageRating, 4.5)
  assert.equal(stats.monthlyBooks[0].count, 1)
  assert.equal(stats.monthlyBooks[1].count, 1)
})

test('Statuswechsel beeinflusst die Abschlussstatistik', () => {
  const reading = book({ status: 'reading' })
  const read = { ...reading, status: 'read' as const, completionDate: '2027-01-10' }
  assert.equal(
    calculateReadingGoal([reading, read], { year: 2027, books: 1 })
      .completedBooks,
    1,
  )
})
