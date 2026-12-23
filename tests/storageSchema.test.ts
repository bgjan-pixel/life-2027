import assert from 'node:assert/strict'
import test from 'node:test'
import {
  parseAppData,
  type AppData,
} from '../src/lib/storage/schema.ts'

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
