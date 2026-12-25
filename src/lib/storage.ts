import {
  CURRENT_SCHEMA_VERSION,
  DataValidationError,
  UnknownSchemaVersionError,
  parseAppData,
  type AppData,
} from './storage/schema.ts'
import {
  parseBackupText,
  serializeBackup,
} from './storage/backup.ts'
import {
  emptyAppData,
  estimatedStorageBytes,
  readCentralEnvelope,
  readLastBackupAt,
  readLegacySnapshot,
  restoreLegacySnapshot,
  StorageUnavailableError,
  writeBackup,
  writeCentralEnvelope,
  writeMigrationBackup,
  EXPORT_BACKUP_PREFIX,
  IMPORT_BACKUP_PREFIX,
} from './storage/persistence.ts'
import { migrateAppData,MigrationError } from './storage/migrations.ts'
import type {
  AppStorage,
  BackupPreview,
  StorageIssue,
  StorageLike,
  StorageState,
  StorageStatus,
} from './storage/types.ts'

export type {
  AppStorage,
  AppRepository,
  BackupCounts,
  BackupPreview,
  StorageIssue,
  StorageState,
  StorageStatus,
} from './storage/types'
export { CURRENT_SCHEMA_VERSION } from './storage/schema.ts'
export { LocalStorageRepository } from './storage/repository.ts'

class UnavailableStorage implements StorageLike {
  get length(): number {
    return 0
  }

  getItem(): string | null {
    throw new StorageUnavailableError()
  }

  setItem(): void {
    throw new StorageUnavailableError()
  }

  removeItem(): void {
    throw new StorageUnavailableError()
  }

  key(): string | null {
    return null
  }
}

function storageIssue(
  code: StorageIssue['code'],
  message: string,
): StorageIssue {
  return {
    code,
    message,
    timestamp: new Date().toISOString(),
  }
}

function issueFromError(
  error: unknown,
  codeOverride?: StorageIssue['code'],
): StorageIssue {
  if (codeOverride) {
    return storageIssue(
      codeOverride,
      error instanceof Error
        ? error.message
        : 'Die Speicheroperation ist fehlgeschlagen.',
    )
  }
  if (error instanceof UnknownSchemaVersionError) {
    return storageIssue(
      'unknown-schema-version',
      error.message,
    )
  }
  if (error instanceof DataValidationError) {
    return storageIssue('invalid-data', error.message)
  }
  if (error instanceof StorageUnavailableError) {
    return storageIssue('storage-unavailable', error.message)
  }
  if (error instanceof MigrationError) {
    return storageIssue('migration-failed', error.message)
  }
  if (error instanceof Error && error.message.includes('JSON')) {
    return storageIssue('invalid-json', error.message)
  }
  return storageIssue(
    'invalid-data',
    error instanceof Error
      ? error.message
      : 'Die lokalen Daten konnten nicht verarbeitet werden.',
  )
}

export class LocalStorageAdapter implements AppStorage {
  private initialized = false
  private currentData: AppData | null = null
  private status: StorageStatus = {
    state: 'missing',
    estimatedBytes: 0,
  }

  private readonly storage: StorageLike
  private readonly statusListeners = new Set<() => void>()

  constructor(storage: StorageLike) {
    this.storage = storage
  }

  subscribeStatus(listener: () => void): () => void {
    this.statusListeners.add(listener)
    return () => this.statusListeners.delete(listener)
  }

  initialize(): StorageStatus {
    if (this.initialized) return this.getStatus()
    this.initialized = true
    let legacySnapshot: Awaited<
      ReturnType<typeof readLegacySnapshot>
    > | null = null

    try {
      const central = readCentralEnvelope(this.storage)
      if (central) {
        const {schemaVersion,data}=central.envelope
        const originalBooks=JSON.parse(central.raw).data.reading.books
        const corrected=data.reading.books.some((book,i)=>book.completionDate!==originalBooks[i].completionDate)
        if(schemaVersion<CURRENT_SCHEMA_VERSION||corrected){
          const migrated=migrateAppData(data,schemaVersion)
          writeBackup(this.storage,'life-2027.migration-backup.v'+schemaVersion+'.',central.raw)
          writeCentralEnvelope(this.storage,migrated)
          this.currentData=migrated
        }else this.currentData=data
        this.setStatus(this.withMetrics('ready'))
        return this.status
      }

      legacySnapshot = readLegacySnapshot(this.storage)
      if (!legacySnapshot.present) {
        this.currentData = null
        this.setStatus(this.withMetrics('missing'))
        return this.status
      }

      writeMigrationBackup(this.storage, legacySnapshot)
      writeCentralEnvelope(this.storage, legacySnapshot.data)
      this.currentData = legacySnapshot.data
      this.setStatus(this.withMetrics('ready'))
      return this.status
    } catch (error) {
      if (legacySnapshot?.present) {
        try {
          restoreLegacySnapshot(this.storage, legacySnapshot)
        } catch {
          // Die ursprünglichen Daten bleiben durch die nicht destruktive
          // Wiederherstellungslogik geschützt.
        }
      }
      this.block(error)
      return this.status
    }
  }

