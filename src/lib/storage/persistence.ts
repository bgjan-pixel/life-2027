import { z } from 'zod'
import {
  CURRENT_SCHEMA_VERSION,
  habitSchema,
  parseAppData,
  parseStorageEnvelope,
  readingDataSchema,
  schoolDataSchema,
  sportActivitySchema,
  sportCategorySchema,
  taskCategorySchema,
  taskSchema,
  type AppData,
  type StorageEnvelope,
} from './schema.ts'
import { migrateAppData } from './migrations.ts'
import type {
  LocalStorageSnapshot,
  StorageLike,
  StoredEnvelope,
} from './types.ts'

export const CURRENT_STORAGE_KEY = 'life-2027.data.v2'
export const LAST_BACKUP_AT_KEY = 'life-2027.last-backup.v1'
export const MIGRATION_BACKUP_PREFIX =
  'life-2027.migration-backup.v1.'
export const IMPORT_BACKUP_PREFIX = 'life-2027.import-backup.v2.'
export const EXPORT_BACKUP_PREFIX = 'life-2027.export-backup.v2.'

export const LEGACY_STORAGE_KEYS = {
  habits: 'life-2027.habits.v1',
  tasks: 'life-2027.tasks.v1',
  taskCategories: 'life-2027.task-categories.v1',
  sportCategories: 'life-2027.sport-categories.v1',
  sportActivities: 'life-2027.sport-activities.v1',
  school: 'life-2027.school.v1',
  reading: 'life-2027.reading.v1',
} as const

export class StorageUnavailableError extends Error {
  constructor(message = 'Lokaler Speicher ist nicht verfügbar.') {
    super(message)
    this.name = 'StorageUnavailableError'
  }
}

function writeFailure(error:unknown,fallback:string){
 const quota=error instanceof Error && error.name==='QuotaExceededError'
 return new StorageUnavailableError(quota
 ? 'Der lokale Speicher ist voll. Sichere offene Eingaben separat und lade in den Einstellungen den letzten gespeicherten Stand herunter.'
 :fallback)
}

export function emptyAppData(): AppData {
  return {
    habits: [],
    tasks: [],
    taskCategories: [],
    sportCategories: [],
    sportActivities: [],
    school: {
      subjects: [],
      grades: [],
      exams: [],
      learningSessions: [],
      timetable: [],
      holidays: [],
      timer: null,
    },
    reading: {
      books: [],
      goals: [],
    },
  }
}

function parseJson(raw: string, label: string): unknown {
  try {
    return JSON.parse(raw) as unknown
  } catch {
    throw new Error(`${label} enthält ungültiges JSON.`)
  }
}

export function readCentralEnvelope(
  storage: StorageLike,
): StoredEnvelope | null {
  let raw: string | null
  try {
    raw = storage.getItem(CURRENT_STORAGE_KEY)
  } catch {
    throw new StorageUnavailableError()
  }
  if (raw === null) return null

  let parsed: unknown
  try {
    parsed = JSON.parse(raw) as unknown
  } catch {
    throw new Error('Die zentrale Speicherdatei enthält ungültiges JSON.')
  }

  return {
    raw,
    envelope: parseStorageEnvelope(parsed),
  }
}

export function writeCentralEnvelope(
  storage: StorageLike,
  data: AppData,
): void {
  const envelope: StorageEnvelope = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    data: parseAppData(data),
  }
  try {
    storage.setItem(CURRENT_STORAGE_KEY, JSON.stringify(envelope))
  } catch (error) {
    throw writeFailure(error,'Die Daten konnten nicht lokal gespeichert werden.')
  }
}

