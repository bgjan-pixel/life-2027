import {ownerSchema,spaceSchema} from '../personal.ts'
import {normalizeCompletionDate} from '../readingCalculations.ts'
import { z } from 'zod'

export const CURRENT_SCHEMA_VERSION = 10
export const LEGACY_SCHEMA_VERSION = 1

const dateKeySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const [year, month, day] = value.split('-').map(Number)
    const date = new Date(year, month - 1, day)
    return (
      date.getFullYear() === year &&
      date.getMonth() === month - 1 &&
      date.getDate() === day
    )
  }, 'Ungültiges Datum')

const isoDateTimeSchema = z
  .string()
  .refine(
    (value) => !Number.isNaN(Date.parse(value)),
    'Ungültiger Zeitstempel',
  )

const habitFrequencySchema = z
  .object({
    type: z.enum(['daily', 'weekdays', 'weekly', 'monthly']),
    count: z.number().int().min(1).max(31).optional(),
    weekdays: z
      .array(z.number().int().min(0).max(6))
      .refine(
        (weekdays) =>
          new Set(weekdays).size === weekdays.length,
        'Wochentage dürfen nicht doppelt vorkommen.',
      )
      .optional(),
  })
  .strict()
  .superRefine((frequency, context) => {
    if (frequency.type === 'daily') {
      if (frequency.count !== undefined || frequency.weekdays !== undefined) {
        context.addIssue({
          code: 'custom',
          message: 'Tägliche Häufigkeit darf keine Anzahl oder Wochentage haben.',
        })
      }
    } else if (frequency.type === 'weekdays') {
      if (frequency.count !== undefined || frequency.weekdays === undefined) {
        context.addIssue({
          code: 'custom',
          message: 'Wochentags-Häufigkeit benötigt eine Wochentagsliste.',
        })
      }
    } else if (frequency.count === undefined || frequency.weekdays !== undefined) {
      context.addIssue({
        code: 'custom',
        message: 'Wochen-/Monats-Häufigkeit benötigt genau eine Anzahl.',
      })
    }
  })

const habitFrequencyHistorySchema = z
  .object({
    fromDate: dateKeySchema,
    frequency: habitFrequencySchema,
  })
  .strict()

export const habitSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    icon: z.string().min(1),
    color: z.string().min(1),
    startDate: dateKeySchema,
    isMain: z.boolean(),
    isArchived: z.boolean(),
    isExample: z.boolean(),
    entries: z.array(dateKeySchema),
    frequencyHistory: z.array(habitFrequencyHistorySchema),
    createdAt: isoDateTimeSchema,
    updatedAt: isoDateTimeSchema,
  })
  .strict()

const taskRecurrenceSchema = z
  .object({
    type: z.enum([
      'once',
      'daily',
      'weekly',
      'biweekly',
      'triweekly',
      'monthly',
      'yearly',
      'custom',
    ]),
    interval: z.number().int().min(1).optional(),
    unit: z.enum(['days', 'weeks', 'months']).optional(),
  })
  .strict()

const taskCompletionSchema = z
  .object({
    occurrenceDate: dateKeySchema,
    completedAt: isoDateTimeSchema,
  })
  .strict()

export const taskCategorySchema = z
  .object({
    icon:z.string().optional(), archived:z.boolean().optional(), template:z.string().optional(),
    id: z.string().min(1),
    name: z.string().min(1),
    color: z.string().min(1),
  })
  .strict()

export const taskSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    description: z.string(),
    dueDate: dateKeySchema,
    dueTime: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
      .optional(),
    priority: z.enum(['low', 'medium', 'high']),
    categoryId: z.string().min(1).optional(),
    recurrence: taskRecurrenceSchema,
    source: z.literal('school').optional(),
    subjectId: z.string().min(1).optional(),
    completionHistory: z.array(taskCompletionSchema),
    createdAt: isoDateTimeSchema,
    updatedAt: isoDateTimeSchema,
  })
  .strict()

export const sportCategorySchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    color: z.string().min(1),
    icon: z.string().min(1),
    isStandard: z.boolean(),
    archived:z.boolean().optional(),
  })
  .strict()

