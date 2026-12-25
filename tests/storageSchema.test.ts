import { parseBackupText, serializeBackup } from '../src/lib/storage/backup.ts'
import {
  readingStatisticsForRange,
  getPeriodRange,
} from '../src/lib/statistics.ts'
import { bookGenres } from '../src/lib/readingCalculations.ts'
import { schoolOverview } from '../src/lib/schoolOverview.ts'
import { rank } from '../src/lib/books.ts'
import { categories, genres, subjects } from '../src/data/templates.ts'
import assert from 'node:assert/strict'
import test from 'node:test'
import { parseAppData, type AppData } from '../src/lib/storage/schema.ts'

function validData(): AppData {
  return {
    habits: [
      {
        id: 'example-wasser',
        name: 'Wasser',
        icon: 'Droplets',
        color: '#AA96C1',
        startDate: '2027-01-01',
        isMain: true,
        isArchived: false,
        isExample: true,
        entries: [],
        frequencyHistory: [
          {
            fromDate: '2027-01-01',
            frequency: {
              type: 'weekdays',
              weekdays: [1, 3, 5],
            },
          },
        ],
        createdAt: '2027-01-01T00:00:00.000Z',
        updatedAt: '2027-01-01T00:00:00.000Z',
      },
    ],
    tasks: [],
    taskCategories: [],
    sportCategories: [],
    sportActivities: [],
    school: {
      subjects: [
        {
          id: 'subject-a',
          name: 'Mathematik',
          shortName: 'MA',
          color: '#AA96C1',
          icon: 'Book',
          gradingSystem: 'grades',
          schoolYear: '2026/27',
          term: '1',
          weightingMode: 'equal',
          isArchived: false,
          createdAt: '2027-01-01T00:00:00.000Z',
          updatedAt: '2027-01-01T00:00:00.000Z',
        },
      ],
      grades: [
        {
          id: 'grade-a',
          subjectId: 'subject-a',
          value: 2,
          date: '2027-01-01',
          performanceType: 'Schulaufgabe',
          weight: 1,
          schoolYear: '2026/27',
          term: '1',
          createdAt: '2027-01-01T00:00:00.000Z',
        },
      ],
      exams: [],
      learningSessions: [],
      timetable: [
        {
          id: 'timetable-a',
          subjectId: 'subject-a',
          weekday: 1,
          startTime: '08:00',
          endTime: '08:45',
          week: 'both',
          createdAt: '2027-01-01T00:00:00.000Z',
        },
      ],
      holidays: [],
      timer: null,
    },
    reading: {
      books: [
        {
          id: 'book-a',
          title: 'Testbuch',
          author: 'Testautor',
          totalPages: 100,
          currentPage: 25,
          rating: 4.5,
          status: 'reading',
          notes: '',
          review: '',
          favoriteQuotes: '',
          insights: '',
          isArchived: false,
          isExample: false,
          progressHistory: [
            {
              id: 'progress-a',
              page: 25,
              date: '2027-01-01',
              createdAt: '2027-01-01T00:00:00.000Z',
            },
          ],
          createdAt: '2027-01-01T00:00:00.000Z',
          updatedAt: '2027-01-01T00:00:00.000Z',
        },
      ],
      goals: [],
    },
  }
}

test('Habit-Häufigkeiten erlauben keine doppelte Wochentagsliste', () => {
  const data = validData()
  data.habits[0].frequencyHistory[0].frequency.weekdays = [1, 1]

  assert.throws(() => parseAppData(data))
})

test('Buchseiten und Bewertungen werden gegen das lokale Schema geprüft', () => {
  const data = validData()
  data.reading.books[0].rating = 4.25
  assert.throws(() => parseAppData(data))

  data.reading.books[0].rating = 4.5
  data.reading.books[0].currentPage = 101
  assert.throws(() => parseAppData(data))

  data.reading.books[0].currentPage = 25
  data.reading.books[0].progressHistory[0].page = 101
  assert.throws(() => parseAppData(data))
})