export function readLegacySnapshot(
  storage: StorageLike,
): LocalStorageSnapshot {
  const raw: Record<string, string> = {}
  let present = false

  for (const key of Object.values(LEGACY_STORAGE_KEYS)) {
    let value: string | null
    try {
      value = storage.getItem(key)
    } catch {
      throw new StorageUnavailableError()
    }
    if (value !== null) {
      present = true
      raw[key] = value
    }
  }

  if (!present) {
    return { raw, data: emptyAppData(), present: false }
  }

  const data: AppData = {
    habits: parseLegacyArray(
      raw[LEGACY_STORAGE_KEYS.habits],
      'Habit-Daten',
      habitSchema.array(),
    ),
    tasks: parseLegacyArray(
      raw[LEGACY_STORAGE_KEYS.tasks],
      'Aufgaben',
      taskSchema.array(),
    ),
    taskCategories: parseLegacyArray(
      raw[LEGACY_STORAGE_KEYS.taskCategories],
      'Aufgabenkategorien',
      taskCategorySchema.array(),
    ),
    sportCategories: parseLegacyArray(
      raw[LEGACY_STORAGE_KEYS.sportCategories],
      'Sportarten',
      sportCategorySchema.array(),
    ),
    sportActivities: parseLegacyArray(
      raw[LEGACY_STORAGE_KEYS.sportActivities],
      'Sporteinheiten',
      sportActivitySchema.array(),
    ),
    school: parseLegacyObject(
      raw[LEGACY_STORAGE_KEYS.school],
      'Schul-Daten',
      schoolDataSchema,
      emptyAppData().school,
    ),
    reading: parseLegacyObject(
      raw[LEGACY_STORAGE_KEYS.reading],
      'Lese-Daten',
      readingDataSchema,
      emptyAppData().reading,
    ),
  }

  return {
    raw,
    data: migrateAppData(data, 1, CURRENT_SCHEMA_VERSION),
    present: true,
  }
}

function parseLegacyArray<T>(
  raw: string | undefined,
  label: string,
  schema: z.ZodType<T[]>,
): T[] {
  if (raw === undefined) return []
  const parsed = parseJson(raw, label)
  if (!Array.isArray(parsed)) {
    throw new Error(`${label} haben ein ungültiges Format.`)
  }
  return schema.parse(parsed)
}

function parseLegacyObject<T>(
  raw: string | undefined,
  label: string,
  schema: z.ZodType<T>,
  fallback: T,
): T {
  if (raw === undefined) return fallback
  const parsed = parseJson(raw, label)
  return schema.parse(parsed)
}

export function writeMigrationBackup(
  storage: StorageLike,
  snapshot: LocalStorageSnapshot,
): string {
  const timestamp = new Date().toISOString()
  const key = `${MIGRATION_BACKUP_PREFIX}${timestamp}`
  const backup = {
    schemaVersion: 1,
    createdAt: timestamp,
    raw: snapshot.raw,
  }
  try {
    storage.setItem(key, JSON.stringify(backup))
    storage.setItem(LAST_BACKUP_AT_KEY, timestamp)
  } catch (error) {
    throw writeFailure(error,'Die Sicherung vor der Migration konnte nicht erstellt werden.')
  }
  return key
}

export function restoreLegacySnapshot(
  storage: StorageLike,
  snapshot: LocalStorageSnapshot,
): void {
  try {
    for (const key of Object.values(LEGACY_STORAGE_KEYS)) {
      const raw = snapshot.raw[key]
      if (raw === undefined) storage.removeItem(key)
      else storage.setItem(key, raw)
    }
    storage.removeItem(CURRENT_STORAGE_KEY)
  } catch {
    throw new StorageUnavailableError(
      'Die ursprünglichen lokalen Daten konnten nicht wiederhergestellt werden.',
    )
  }
}

export function writeBackup(
  storage: StorageLike,
  prefix: string,
  text: string,
): string {
  const timestamp = new Date().toISOString()
  const key = `${prefix}${timestamp}`
  try {
    storage.setItem(key, text)
    storage.setItem(LAST_BACKUP_AT_KEY, timestamp)
  } catch (error) {
    throw writeFailure(error,'Die Sicherung konnte nicht lokal erstellt werden.')
  }
  return key
}

export function readLastBackupAt(storage: StorageLike): string | null {
  try {
    const value = storage.getItem(LAST_BACKUP_AT_KEY)
    if (value === null) return null
    if (Number.isNaN(Date.parse(value))) {
      throw new Error('Der Sicherungszeitpunkt ist ungültig.')
    }
    return value
  } catch {
    throw new StorageUnavailableError()
  }
}

export function estimatedStorageBytes(storage: StorageLike): number {
  let bytes = 0
  try {
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index)
      if (!key?.startsWith('life-2027.')) continue
      const value = storage.getItem(key)
      if (value === null) continue
      bytes += new TextEncoder().encode(key).length
      bytes += new TextEncoder().encode(value).length
    }
  } catch {
    throw new StorageUnavailableError()
  }
  return bytes
}
