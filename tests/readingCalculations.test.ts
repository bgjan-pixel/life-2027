import {
  matchesReadingFilters,
  finishBook,
} from '../src/lib/readingCalculations.ts'
import { recommendationRows, discoveryQuery } from '../src/lib/books.ts'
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
  assert.deepEqual(calculateReadingProgress(book({ totalPages: undefined })), {
    percentage: 0,
  })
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
  assert.equal(
    calculateReadingGoal(books, { year: 2027, books: 1 }).completedBooks,
    1,
  )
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
  const read = {
    ...reading,
    status: 'read' as const,
    completionDate: '2027-01-10',
  }
  assert.equal(
    calculateReadingGoal([reading, read], { year: 2027, books: 1 })
      .completedBooks,
    1,
  )
})

test('Sternegruppen sind exklusiv, auch zusammen mit Genre, Jahr und Status', () => {
  for (const rating of [undefined, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5]) {
    const b = book({
      rating,
      genres: ['Fantasy', 'Krimi'],
      status: 'read',
      completionDate: '2026-12-25',
    })
    const groups = ['1', '2', '3', '4', '5', 'none'].filter((g) =>
      matchesReadingFilters(b, g, 'Krimi', 'read', '2026'),
    )
    assert.deepEqual(groups, [rating ? String(Math.floor(rating)) : 'none'])
    assert.ok(matchesReadingFilters(b, '', '', '', ''))
    assert.ok(!matchesReadingFilters(b, '', 'Fantasy', 'reading', '2026'))
    assert.ok(!matchesReadingFilters(b, '', 'Fantasy', 'read', '2027'))
    assert.ok(!matchesReadingFilters(b, '', 'Roman', 'read', '2026'))
  }
})

test('Lokale Jahresgrenze, Korrektur, Wiederlesen, Löschung und unbekannter Abschluss', () => {
  const count = (books: Book[], year = 2027) =>
    calculateReadingGoal(books, { year, books: 10 }).completedBooks
  const read = finishBook(book(), new Date(2027, 0, 1, 0, 5))
  assert.equal(read.completionDate, '2027-01-01')
  assert.equal(count([read, read]), 1)
  const corrected = { ...read, completionDate: '2026-12-25' }
  assert.equal(count([corrected]), 0)
  assert.equal(count([corrected], 2026), 1)
  const open = book({ ...corrected, status: 'reading' })
  assert.equal(count([open], 2026), 0)
  assert.equal(count([finishBook(open, new Date(2027, 0, 1))]), 1)
  assert.equal(count([finishBook(book({ status: 'read' }))]), 0)
  assert.equal(count([]), 0)
})

test('Empfehlungen trennen Werke, Ausgaben, Sprachen und allgemeine Treffer', () => {
  const data = {
    books: [
      book({ status: 'read', language: 'de', metadata: { work: 'known' } }),
    ],
    goals: [],
    preferences: {
      language: ['de'],
      genres: ['Romantasy'],
      authors: ['Stephanie Garber'],
      hidden: ['hidden'],
    },
  }
  const hit = (
    work: string,
    author: string,
    subjects: string[] = [],
    language = 'ger',
  ) => ({
    title: 'Romantasy ' + work,
    author,
    subjects,
    language,
    metadata: { work },
  })
  const items = [
    hit('known', 'X'),
    hit('hidden', 'Y'),
    hit('w', 'Stephanie Garber'),
    hit('w', 'Andere Ausgabe'),
    hit('x', 'Z', ['Fantasy romance']),
    hit('z', 'Neu'),
    hit('other', 'Other', [], 'eng'),
  ]
  const rows = recommendationRows(items, data)
  assert.deepEqual(
    rows.map(([label, entries]) => [
      label,
      entries.map((e) => e.item.metadata.work),
    ]),
    [
      ['Für dich empfohlen', ['w', 'x']],
      ['Entdecke etwas Neues', ['z']],
    ],
  )
  assert.match(discoveryQuery('Stephanie Garber', data), /author:/)
  assert.match(discoveryQuery('Romantasy', data), /subject:/)
})