  getStatus(): StorageStatus {
    if (!this.initialized) return this.initialize()
    return this.status
  }

  isBlocked(): boolean {
    const state = this.getStatus().state
    return (
      state === 'blocked' ||
      state === 'invalid' ||
      state === 'unknown-version'
    )
  }

  loadData(): AppData | null {
    this.initialize()
    return this.isBlocked() ? null : this.currentData
  }

  saveData(data: AppData): void {
    this.initialize()
    if (this.isBlocked()) {
      throw new StorageUnavailableError(
        this.status.issue?.message ??
          'Lokale Daten sind wegen eines Speicherfehlers gesperrt.',
      )
    }

    try {
      const parsed = parseAppData(data)
      writeCentralEnvelope(this.storage, parsed)
      this.currentData = parsed
      this.setStatus(this.withMetrics('ready'))
    } catch (error) {
      this.block(error)
      throw error
    }
  }

  loadHabits(): AppData['habits'] | null {
    return this.loadData()?.habits ?? null
  }

  saveHabits(habits: AppData['habits']): void {
    this.updateData((current) => ({ ...current, habits }))
  }

  loadTasks(): AppData['tasks'] | null {
    return this.loadData()?.tasks ?? null
  }

  saveTasks(tasks: AppData['tasks']): void {
    this.updateData((current) => ({ ...current, tasks }))
  }

  loadCategories(): AppData['taskCategories'] | null {
    return this.loadData()?.taskCategories ?? null
  }

  saveCategories(categories: AppData['taskCategories']): void {
    this.updateData((current) => ({
      ...current,
      taskCategories: categories,
    }))
  }

  loadSportCategories(): AppData['sportCategories'] | null {
    return this.loadData()?.sportCategories ?? null
  }

  saveSportCategories(categories: AppData['sportCategories']): void {
    this.updateData((current) => ({
      ...current,
      sportCategories: categories,
    }))
  }

  loadSportActivities(): AppData['sportActivities'] | null {
    return this.loadData()?.sportActivities ?? null
  }

  saveSportActivities(activities: AppData['sportActivities']): void {
    this.updateData((current) => ({
      ...current,
      sportActivities: activities,
    }))
  }

  loadSchool(): AppData['school'] | null {
    return this.loadData()?.school ?? null
  }

  saveSchool(data: AppData['school']): void {
    this.updateData((current) => ({ ...current, school: data }))
  }

  loadReading(): AppData['reading'] | null {
    return this.loadData()?.reading ?? null
  }

  saveReading(data: AppData['reading']): void {
    this.updateData((current) => ({ ...current, reading: data }))
  }

  exportData(): string {
    this.initialize()
    if (this.isBlocked()) {
      throw new StorageUnavailableError(
        this.status.issue?.message ??
          'Lokale Daten sind wegen eines Speicherfehlers gesperrt.',
      )
    }

    const data = this.loadData() ?? emptyAppData()
    const text = serializeBackup(data)
    try {
      writeBackup(this.storage, EXPORT_BACKUP_PREFIX, text)
      this.setStatus(this.withMetrics('ready'))
      return text
    } catch (error) {
      this.block(error, 'backup-failed')
      throw error
    }
  }

  previewImport(text: string): BackupPreview {
    return parseBackupText(text)
  }