test('Notensystem und Stundenplanzeiten werden validiert', () => {
  const data = validData()
  data.school.grades[0].value = 0
  assert.throws(() => parseAppData(data))

  data.school.grades[0].value = 2
  data.school.timetable[0].endTime = '07:00'
  assert.throws(() => parseAppData(data))
})

test('Vorlagen vollständig, eindeutig und mit Symbolen', () => {
  assert.deepEqual(
    [categories.length, genres.length, subjects.length],
    [15, 30, 32],
  )
  for (const items of [subjects, categories]) {
    assert.equal(new Set(items.map((i) => i.name)).size, items.length)
    assert.ok(items.every((i) => i.icon && i.color))
  }
})

test('Kataloge und Mehrfachgenres überstehen JSON-Export und Import', () => {
  const data = validData()
  data.taskCategories.push({
    id: 'cat',
    name: 'Test',
    color: '#78668E',
    icon: 'Book',
    archived: true,
    template: 'Test',
  })
  const book = data.reading.books[0]
  book.genre = 'Science, Fiction'
  assert.deepEqual(bookGenres(book), ['Science, Fiction'])
  book.genres = ['Science, Fiction', 'Fantasy']
  book.metadata = { isbn: '123' }
  data.reading.customGenres = ['Science, Fiction']
  data.reading.hiddenGenres = ['Krimi']
  data.reading.preferences = { genres: ['Fantasy'] }
  assert.deepEqual(parseBackupText(serializeBackup(data)).data, data)
  assert.deepEqual(bookGenres(book), ['Science, Fiction', 'Fantasy'])
})

test('Lesezeitraum schließt beide Jahre ein und ignoriert fremde Bewertungen und Genres', () => {
  const data = validData().reading
  const template = data.books[0]
  data.books = ['2026-12-31', '2027-01-01', '2027-03-01'].map(
    (completionDate, i) => ({
      ...template,
      id: String(i),
      completionDate,
      status: 'read',
      rating: i + 1,
      genres: i === 2 ? ['A'] : ['B', 'B', 'C'],
    }),
  )
  const result = readingStatisticsForRange(
    data,
    { start: '2026-12-31', end: '2027-01-01' },
    new Date(2027, 0, 1),
  )
  assert.equal(result.completedBooks, 2)
  assert.equal(result.pages, 200)
  assert.equal(result.averageRating, 1.5)
  assert.deepEqual(result.genreCounts, [
    { genre: 'B', count: 2 },
    { genre: 'C', count: 2 },
  ])
  assert.deepEqual(getPeriodRange('week', new Date(2027, 0, 1)), {
    start: '2026-12-28',
    end: '2027-01-03',
  })
})

test('Punkte und Noten getrennt, Ferien ohne Unterricht', () => {
  const data = validData().school
  data.subjects.push({ ...data.subjects[0], id: 'b', gradingSystem: 'points' })
  data.grades.push({ ...data.grades[0], subjectId: 'b', value: 13 })
  const date = new Date(2027, 0, 4, 8, 15)
  const result = schoolOverview(data, [], date, 'A')
  assert.equal(result.summary, '2 Note · 13 Pkt.')
  assert.equal(result.next?.id, 'timetable-a')
  data.holidays.push({
    id: 'h',
    name: 'Ferien',
    startDate: '2027-01-04',
    endDate: '2027-01-04',
    isManual: true,
  })
  assert.equal(schoolOverview(data, [], date, 'A').plan.length, 0)
})

test('Empfehlungen filtern bekannte und verborgene Werke und gewichten Vorlieben', () => {
  const data = validData().reading
  data.preferences = { hidden: ['hidden'], genres: ['Fantasy'] }
  const items = ['other', 'match', 'hidden', 'Testbuch'].map((title) => ({
    title,
    author: 'Testautor',
    subjects: title === 'match' ? ['Fantasy'] : [],
    metadata: { work: title },
  }))
  assert.deepEqual(
    rank(items, data).map((i) => i.item.title),
    ['match', 'other'],
  )
})