export const sportActivitySchema = z
  .object({
    id: z.string().min(1),
    categoryId: z.string().min(1),
    date: dateKeySchema,
    durationMinutes: z.number().int().min(1).max(1440).optional(),
    notes: z.string(),
    createdAt: isoDateTimeSchema,
    updatedAt: isoDateTimeSchema,
  })
  .strict()

const subjectSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    shortName: z.string(),
    color: z.string().min(1),
    icon: z.string().min(1),
    teacher: z.string().optional(),
    target: z.number().optional(),
    gradingSystem: z.enum(['grades', 'points']),
    schoolYear: z.string(),
    term: z.enum(['1', '2']),
    weightingMode: z.enum(['equal', 'factor', 'groups']),
    weightingGroups: z
      .array(
        z
          .object({
            name: z.string(),
            percentage: z.number(),
          })
          .strict(),
      )
      .optional(),
    isArchived: z.boolean(),
    createdAt: isoDateTimeSchema,
    updatedAt: isoDateTimeSchema,
  })
  .strict()
  .superRefine((subject, context) => {
    if (subject.target === undefined) return
    const valid =
      subject.gradingSystem === 'grades'
        ? subject.target >= 1 && subject.target <= 6
        : subject.target >= 0 && subject.target <= 15
    if (!valid) {
      context.addIssue({
        code: 'custom',
        message: 'Das Notenziel passt nicht zum Notensystem.',
      })
    }
  })

const gradeEntrySchema = z
  .object({
    id: z.string().min(1),
    subjectId: z.string().min(1),
    value: z.number(),
    date: dateKeySchema,
    performanceType: z.string(),
    weight: z.number().positive(),
    group: z.string().optional(),
    topic: z.string().optional(),
    notes: z.string().optional(),
    schoolYear: z.string(),
    term: z.enum(['1', '2']),
    examId: z.string().min(1).optional(),
    createdAt: isoDateTimeSchema,
  })
  .strict()

const examSchema = z
  .object({
    id: z.string().min(1),
    subjectId: z.string().min(1),
    type: z.string(),
    date: dateKeySchema,
    time: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
      .optional(),
    topic: z.string(),
    studyMaterial: z.string(),
    notes: z.string(),
    linkedGradeId: z.string().min(1).optional(),
    createdAt: isoDateTimeSchema,
  })
  .strict()

const learningSessionSchema = z
  .object({
    id: z.string().min(1),
    subjectId: z.string().min(1),
    date: dateKeySchema,
    durationMinutes: z.number().int().min(0),
    topic: z.string().optional(),
    notes: z.string().optional(),
    createdAt: isoDateTimeSchema,
  })
  .strict()

const timetableEntrySchema = z
  .object({
    id: z.string().min(1),
    subjectId: z.string().min(1),
    weekday: z.number().int().min(1).max(7),
    startTime: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    endTime: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    room: z.string().optional(),
    teacher: z.string().optional(),
    week: z.enum(['A', 'B', 'both']),
    exception: z.enum(['cancelled', 'changed']).optional(),
    createdAt: isoDateTimeSchema,
  })
  .strict()
  .superRefine((entry, context) => {
    if (entry.endTime <= entry.startTime) {
      context.addIssue({
        code: 'custom',
        message: 'Die Endzeit muss nach der Startzeit liegen.',
      })
    }
  })

const holidaySchema = z
  .object({
    id: z.string().min(1),
    name: z.string(),
    startDate: dateKeySchema,
    endDate: dateKeySchema,
    state: z.string().optional(),
    isManual: z.boolean(),
  })
  .strict()

const learningTimerSchema = z
  .object({
    subjectId: z.string().min(1),
    running: z.boolean(),
    startedAt: isoDateTimeSchema.optional(),
    accumulatedSeconds: z.number().int().min(0),
    mode:z.enum(['stopwatch','pomodoro','deep','custom']).optional(),
    focusMinutes:z.number().int().min(1).max(1440).optional(),
    breakMinutes:z.number().int().min(0).max(1440).optional(),
    topic:z.string().optional(),
  })
  .strict()

