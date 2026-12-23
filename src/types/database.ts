export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type ProfileRow = {
  id: string
  display_name: string
  avatar_url: string | null
  created_at: string
  updated_at: string
  deleted_at: string | null
  revision: number
  device_id: string | null
}

export type ProfileInsert = {
  id: string
  display_name: string
  avatar_url?: string | null
  created_at?: string
  updated_at?: string
  deleted_at?: string | null
  revision?: number
  device_id?: string | null
}

export type ProfileUpdate = {
  display_name?: string
  avatar_url?: string | null
  updated_at?: string
  deleted_at?: string | null
  revision?: number
  device_id?: string | null
}

type GenericTable = {
  Row: Record<string, unknown>
  Insert: Record<string, unknown>
  Update: Record<string, unknown>
  Relationships: []
}

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow
        Insert: ProfileInsert
        Update: ProfileUpdate
        Relationships: []
      }
      habits: GenericTable
      habit_frequency_history: GenericTable
      habit_entries: GenericTable
      task_categories: GenericTable
      tasks: GenericTable
      task_completion_history: GenericTable
      sport_categories: GenericTable
      sport_activities: GenericTable
      school_subjects: GenericTable
      school_grades: GenericTable
      school_exams: GenericTable
      school_learning_sessions: GenericTable
      school_timetable_entries: GenericTable
      school_holidays: GenericTable
      school_learning_timers: GenericTable
      reading_books: GenericTable
      reading_progress_entries: GenericTable
      reading_goals: GenericTable
      user_settings: GenericTable
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
