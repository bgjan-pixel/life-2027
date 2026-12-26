import type { AppData, StorageEnvelope } from './schema.ts'

export type StorageState =
  'missing' | 'ready' | 'legacy' | 'invalid' | 'unknown-version' | 'blocked'

export interface StorageIssue {
  code:
    | 'storage-unavailable'
    | 'invalid-json'
    | 'invalid-data'
    | 'unknown-schema-version'
    | 'migration-failed'
    | 'backup-failed'
    | 'import-failed'
  message: string
  timestamp: string
}

export interface StorageStatus {
  state: StorageState
  schemaVersion?: number
  estimatedBytes: number
  lastBackupAt?: string
  issue?: StorageIssue
}

export interface BackupCounts {
  habits: number
  tasks: number
  taskCategories: number
  sportCategories: number
  sportActivities: number
  schoolSubjects: number
  schoolGrades: number
  schoolExams: number
  learningSessions: number
  timetableEntries: number
  holidays: number
  books: number
  readingGoals: number
}

export interface BackupPreview {
  schemaVersion: number
  exportedAt?: string
  data: AppData
  counts: BackupCounts
}

export interface AppStorage {
  initialize(): StorageStatus
  getStatus(): StorageStatus
  subscribeStatus(listener: () => void): () => void
  isBlocked(): boolean
  loadData(owner?: string): AppData | null
  refreshNotices(owner:string):import("../personal.ts").Space|undefined
  commitProfile(owner:string,data:AppData):void
  saveSpace(owner: string, next: import('../personal.ts').Space): void
  saveData(data: AppData, owner?: string): void
  loadHabits(): AppData['habits'] | null
  saveHabits(habits: AppData['habits']): void
  loadTasks(): AppData['tasks'] | null
  saveTasks(tasks: AppData['tasks']): void
  loadCategories(): AppData['taskCategories'] | null
  saveCategories(categories: AppData['taskCategories']): void
  loadSportCategories(): AppData['sportCategories'] | null
  saveSportCategories(categories: AppData['sportCategories']): void
  loadSportActivities(): AppData['sportActivities'] | null
  saveSportActivities(activities: AppData['sportActivities']): void
  loadSchool(): AppData['school'] | null
  saveSchool(data: AppData['school']): void
  loadReading(): AppData['reading'] | null
  saveReading(data: AppData['reading']): void
  exportSavedCopy(owner?: string): string
  exportData(owner?: string): string
  previewImport(text: string, owner?: string): BackupPreview
  importData(text: string, owner?: string): void
  resetData(owner?: string): void
  getEstimatedStorageBytes(): number
  getLastBackupAt(): string | null
}

export interface AppRepository {
  load(): Promise<AppData | null>
  save(data: AppData): Promise<void>
  status(): Promise<StorageStatus>
  export(): Promise<string>
  preview(text: string): Promise<BackupPreview>
  import(text: string): Promise<void>
  reset(): Promise<void>
}

export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
  key(index: number): string | null
  readonly length: number
}

export interface LocalStorageSnapshot {
  raw: Record<string, string>
  data: AppData
  present: boolean
}

export interface StoredEnvelope {
  raw: string
  envelope: StorageEnvelope
}