export const schoolDataSchema = z
  .object({
    subjects: z.array(subjectSchema),
    grades: z.array(gradeEntrySchema),
    exams: z.array(examSchema),
    learningSessions: z.array(learningSessionSchema),
    timetable: z.array(timetableEntrySchema),
    holidays: z.array(holidaySchema),
    timer: learningTimerSchema.nullable(),
  })
  .strict()

const readingProgressEntrySchema = z
  .object({
    id: z.string().min(1),
    page: z.number().int().min(0),
    date: dateKeySchema,
    createdAt: isoDateTimeSchema,
  })
  .strict()

const bookSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    author: z.string().min(1),
    totalPages: z.number().int().min(1).optional(),
    currentPage: z.number().int().min(0),
    genre: z.string().optional(),
    genres:z.array(z.string().min(1)).optional(),
    metadata:z.record(z.string(),z.string()).optional(),
    coverUrl: z.string().optional(),
    language: z.string().optional(),
    startDate: dateKeySchema.optional(),
    completionDate:z.preprocess(normalizeCompletionDate,dateKeySchema.optional()),
    rating: z
      .number()
      .min(1)
      .max(5)
      .refine(
        (rating) => rating * 2 === Math.round(rating * 2),
        'Bewertungen müssen in 0,5er-Schritten angegeben werden.',
      )
      .optional(),
    status: z.enum([
      'wishlist',
      'want',
      'reading',
      'read',
      'paused',
      'abandoned',
    ]),
    notes: z.string(),
    review: z.string(),
    favoriteQuotes: z.string(),
    insights: z.string(),
    isArchived: z.boolean(),
    isExample: z.boolean(),
    progressHistory: z.array(readingProgressEntrySchema),
    createdAt: isoDateTimeSchema,
    updatedAt: isoDateTimeSchema,
  })
  .strict()
  .superRefine((book, context) => {
    if (
      book.totalPages !== undefined &&
      book.currentPage > book.totalPages
    ) {
      context.addIssue({
        code: 'custom',
        message: 'Die aktuelle Seite darf die Gesamtseitenzahl nicht überschreiten.',
      })
    }
    if (
      book.totalPages !== undefined &&
      book.progressHistory.some((entry) => entry.page > book.totalPages!)
    ) {
      context.addIssue({
        code: 'custom',
        message: 'Ein Lesefortschritt überschreitet die Gesamtseitenzahl.',
      })
    }
  })

const readingGoalSchema = z
  .object({
    year: z.number().int(),
    books: z.number().int().min(0),
    pages: z.number().int().min(1).optional(),
  })
  .strict()

export const readingDataSchema = z
  .object({
    books: z.array(bookSchema),
    goalYear:z.number().int().optional(),
    customGenres:z.array(z.string()).optional(),
    hiddenGenres:z.array(z.string()).optional(),
    preferences:z.record(z.string(),z.array(z.string())).optional(),
    goals: z.array(readingGoalSchema),
  })
  .strict()

const removed=z.discriminatedUnion('kind',[
 z.object({kind:z.literal('task'),value:taskSchema,category:taskCategorySchema.optional(),subject:subjectSchema.optional()}).strict(),
 z.object({kind:z.literal('habit'),value:habitSchema}).strict(),
 z.object({kind:z.literal('training'),value:sportActivitySchema,category:sportCategorySchema.optional()}).strict(),
 z.object({kind:z.literal('book'),value:bookSchema}).strict()
])
const removedRow=z.object({deletedAt:z.iso.datetime(),row:removed}).strict()
export type Removed=z.infer<typeof removedRow>
const sourceSchema = z
  .object({
    habits: z.array(habitSchema),
    tasks: z.array(taskSchema),
    taskCategories: z.array(taskCategorySchema),
    sportCategories: z.array(sportCategorySchema),
    sportActivities: z.array(sportActivitySchema),
    school: schoolDataSchema,
    reading: readingDataSchema,
    settings: z.record(z.string(), z.unknown()).optional(),
  })
  .strict()

