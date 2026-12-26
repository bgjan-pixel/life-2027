import { defaults, ownerSchema, type Space } from './personal.ts'
import {
  CURRENT_SCHEMA_VERSION,
  DataValidationError,
  UnknownSchemaVersionError,
  parseAppData,
  type AppData,
} from './storage/schema.ts'
import { parseBackupText, serializeBackup } from './storage/backup.ts'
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
import { migrateAppData, MigrationError } from './storage/migrations.ts'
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
    return storageIssue('unknown-schema-version', error.message)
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
    let legacySnapshot: Awaited<ReturnType<typeof readLegacySnapshot>> | null =
      null

    try {
      const central = readCentralEnvelope(this.storage)
      if (central) {
        const { schemaVersion, data } = central.envelope
        const originalBooks = central.raw.includes('"completionDate"') ? JSON.parse(central.raw).data.reading.books : data.reading.books
        const corrected = data.reading.books.some(
          (book, i) => book.completionDate !== originalBooks[i].completionDate,
        )
        if (schemaVersion < CURRENT_SCHEMA_VERSION || corrected) {
          const migrated = migrateAppData(data, schemaVersion)
          writeBackup(
            this.storage,
            'life-2027.migration-backup.v' + schemaVersion + '.',
            central.raw,
          )
          writeCentralEnvelope(this.storage, migrated)
          this.currentData = migrated
        } else this.currentData = data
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
      state === 'blocked' || state === 'invalid' || state === 'unknown-version'
    )
  }

  loadData(owner = 'guest'): AppData | null {
    this.initialize()
    if (this.isBlocked() || !this.currentData) return null
    return this.scoped(this.currentData,owner)
  }

  private scoped(data: AppData, owner:string):AppData {
    const {spaces,...legacy}=data
    const profile=spaces?.[ownerSchema.parse(owner)]
    const local=owner==='guest'?legacy:profile?.sources??emptyAppData()
    if(!profile)return local
    const space={...profile}
    delete space.sources
    return {...local,spaces:{[owner]:space}}
  }

  private mergeOwner(data: AppData, owner: string, reset = false): AppData {
    ownerSchema.parse(owner)
    if (Object.keys(data.spaces ?? {}).some((key) => key !== owner))
      throw Error('Diese Sicherung gehört zu einem anderen Profil.')
    const stored=readCentralEnvelope(this.storage)?.envelope.data??emptyAppData()
    const spaces = { ...stored.spaces }
    if(data.spaces?.[owner]?.sources)throw Error('Interne Profilstruktur ist kein Importformat.')
    if (reset) delete spaces[owner]
    else if (data.spaces?.[owner]) {
      if (
        (spaces[owner]?.revision ?? 0) !==
        (this.currentData?.spaces?.[owner]?.revision ?? 0)
      )
        throw Error('Anderer Tab hat Änderungen gespeichert. Bitte neu laden.')
      spaces[owner] = data.spaces[owner]
    }
    const result = owner==='guest'?{...data}:{...stored}
    if(owner!=='guest'&&!reset){
      const sources={...data}
      delete sources.spaces
      spaces[owner]={...(spaces[owner]??defaults()),sources}
    }
    if (Object.keys(spaces).length) result.spaces = spaces
    else delete result.spaces
    return result
  }

  refreshNotices(owner: string) {
    this.initialize()
    if (this.isBlocked()) return
    const latest = readCentralEnvelope(this.storage)?.envelope.data
    const comparable = (data?: AppData | null) => {
      if (!data) return ''
      const { spaces, ...shared } = data
      return JSON.stringify([
        shared,
        { ...spaces?.[owner], revision: 0, notices: undefined },
      ])
    }
    if (!latest || comparable(latest) !== comparable(this.currentData)) return
    const space = latest.spaces?.[owner]
    if (
      !space ||
      space.revision <= (this.currentData?.spaces?.[owner]?.revision ?? 0)
    )
      return
    this.currentData = latest
    return this.scoped(latest,owner).spaces?.[owner]
  }

  commitProfile(owner: string, data: AppData) {
    this.initialize()
    const latest = readCentralEnvelope(this.storage)?.envelope.data
    const scoped = (value?: AppData | null) => {
      if (!value) return null
      const { spaces, ...shared } = value
      return JSON.stringify([shared, spaces?.[owner]])
    }
    if (scoped(latest) !== scoped(this.currentData))
      throw Error('Neuerer Datenstand in anderem Tab')
    this.saveData(data, owner)
  }
  saveSpace(owner: string, next: Space) {
    this.initialize()
    if (this.isBlocked()) throw new StorageUnavailableError('Speicher gesperrt')
    const latest = readCentralEnvelope(this.storage)?.envelope.data
    if (!latest && this.currentData)
      throw Error('Lokaler Speicher wurde entfernt.')
    if ((latest?.spaces?.[owner]?.revision ?? 0) + 1 !== next.revision)
      throw Error('Veraltete Version')
    this.saveData(
      { ...this.scoped(latest??emptyAppData(),owner), spaces: { [owner]: next } },
      owner,
    )
  }

  saveData(data: AppData, owner = 'guest'): void {
    this.initialize()
    if (this.isBlocked()) {
      throw new StorageUnavailableError(
        this.status.issue?.message ??
          'Lokale Daten sind wegen eines Speicherfehlers gesperrt.',
      )
    }

    try {
      const parsed = parseAppData(this.mergeOwner(data, owner))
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

  exportSavedCopy(owner = 'guest'): string {
    ownerSchema.parse(owner)
    const saved = readCentralEnvelope(this.storage)?.envelope
    if (!saved || saved.schemaVersion !== CURRENT_SCHEMA_VERSION)
      throw new StorageUnavailableError('Kein aktueller, geprüfter Speicherstand vorhanden.')
    return serializeBackup(this.scoped(saved.data,owner))
  }

  exportData(owner = 'guest'): string {
    this.initialize()
    if (this.isBlocked()) {
      throw new StorageUnavailableError(
        this.status.issue?.message ??
          'Lokale Daten sind wegen eines Speicherfehlers gesperrt.',
      )
    }

    const text = serializeBackup(this.loadData(owner) ?? emptyAppData())
    try {
      writeBackup(this.storage, EXPORT_BACKUP_PREFIX, text)
      this.setStatus(this.withMetrics('ready'))
      return text
    } catch (error) {
      this.block(error, 'backup-failed')
      throw error
    }
  }

  previewImport(text: string, owner = 'guest'): BackupPreview {
    const preview = parseBackupText(text)
    if (preview.data.spaces?.[owner]?.sources || Object.keys(preview.data.spaces ?? {}).some((key) => key !== owner))
      throw Error('Diese Sicherung gehört zu einem anderen Profil.')
    return preview
  }

  importData(text: string, owner = 'guest'): void {
    const preview = this.previewImport(text, owner)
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
        serializeBackup(this.loadData(owner) ?? emptyAppData()),
      )
      const merged = this.mergeOwner(preview.data, owner)
      writeCentralEnvelope(this.storage, merged)
      this.currentData = merged
      this.setStatus(this.withMetrics('ready'))
    } catch (error) {
      this.restoreCurrentRaw(currentRaw)
      this.block(error, 'import-failed')
      throw error
    }
  }

  resetData(owner = 'guest'): void {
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
        serializeBackup(this.loadData(owner) ?? emptyAppData()),
      )
      const reset = this.mergeOwner(emptyAppData(), owner, true)
      writeCentralEnvelope(this.storage, reset)
      this.currentData = reset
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

  private updateData(updater: (current: AppData) => AppData): void {
    try {
      const current = this.loadData() ?? emptyAppData()
      const next = { ...updater(current) }
      delete next.spaces
      this.saveData(next)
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

  private block(error: unknown, codeOverride?: StorageIssue['code']): void {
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
        state === 'unknown-version' ? undefined : CURRENT_SCHEMA_VERSION,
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