  importData(text: string): void {
    const preview = this.previewImport(text)
    this.initialize()
    if (this.isBlocked()) {
      throw new StorageUnavailableError(
        this.status.issue?.message ??
          'Lokale Daten sind wegen eines Speicherfehlers gesperrt.',
      )
    }

    const currentRaw = this.readCurrentRaw()
    try {
      writeBackup(
        this.storage,
        IMPORT_BACKUP_PREFIX,
        serializeBackup(this.loadData() ?? emptyAppData()),
      )
      writeCentralEnvelope(this.storage, preview.data)
      this.currentData = preview.data
      this.setStatus(this.withMetrics('ready'))
    } catch (error) {
      this.restoreCurrentRaw(currentRaw)
      this.block(error, 'import-failed')
      throw error
    }
  }

  resetData(): void {
    this.initialize()
    if (this.isBlocked()) {
      throw new StorageUnavailableError(
        this.status.issue?.message ??
          'Lokale Daten sind wegen eines Speicherfehlers gesperrt.',
      )
    }

    const currentRaw = this.readCurrentRaw()
    try {
      writeBackup(
        this.storage,
        IMPORT_BACKUP_PREFIX,
        serializeBackup(this.loadData() ?? emptyAppData()),
      )
      writeCentralEnvelope(this.storage, emptyAppData())
      this.currentData = emptyAppData()
      this.setStatus(this.withMetrics('ready'))
    } catch (error) {
      this.restoreCurrentRaw(currentRaw)
      this.block(error, 'backup-failed')
      throw error
    }
  }

  getEstimatedStorageBytes(): number {
    try {
      return estimatedStorageBytes(this.storage)
    } catch (error) {
      this.block(error)
      return 0
    }
  }

  getLastBackupAt(): string | null {
    try {
      return readLastBackupAt(this.storage)
    } catch (error) {
      this.block(error)
      return null
    }
  }

  private updateData(
    updater: (current: AppData) => AppData,
  ): void {
    try {
      const current = this.loadData() ?? emptyAppData()
      this.saveData(updater(current))
    } catch (error) {
      this.block(error)
    }
  }

  private withMetrics(state: StorageState): StorageStatus {
    const estimatedBytes = this.getEstimatedStorageBytes()
    const lastBackupAt = this.getLastBackupAt()
    if (
      this.status.state === 'blocked' ||
      this.status.state === 'invalid' ||
      this.status.state === 'unknown-version'
    ) {
      return this.status
    }

    return {
      state,
      schemaVersion:
        state === 'missing' || state === 'legacy'
          ? undefined
          : CURRENT_SCHEMA_VERSION,
      estimatedBytes,
      lastBackupAt: lastBackupAt ?? undefined,
    }
  }

  private setStatus(status: StorageStatus): void {
    this.status = status
    this.statusListeners.forEach((listener) => listener())
  }

  private block(
    error: unknown,
    codeOverride?: StorageIssue['code'],
  ): void {
    const issue = issueFromError(error, codeOverride)
    const state =
      issue.code === 'unknown-schema-version'
        ? 'unknown-version'
        : issue.code === 'invalid-json' ||
            issue.code === 'invalid-data' ||
            issue.code === 'migration-failed'
          ? 'invalid'
          : 'blocked'
    this.setStatus({
      state,
      schemaVersion:
        state === 'unknown-version'
          ? undefined
          : CURRENT_SCHEMA_VERSION,
      estimatedBytes: 0,
      issue,
    })
  }

  private readCurrentRaw(): string | null {
    try {
      return this.storage.getItem('life-2027.data.v2')
    } catch {
      return null
    }
  }

  private restoreCurrentRaw(raw: string | null): void {
    try {
      if (raw === null) this.storage.removeItem('life-2027.data.v2')
      else this.storage.setItem('life-2027.data.v2', raw)
    } catch {
      // Die ursprüngliche Datei bleibt unverändert, wenn die Wiederherstellung
      // ebenfalls wegen eines Speicherfehlers nicht möglich ist.
    }
  }
}

export function createLocalStorageAdapter(
  storage: StorageLike,
): LocalStorageAdapter {
  return new LocalStorageAdapter(storage)
}

function browserStorage(): StorageLike {
  if (typeof window === 'undefined') return new UnavailableStorage()
  try {
    return window.localStorage
  } catch {
    return new UnavailableStorage()
  }
}

export const appStorage: AppStorage =
  createLocalStorageAdapter(browserStorage())

export function getStorageStatus(): StorageStatus {
  return appStorage.getStatus()
}

export function subscribeStorageStatus(listener: () => void): () => void {
  return appStorage.subscribeStatus(listener)
}