const planVersion=z.object({
 until:dateKeySchema,
 tasks:z.array(taskSchema.pick({id:true,title:true,dueDate:true,recurrence:true,completionHistory:true,createdAt:true})),
 habits:z.array(habitSchema.pick({id:true,name:true,isArchived:true,startDate:true,frequencyHistory:true,entries:true,createdAt:true}))
}).strict()
export type PlanVersion=z.infer<typeof planVersion>
const storedSpace=spaceSchema.extend({plans:z.array(planVersion).refine(rows=>rows.every((r,i)=>!i||rows[i-1].until<r.until)).optional(),sources:sourceSchema.optional(),removed:z.array(removedRow).refine(rows=>new Set(rows.map(r=>r.row.kind+':'+r.row.value.id)).size===rows.length).optional()})
export const appDataSchema=sourceSchema.extend({spaces:z.record(ownerSchema,storedSpace).optional()})

export const storageEnvelopeSchema = z
  .object({
    schemaVersion: z.union([z.literal(2),z.literal(3),z.literal(4),z.literal(5),z.literal(6),z.literal(7),z.literal(8),z.literal(9),z.literal(CURRENT_SCHEMA_VERSION)]),
    updatedAt: isoDateTimeSchema,
    data: appDataSchema,
  })
  .strict()

export const backupEnvelopeSchema = z
  .object({
    schemaVersion: z.union([z.literal(2),z.literal(3),z.literal(4),z.literal(5),z.literal(6),z.literal(7),z.literal(8),z.literal(9),z.literal(CURRENT_SCHEMA_VERSION)]),
    exportedAt: isoDateTimeSchema,
    data: appDataSchema,
  })
  .strict()

export const legacyBackupEnvelopeSchema = z
  .object({
    schemaVersion: z.literal(LEGACY_SCHEMA_VERSION),
    exportedAt: isoDateTimeSchema.optional(),
    data: appDataSchema,
  })
  .strict()

export type AppData = z.infer<typeof appDataSchema>
export type StorageEnvelope = z.infer<typeof storageEnvelopeSchema>
export type BackupEnvelope = z.infer<typeof backupEnvelopeSchema>

export class DataValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'DataValidationError'
  }
}

export class UnknownSchemaVersionError extends Error {
  readonly version: unknown

  constructor(version: unknown) {
    super(`Unbekannte Schema-Version: ${String(version)}`)
    this.name = 'UnknownSchemaVersionError'
    this.version = version
  }
}

function relationshipIssues(data: AppData): string[] {
  const issues: string[] = []
  const taskCategoryIds = new Set(data.taskCategories.map((item) => item.id))
  const sportCategoryIds = new Set(
    data.sportCategories.map((item) => item.id),
  )
  const subjectIds = new Set(data.school.subjects.map((item) => item.id))
  const examIds = new Set(data.school.exams.map((item) => item.id))
  const gradeIds = new Set(data.school.grades.map((item) => item.id))

  data.tasks.forEach((task) => {
    if (task.categoryId && !taskCategoryIds.has(task.categoryId)) {
      issues.push(`Aufgabe ${task.id}: unbekannte Kategorie`)
    }
    if (task.source === 'school' && !task.subjectId) {
      issues.push(`Schulaufgabe ${task.id}: Fach fehlt`)
    }
    if (task.subjectId && !subjectIds.has(task.subjectId)) {
      issues.push(`Aufgabe ${task.id}: unbekanntes Fach`)
    }
  })

  data.sportActivities.forEach((activity) => {
    if (!sportCategoryIds.has(activity.categoryId)) {
      issues.push(`Sporteinheit ${activity.id}: unbekannte Sportart`)
    }
  })

  data.school.grades.forEach((grade) => {
    if (!subjectIds.has(grade.subjectId)) {
      issues.push(`Note ${grade.id}: unbekanntes Fach`)
    }
    if (grade.examId && !examIds.has(grade.examId)) {
      issues.push(`Note ${grade.id}: unbekannte Prüfung`)
    }
    const subject = data.school.subjects.find(
      (item) => item.id === grade.subjectId,
    )
    if (
      subject &&
      ((subject.gradingSystem === 'grades' &&
        (grade.value < 1 || grade.value > 6)) ||
        (subject.gradingSystem === 'points' &&
          (grade.value < 0 || grade.value > 15)))
    ) {
      issues.push(`Note ${grade.id}: Wert passt nicht zum Notensystem`)
    }
  })

  data.school.exams.forEach((exam) => {
    if (!subjectIds.has(exam.subjectId)) {
      issues.push(`Prüfung ${exam.id}: unbekanntes Fach`)
    }
    if (exam.linkedGradeId && !gradeIds.has(exam.linkedGradeId)) {
      issues.push(`Prüfung ${exam.id}: unbekannte Note`)
    }
  })

  data.school.learningSessions.forEach((session) => {
    if (!subjectIds.has(session.subjectId)) {
      issues.push(`Lernzeit ${session.id}: unbekanntes Fach`)
    }
  })

  data.school.timetable.forEach((entry) => {
    if (!subjectIds.has(entry.subjectId)) {
      issues.push(`Stundenplan ${entry.id}: unbekanntes Fach`)
    }
  })

  if (
    data.school.timer &&
    !subjectIds.has(data.school.timer.subjectId)
  ) {
    issues.push('Lerntimer: unbekanntes Fach')
  }

  return issues
}

