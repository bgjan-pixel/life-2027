import type { Habit } from '../types/habit'
import type { Task, TaskCategory } from '../types/task'
import type { SportActivity, SportCategory } from '../types/sport'
import type { SchoolData } from '../types/school'
import type { ReadingData } from '../types/reading'

export interface AppStorage {
  loadHabits(): Habit[]
  saveHabits(habits: Habit[]): void
  loadTasks(): Task[]
  saveTasks(tasks: Task[]): void
  loadCategories(): TaskCategory[]
  saveCategories(categories: TaskCategory[]): void
  loadSportCategories(): SportCategory[]
  saveSportCategories(categories: SportCategory[]): void
  loadSportActivities(): SportActivity[]
  saveSportActivities(activities: SportActivity[]): void
  loadSchool(): SchoolData | null
  saveSchool(data: SchoolData): void
  loadReading(): ReadingData | null
  saveReading(data: ReadingData): void
  isBlocked(): boolean
}

export interface StorageIssue {
  id: string
  operation: 'read' | 'write'
  label: string
  message: string
  timestamp: string
}

const HABIT_STORAGE_KEY = 'life-2027.habits.v1'
const TASK_STORAGE_KEY = 'life-2027.tasks.v1'
const CATEGORY_STORAGE_KEY = 'life-2027.task-categories.v1'
const SPORT_CATEGORY_STORAGE_KEY = 'life-2027.sport-categories.v1'
const SPORT_ACTIVITY_STORAGE_KEY = 'life-2027.sport-activities.v1'
const SCHOOL_STORAGE_KEY = 'life-2027.school.v1'
const READING_STORAGE_KEY = 'life-2027.reading.v1'

let storageBlocked = false
let storageIssues: StorageIssue[] = []
const storageIssueListeners = new Set<() => void>()

function emitStorageIssues() {
  storageIssueListeners.forEach((listener) => listener())
}

function reportStorageIssue(
  operation: StorageIssue['operation'],
  label: string,
): void {
  storageBlocked = true
  const id = `${operation}:${label}`
  const message =
    operation === 'read'
      ? `Gespeicherte ${label} konnten nicht gelesen werden. Vorhandene Daten wurden nicht überschrieben.`
      : `Änderungen an ${label} konnten nicht lokal gespeichert werden.`
  const issue: StorageIssue = {
    id,
    operation,
    label,
    message,
    timestamp: new Date().toISOString(),
  }

  storageIssues = [
    ...storageIssues.filter((item) => item.id !== id),
    issue,
  ]
  emitStorageIssues()
}

export function subscribeStorageIssues(listener: () => void): () => void {
  storageIssueListeners.add(listener)
  return () => storageIssueListeners.delete(listener)
}

export function getStorageIssues(): StorageIssue[] {
  return storageIssues
}

export function dismissStorageIssues(): void {
  storageIssues = []
  emitStorageIssues()
}

export function isStorageBlocked(): boolean {
  return storageBlocked
}

function loadArray<T>(key: string, label: string): T[] {
  let raw: string | null
  try {
    raw = window.localStorage.getItem(key)
  } catch {
    reportStorageIssue('read', label)
    return []
  }
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw) as T[]
    if (!Array.isArray(parsed)) {
      reportStorageIssue('read', label)
      return []
    }
    return parsed
  } catch {
    reportStorageIssue('read', label)
    return []
  }
}

function saveArray<T>(key: string, value: T[], label: string): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    reportStorageIssue('write', label)
  }
}

function loadObject<T>(key: string, label: string): T | null {
  let raw: string | null
  try {
    raw = window.localStorage.getItem(key)
  } catch {
    reportStorageIssue('read', label)
    return null
  }
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as unknown
    if (
      parsed === null ||
      typeof parsed !== 'object' ||
      Array.isArray(parsed)
    ) {
      reportStorageIssue('read', label)
      return null
    }
    return parsed as T
  } catch {
    reportStorageIssue('read', label)
    return null
  }
}

function saveObject<T>(key: string, value: T, label: string): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    reportStorageIssue('write', label)
  }
}

export class LocalStorageAdapter implements AppStorage {
  loadHabits(): Habit[] {
    return loadArray<Habit>(HABIT_STORAGE_KEY, 'Habit-Daten')
  }

  saveHabits(habits: Habit[]): void {
    saveArray(HABIT_STORAGE_KEY, habits, 'Habit-Daten')
  }

  loadTasks(): Task[] {
    return loadArray<Task>(TASK_STORAGE_KEY, 'Aufgaben')
  }

  saveTasks(tasks: Task[]): void {
    saveArray(TASK_STORAGE_KEY, tasks, 'Aufgaben')
  }

  loadCategories(): TaskCategory[] {
    return loadArray<TaskCategory>(
      CATEGORY_STORAGE_KEY,
      'Kategorien',
    )
  }

  saveCategories(categories: TaskCategory[]): void {
    saveArray(CATEGORY_STORAGE_KEY, categories, 'Kategorien')
  }

  loadSportCategories(): SportCategory[] {
    return loadArray<SportCategory>(
      SPORT_CATEGORY_STORAGE_KEY,
      'Sportarten',
    )
  }

  saveSportCategories(categories: SportCategory[]): void {
    saveArray(SPORT_CATEGORY_STORAGE_KEY, categories, 'Sportarten')
  }

  loadSportActivities(): SportActivity[] {
    return loadArray<SportActivity>(
      SPORT_ACTIVITY_STORAGE_KEY,
      'Sporteinheiten',
    )
  }

  saveSportActivities(activities: SportActivity[]): void {
    saveArray(SPORT_ACTIVITY_STORAGE_KEY, activities, 'Sporteinheiten')
  }

  loadSchool(): SchoolData | null {
    return loadObject<SchoolData>(SCHOOL_STORAGE_KEY, 'Schul-Daten')
  }

  saveSchool(data: SchoolData): void {
    saveObject(SCHOOL_STORAGE_KEY, data, 'Schul-Daten')
  }

  loadReading(): ReadingData | null {
    return loadObject<ReadingData>(READING_STORAGE_KEY, 'Lese-Daten')
  }

  saveReading(data: ReadingData): void {
    saveObject(READING_STORAGE_KEY, data, 'Lese-Daten')
  }

  isBlocked(): boolean {
    return isStorageBlocked()
  }
}

export const appStorage: AppStorage = new LocalStorageAdapter()
