export type GradeSystem = 'grades' | 'points'
export type WeightingMode = 'equal' | 'factor' | 'groups'

export interface Subject {
  id: string
  name: string
  shortName: string
  color: string
  icon: string
  teacher?: string
  target?: number
  gradingSystem: GradeSystem
  schoolYear: string
  term: '1' | '2'
  weightingMode: WeightingMode
  weightingGroups?: { name: string; percentage: number }[]
  isArchived: boolean
  createdAt: string
  updatedAt: string
}

export interface GradeEntry {
  id: string
  subjectId: string
  value: number
  date: string
  performanceType: string
  weight: number
  group?: string
  topic?: string
  notes?: string
  schoolYear: string
  term: '1' | '2'
  examId?: string
  createdAt: string
}

export interface Exam {
  id: string
  subjectId: string
  type: string
  date: string
  time?: string
  topic: string
  studyMaterial: string
  notes: string
  linkedGradeId?: string
  createdAt: string
}

export interface LearningSession {
  id: string
  subjectId: string
  date: string
  durationMinutes: number
  topic?: string
  notes?: string
  createdAt: string
}

export interface TimetableEntry {
  id: string
  subjectId: string
  weekday: number
  startTime: string
  endTime: string
  room?: string
  teacher?: string
  week: 'A' | 'B' | 'both'
  exception?: 'cancelled' | 'changed'
  createdAt: string
}

export interface Holiday {
  id: string
  name: string
  startDate: string
  endDate: string
  state?: string
  isManual: boolean
}

export interface LearningTimer {
  mode?: 'stopwatch' | 'pomodoro' | 'deep' | 'custom'
  focusMinutes?: number
  breakMinutes?: number
  topic?: string
  subjectId: string
  running: boolean
  startedAt?: string
  accumulatedSeconds: number
}

export interface SchoolData {
  subjects: Subject[]
  grades: GradeEntry[]
  exams: Exam[]
  learningSessions: LearningSession[]
  timetable: TimetableEntry[]
  holidays: Holiday[]
  timer: LearningTimer | null
}