export function parseAppData(input: unknown): AppData {
  return checkRelationships(appDataSchema.parse(input))
}
function checkRelationships(data:AppData):AppData{
  const issues = relationshipIssues(data)
  for(const profile of Object.values(data.spaces??{}))if(profile.sources)issues.push(...relationshipIssues(profile.sources))
  if (issues.length > 0) {
    throw new DataValidationError(issues.join('; '))
  }
  return data
}

export function parseStorageEnvelope(input: unknown): StorageEnvelope {
  if (
    typeof input !== 'object' ||
    input === null ||
    Array.isArray(input)
  ) {
    throw new DataValidationError('Ungültige Speicherdatei')
  }

  const version = (input as { schemaVersion?: unknown }).schemaVersion
  if (version !== 2 && version !== 3 && version !== 4 && version !== 5 && version !== 6 && version !== 7 && version !== 8 && version !== 9 && version !== CURRENT_SCHEMA_VERSION) {
    if (typeof version === 'number') {
      throw new UnknownSchemaVersionError(version)
    }
    throw new DataValidationError('Schema-Version fehlt')
  }

  const envelope = storageEnvelopeSchema.parse(input)
  return {
    ...envelope,
    data: checkRelationships(envelope.data),
  }
}

export function parseBackupEnvelope(input: unknown): {
  schemaVersion: number
  exportedAt?: string
  data: AppData
} {
  if (
    typeof input !== 'object' ||
    input === null ||
    Array.isArray(input)
  ) {
    throw new DataValidationError('Ungültige Backup-Datei')
  }

  const version = (input as { schemaVersion?: unknown }).schemaVersion
  if (version === undefined) {
    const legacy = legacyBackupEnvelopeSchema.parse({
      ...input,
      schemaVersion: LEGACY_SCHEMA_VERSION,
    })
    return {
      schemaVersion: LEGACY_SCHEMA_VERSION,
      exportedAt: legacy.exportedAt,
      data: parseAppData(legacy.data),
    }
  }

  if (version === LEGACY_SCHEMA_VERSION) {
    const legacy = legacyBackupEnvelopeSchema.parse(input)
    return {
      schemaVersion: LEGACY_SCHEMA_VERSION,
      exportedAt: legacy.exportedAt,
      data: parseAppData(legacy.data),
    }
  }

  if (version === 2 || version === 3 || version === 4 || version === 5 || version === 6 || version === 7 || version === 8 || version === 9 || version === CURRENT_SCHEMA_VERSION) {
    const backup = backupEnvelopeSchema.parse(input)
    return {
      schemaVersion: version,
      exportedAt: backup.exportedAt,
      data: parseAppData(backup.data),
    }
  }

  throw new UnknownSchemaVersionError(version)
}
