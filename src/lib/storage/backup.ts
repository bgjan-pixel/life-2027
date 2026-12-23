import { z } from 'zod'
import {
  CURRENT_SCHEMA_VERSION,
  parseBackupEnvelope,
  type AppData,
} from './schema.ts'
import { migrateAppData } from './migrations.ts'
import type { BackupCounts, BackupPreview } from './types.ts'

export class BackupValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'BackupValidationError'
  }
}

function counts(data: AppData): BackupCounts {
  return {
    habits: data.habits.length,
    tasks: data.tasks.length,
    taskCategories: data.taskCategories.length,
    sportCategories: data.sportCategories.length,
    sportActivities: data.sportActivities.length,
    schoolSubjects: data.school.subjects.length,
    schoolGrades: data.school.grades.length,
    schoolExams: data.school.exams.length,
    learningSessions: data.school.learningSessions.length,
    timetableEntries: data.school.timetable.length,
    holidays: data.school.holidays.length,
    books: data.reading.books.length,
    readingGoals: data.reading.goals.length,
  }
}

export function serializeBackup(
  data: AppData,
  exportedAt = new Date().toISOString(),
): string {
  return JSON.stringify(
    {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      exportedAt,
      data,
    },
    null,
    2,
  )
}

export function parseBackupText(text: string): BackupPreview {
  let parsed: unknown
  try {
    parsed = JSON.parse(text) as unknown
  } catch {
    throw new BackupValidationError(
      'Die Datei enthält ungültiges JSON.',
    )
  }

  try {
    const backup = parseBackupEnvelope(parsed)
    const data = migrateAppData(
      backup.data,
      backup.schemaVersion,
      CURRENT_SCHEMA_VERSION,
    )
    return {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      exportedAt: backup.exportedAt,
      data,
      counts: counts(data),
    }
  } catch (error) {
    if (error instanceof BackupValidationError) throw error
    if (error instanceof z.ZodError) {
      throw new BackupValidationError(
        'Die Backup-Datei entspricht nicht dem erwarteten Datenformat.',
      )
    }
    if (error instanceof Error) {
      throw new BackupValidationError(error.message)
    }
    throw new BackupValidationError(
      'Die Backup-Datei konnte nicht validiert werden.',
    )
  }
}
