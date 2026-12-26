import {
  CURRENT_SCHEMA_VERSION,
  LEGACY_SCHEMA_VERSION,
  parseAppData,
  type AppData,
} from './schema.ts'

export interface Migration {
  fromVersion: number
  toVersion: number
  migrate(data: AppData): AppData
}

export class MigrationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'MigrationError'
  }
}

function dedupeById<T extends { id: string }>(items: T[]): T[] {
  const map = new Map<string, T>()
  items.forEach((item) => map.set(item.id, item))
  return [...map.values()]
}

function dedupeByKey<T>(
  items: T[],
  getKey: (item: T) => string,
): T[] {
  const map = new Map<string, T>()
  items.forEach((item) => map.set(getKey(item), item))
  return [...map.values()]
}

export function normalizeAppData(data: AppData): AppData {
  const habits = dedupeById(data.habits).map((habit) => ({
    ...habit,
    entries: [...new Set(habit.entries)],
    frequencyHistory: dedupeByKey(
      habit.frequencyHistory,
      (item) => item.fromDate,
    ),
  }))

  const tasks = dedupeById(data.tasks).map((task) => ({
    ...task,
    completionHistory: dedupeByKey(
      task.completionHistory,
      (item) => item.occurrenceDate,
    ),
  }))

  const books = dedupeById(data.reading.books).map((book) => ({
    ...book,
    progressHistory: dedupeByKey(
      book.progressHistory,
      (item) => item.date,
    ),
  }))

  return {
    ...data,
    habits,
    tasks,
    taskCategories: dedupeById(data.taskCategories),
    sportCategories: dedupeById(data.sportCategories),
    sportActivities: dedupeById(data.sportActivities),
    school: {
      ...data.school,
      subjects: dedupeById(data.school.subjects),
      grades: dedupeById(data.school.grades),
      exams: dedupeById(data.school.exams),
      learningSessions: dedupeById(data.school.learningSessions),
      timetable: dedupeById(data.school.timetable),
    },
    reading: {
      ...data.reading,
      books,
      goals: dedupeByKey(
        data.reading.goals,
        (item) => String(item.year),
      ),
    },
  }
}

const migrationRegistry: Migration[] = [
  {
    fromVersion: LEGACY_SCHEMA_VERSION,
    toVersion: 2,
    migrate: normalizeAppData,
  },
  {
    fromVersion:2,
    toVersion:3,
    migrate:data=>({...data,school:{...data.school,timer:data.school.timer?{mode:'stopwatch',...data.school.timer}:null}}),
  },
  // No owner is assigned to legacy trackers. A space is created on first use.
  {fromVersion:3,toVersion:4,migrate:data=>data},
  {fromVersion:4,toVersion:5,migrate:data=>data},
  {fromVersion:5,toVersion:6,migrate:data=>data},
  {fromVersion:6,toVersion:7,migrate:data=>data},
  {fromVersion:7,toVersion:8,migrate:data=>data},
  // Keep old sources unassigned. Only explicit account writes create scoped sources.
  {fromVersion:8,toVersion:9,migrate:data=>data},
  {fromVersion:9,toVersion:CURRENT_SCHEMA_VERSION,migrate:data=>data},
]

export function migrateAppData(
  input: unknown,
  fromVersion: number,
  targetVersion = CURRENT_SCHEMA_VERSION,
): AppData {
  let version = fromVersion
  let data = parseAppData(input)

  while (version < targetVersion) {
    const migration = migrationRegistry.find(
      (item) => item.fromVersion === version,
    )
    if (!migration || migration.toVersion > targetVersion) {
      throw new MigrationError(
        `Keine Migration von Schema-Version ${version} zu ${targetVersion} vorhanden.`,
      )
    }
    data = parseAppData(migration.migrate(data))
    version = migration.toVersion
  }

  if (version !== targetVersion) {
    throw new MigrationError(
      `Schema-Version ${targetVersion} konnte nicht erreicht werden.`,
    )
  }

  return parseAppData(data)
}

export function getMigrationPath(
  fromVersion: number,
  targetVersion = CURRENT_SCHEMA_VERSION,
): Migration[] {
  const path: Migration[] = []
  let version = fromVersion

  while (version < targetVersion) {
    const migration = migrationRegistry.find(
      (item) => item.fromVersion === version,
    )
    if (!migration || migration.toVersion > targetVersion) return []
    path.push(migration)
    version = migration.toVersion
  }

  return version === targetVersion ? path : []
}
