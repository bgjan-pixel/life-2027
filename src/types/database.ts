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

type GenericTable<
  Fields extends Record<string, unknown> = Record<string, unknown>,
> = {
  Row: Record<string, unknown> & Fields
  Insert: Record<string, unknown> & Partial<Fields>
  Update: Record<string, unknown> & Partial<Fields>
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
      task_categories: GenericTable<{
        icon: string | null
        archived: boolean
        template: string | null
      }>
      tasks: GenericTable
      task_completion_history: GenericTable
      sport_categories: GenericTable<{
        archived: boolean
        sort_order: number | null
      }>
      sport_activities: GenericTable
      school_subjects: GenericTable
      school_grades: GenericTable
      school_exams: GenericTable
      school_learning_sessions: GenericTable
      school_timetable_entries: GenericTable
      school_holidays: GenericTable
      school_learning_timers: GenericTable<{
        mode: string
        focus_minutes: number | null
        break_minutes: number | null
        topic: string | null
      }>
      reading_books: GenericTable<{
        genre: string | null
        genres: string[]
        metadata: Json
      }>
      reading_progress_entries: GenericTable
      reading_goals: GenericTable
      reminder_rules: GenericTable<{content:Json}>
      focus_sessions: GenericTable<{content:Json}>
      calendar_events: GenericTable<{content:Json}>
      notes: GenericTable<{content:Json}>
      user_settings: GenericTable<{
        notification_settings: Json
        weekly_plans: Json
        navigation: Json
        custom_genres: string[]
        hidden_genres: string[]
        reading_preferences: Json
      }>
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
