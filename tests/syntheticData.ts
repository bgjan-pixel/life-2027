import type { AppData } from '../src/lib/storage/schema.ts'
import { defaults, initialPrefs } from '../src/lib/personal.ts'

export function syntheticData(): AppData {
  return {
    habits: [
      {
        id: 'habit-a',
        name: 'Test-Habit',
        icon: 'Sparkles',
        color: '#AA96C1',
        startDate: '2027-01-01',
        isMain: true,
        isArchived: false,
        isExample: false,
        entries: ['2027-01-01', '2027-01-02'],
        frequencyHistory: [
          {
            fromDate: '2027-01-01',
            frequency: { type: 'daily' },
          },
          {
            fromDate: '2027-01-10',
            frequency: { type: 'weekly', count: 3 },
          },
        ],
        createdAt: '2027-01-01T00:00:00.000Z',
        updatedAt: '2027-01-10T00:00:00.000Z',
      },
    ],
    tasks: [
      {
        id: 'task-a',
        title: 'Test-Aufgabe',
        description: '',
        dueDate: '2027-01-11',
        priority: 'medium',
        categoryId: 'category-a',
        recurrence: { type: 'weekly' },
        source: 'school',
        subjectId: 'subject-a',
        completionHistory: [
          {
            occurrenceDate: '2027-01-11',
            completedAt: '2027-01-11T12:00:00.000Z',
          },
        ],
        createdAt: '2027-01-01T00:00:00.000Z',
        updatedAt: '2027-01-11T12:00:00.000Z',
      },
    ],
    taskCategories: [
      { id: 'category-a', name: 'Test-Kategorie', color: '#AA96C1' },
    ],
    sportCategories: [
      {
        id: 'sport-category-a',
        name: 'Test-Sport',
        color: '#D4C5E2',
        icon: 'Sparkles',
        isStandard: false,
      },
    ],
    sportActivities: [
      {
        id: 'sport-a',
        categoryId: 'sport-category-a',
        date: '2027-01-12',
        durationMinutes: 45,
        notes: 'Test-Einheit',
        createdAt: '2027-01-12T10:00:00.000Z',
        updatedAt: '2027-01-12T10:00:00.000Z',
      },
    ],
    school: {
      subjects: [
        {
          id: 'subject-a',
          name: 'Testfach',
          shortName: 'TF',
          color: '#AA96C1',
          icon: 'Sparkles',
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
          date: '2027-01-13',
          performanceType: 'Testleistung',
          weight: 1,
          schoolYear: '2026/27',
          term: '1',
          examId: 'exam-a',
          createdAt: '2027-01-13T10:00:00.000Z',
        },
      ],
      exams: [
        {
          id: 'exam-a',
          subjectId: 'subject-a',
          type: 'Testprüfung',
          date: '2027-01-13',
          topic: 'Testthema',
          studyMaterial: 'Testmaterial',
          notes: '',
          linkedGradeId: 'grade-a',
          createdAt: '2027-01-13T10:00:00.000Z',
        },
      ],
      learningSessions: [
        {
          id: 'learning-a',
          subjectId: 'subject-a',
          date: '2027-01-14',
          durationMinutes: 30,
          createdAt: '2027-01-14T10:00:00.000Z',
        },
      ],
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
      holidays: [
        {
          id: 'holiday-a',
          name: 'Testferien',
          startDate: '2027-02-01',
          endDate: '2027-02-05',
          isManual: true,
        },
      ],
      timer: {
        subjectId: 'subject-a',
        running: false,
        accumulatedSeconds: 0,
      },
    },
    reading: {
      books: [
        {
          id: 'book-a',
          title: 'Testbuch',
          author: 'Testautor',
          totalPages: 100,
          currentPage: 25,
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
              date: '2027-01-15',
              createdAt: '2027-01-15T10:00:00.000Z',
            },
          ],
          createdAt: '2027-01-01T00:00:00.000Z',
          updatedAt: '2027-01-15T10:00:00.000Z',
        },
      ],
      goals: [{ year: 2027, books: 12, pages: 1200 }],
    },
  }
}

export function accountData(owner: string): AppData {
  const data = syntheticData(),
    space = defaults()
  const id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
  const stamp = '2027-01-02T11:00:00.000Z'
  space.alerts = { ...initialPrefs, sound: true, browser: true }
  space.collapsed = true
  space.theme = 'Rosé'
  space.layout = [{ id: 'tasks', size: 'Mittel', pinned: true }]
  space.notes = [
    {
      id,
      title: 'Test',
      text: '',
      color: '#abcdef',
      icon: 'Tag',
      category: '',
      pinned: true,
      favorite: true,
      archived: false,
      items: [],
      createdAt: stamp,
      updatedAt: stamp,
      revision: 1,
    },
  ]
  space.events = [
    {
      id,
      title: 'Test',
      date: '2027-01-02',
      end: '2027-01-03',
      repeat: 'weekly',
      category: 'Test',
      training: true,
      priority: 'medium',
      revision: 1,
      updatedAt: stamp,
    },
  ]
  space.weeks = {
    '2026-12-28': {
      goal: 'Alt',
      goals: [{ id, text: 'Test', done: true }],
      notes: '',
      good: '',
      improve: '',
      next: '',
    },
  }
  space.rules = [
    { kind: 'task', id: 'task-a', clock: '08:00', offsets: [5], since: 0 },
  ]
  space.sessions = [
    {
      id,
      seconds: 60,
      rest: 5,
      taskId: 'task-a',
      subjectId: 'subject-a',
      finishedAt: stamp,
      note: '',
      topic: '',
    },
  ]
  space.removed = [
    {
      deletedAt: stamp,
      row: { kind: 'habit', value: { ...data.habits[0], id: 'deleted' } },
    },
  ]
  data.spaces = { [owner]: space }
  return data
}
