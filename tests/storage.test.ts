import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createLocalStorageAdapter,
  CURRENT_SCHEMA_VERSION,
} from '../src/lib/storage.ts'
import {
  CURRENT_STORAGE_KEY,
  LEGACY_STORAGE_KEYS,
} from '../src/lib/storage/persistence.ts'
import { migrateAppData } from '../src/lib/storage/migrations.ts'
import type { AppData } from '../src/lib/storage/schema.ts'

class MemoryStorage {
  readonly values = new Map<string, string>()
  failSetPrefixes: string[] = []
  failGetPrefixes: string[] = []

  get length(): number {
    return this.values.size
  }

  key(index: number): string | null {
    return [...this.values.keys()][index] ?? null
  }

  getItem(key: string): string | null {
    if (this.failGetPrefixes.some((prefix) => key.startsWith(prefix))) {
      throw new Error('Storage unavailable')
    }
    return this.values.get(key) ?? null
  }

  setItem(key: string, value: string): void {
    if (this.failSetPrefixes.some((prefix) => key.startsWith(prefix))) {
      throw new Error('Storage full')
    }
    this.values.set(key, value)
  }

  removeItem(key: string): void {
    this.values.delete(key)
  }
}

function syntheticData(): AppData {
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

function seedLegacy(storage: MemoryStorage, data: AppData): void {
  storage.setItem(
    LEGACY_STORAGE_KEYS.habits,
    JSON.stringify(data.habits),
  )
  storage.setItem(
    LEGACY_STORAGE_KEYS.tasks,
    JSON.stringify(data.tasks),
  )
  storage.setItem(
    LEGACY_STORAGE_KEYS.taskCategories,
    JSON.stringify(data.taskCategories),
  )
  storage.setItem(
    LEGACY_STORAGE_KEYS.sportCategories,
    JSON.stringify(data.sportCategories),
  )
  storage.setItem(
    LEGACY_STORAGE_KEYS.sportActivities,
    JSON.stringify(data.sportActivities),
  )
  storage.setItem(
    LEGACY_STORAGE_KEYS.school,
    JSON.stringify(data.school),
  )
  storage.setItem(
    LEGACY_STORAGE_KEYS.reading,
    JSON.stringify(data.reading),
  )
}

test('migriert bisherige LocalStorage-Daten mit Sicherung', () => {
  const storage = new MemoryStorage()
  const data = syntheticData()
  seedLegacy(storage, data)

  const adapter = createLocalStorageAdapter(storage)
  const status = adapter.initialize()

  assert.equal(status.state, 'ready')
  assert.equal(status.schemaVersion, CURRENT_SCHEMA_VERSION)
  assert.ok(storage.getItem(CURRENT_STORAGE_KEY))
  assert.ok(
    [...storage.values.keys()].some((key) =>
      key.startsWith('life-2027.migration-backup.v1.'),
    ),
  )

  const migrated = adapter.loadData()
  assert.deepEqual(migrated?.habits[0].frequencyHistory, data.habits[0].frequencyHistory)
  assert.deepEqual(migrated?.tasks[0].completionHistory, data.tasks[0].completionHistory)
  assert.equal(migrated?.school.grades[0].examId, 'exam-a')
  assert.equal(migrated?.school.exams[0].linkedGradeId, 'grade-a')
  assert.deepEqual(migrated?.reading.books[0].progressHistory, data.reading.books[0].progressHistory)
})

test('wiederholte Migration erzeugt keine doppelte Einträge', () => {
  const data = syntheticData()
  data.habits[0].entries.push('2027-01-01')
  data.tasks[0].completionHistory.push({
    occurrenceDate: '2027-01-11',
    completedAt: '2027-01-12T12:00:00.000Z',
  })
  data.reading.books[0].progressHistory.push({
    id: 'progress-b',
    page: 30,
    date: '2027-01-15',
    createdAt: '2027-01-16T10:00:00.000Z',
  })

  const once = migrateAppData(data, 1)
  const twice = migrateAppData(once, 1)

  assert.equal(once.habits[0].entries.length, 2)
  assert.equal(once.tasks[0].completionHistory.length, 1)
  assert.equal(once.reading.books[0].progressHistory.length, 1)
  assert.deepEqual(twice, once)
})

test('bewusst leere Daten werden nicht durch Beispiele ersetzt', () => {
  const storage = new MemoryStorage()
  storage.setItem(LEGACY_STORAGE_KEYS.habits, '[]')
  storage.setItem(LEGACY_STORAGE_KEYS.sportCategories, '[]')

  const adapter = createLocalStorageAdapter(storage)
  adapter.initialize()

  assert.deepEqual(adapter.loadHabits(), [])
  assert.deepEqual(adapter.loadSportCategories(), [])
})

test('beschädigtes JSON sperrt Speicher und bleibt unverändert', () => {
  const storage = new MemoryStorage()
  const raw = '{invalid'
  storage.setItem(CURRENT_STORAGE_KEY, raw)
  const adapter = createLocalStorageAdapter(storage)

  adapter.initialize()

  assert.equal(adapter.getStatus().state, 'invalid')
  assert.equal(adapter.loadData(), null)
  adapter.saveHabits([])
  assert.equal(storage.getItem(CURRENT_STORAGE_KEY), raw)
})

test('unbekannte Schema-Version wird nicht überschrieben', () => {
  const storage = new MemoryStorage()
  const raw = JSON.stringify({
    schemaVersion: 999,
    updatedAt: '2027-01-01T00:00:00.000Z',
    data: {},
  })
  storage.setItem(CURRENT_STORAGE_KEY, raw)
  const adapter = createLocalStorageAdapter(storage)

  adapter.initialize()

  assert.equal(adapter.getStatus().state, 'unknown-version')
  assert.equal(storage.getItem(CURRENT_STORAGE_KEY), raw)
})

test('Speicherfehler werden sichtbar und blockieren weitere Schreibvorgänge', () => {
  const storage = new MemoryStorage()
  storage.failSetPrefixes.push(CURRENT_STORAGE_KEY)
  const adapter = createLocalStorageAdapter(storage)

  adapter.saveHabits([])

  assert.equal(adapter.getStatus().state, 'blocked')
  assert.equal(adapter.loadData(), null)
})

test('Speicherstatus-Abonnements erhalten Fehlerstatusänderungen', () => {
  const storage = new MemoryStorage()
  storage.failSetPrefixes.push(CURRENT_STORAGE_KEY)
  const adapter = createLocalStorageAdapter(storage)
  const statuses = []

  const unsubscribe = adapter.subscribeStatus(() => {
    statuses.push(adapter.getStatus())
  })
  adapter.saveHabits([])

  assert.equal(statuses.length > 0, true)
  assert.equal(statuses.at(-1)?.state, 'blocked')
  assert.equal(statuses.at(-1)?.issue?.code, 'storage-unavailable')
  assert.equal(adapter.getStatus(), adapter.getStatus())

  unsubscribe()
})

test('Export und anschließender Import erhalten alle historischen Daten', () => {
  const sourceStorage = new MemoryStorage()
  const source = createLocalStorageAdapter(sourceStorage)
  source.saveData(syntheticData())
  const text = source.exportData()

  const targetStorage = new MemoryStorage()
  const target = createLocalStorageAdapter(targetStorage)
  const preview = target.previewImport(text)
  target.importData(text)

  assert.equal(preview.schemaVersion, CURRENT_SCHEMA_VERSION)
  assert.deepEqual(target.loadData(), source.loadData())
  assert.equal(
    target.loadData()?.tasks[0].completionHistory[0].occurrenceDate,
    '2027-01-11',
  )
})

test('ungültige Backup-Dateien werden abgelehnt', () => {
  const adapter = createLocalStorageAdapter(new MemoryStorage())

  assert.throws(() => adapter.previewImport('{invalid'))
  assert.throws(() =>
    adapter.previewImport(
      JSON.stringify({
        schemaVersion: 999,
        exportedAt: '2027-01-01T00:00:00.000Z',
        data: {},
      }),
    ),
  )
  assert.throws(() =>
    adapter.previewImport(
      JSON.stringify({
        schemaVersion: CURRENT_SCHEMA_VERSION,
        exportedAt: '2027-01-01T00:00:00.000Z',
        data: { habits: 'ungültig' },
      }),
    ),
  )
})

test('fehlgeschlagener Import lässt aktuelle Daten unverändert', () => {
  const storage = new MemoryStorage()
  const adapter = createLocalStorageAdapter(storage)
  adapter.saveData(syntheticData())
  const currentRaw = storage.getItem(CURRENT_STORAGE_KEY)
  const text = adapter.exportData()

  storage.failSetPrefixes.push(CURRENT_STORAGE_KEY)
  assert.throws(() => adapter.importData(text))
  assert.equal(storage.getItem(CURRENT_STORAGE_KEY), currentRaw)
})

test('fehlgeschlagene Sicherung verhindert Datenexport', () => {
  const storage = new MemoryStorage()
  const adapter = createLocalStorageAdapter(storage)
  adapter.saveData(syntheticData())
  storage.failSetPrefixes.push('life-2027.export-backup.v2.')

  assert.throws(() => adapter.exportData())
  assert.equal(adapter.getStatus().state, 'blocked')
})

test('fehlgeschlagene Migration lässt ursprüngliche Daten unverändert', () => {
  const storage = new MemoryStorage()
  const data = syntheticData()
  seedLegacy(storage, data)
  const original = storage.getItem(LEGACY_STORAGE_KEYS.habits)
  storage.failSetPrefixes.push(CURRENT_STORAGE_KEY)

  const adapter = createLocalStorageAdapter(storage)
  adapter.initialize()

  assert.equal(adapter.getStatus().state, 'blocked')
  assert.equal(storage.getItem(LEGACY_STORAGE_KEYS.habits), original)
})
