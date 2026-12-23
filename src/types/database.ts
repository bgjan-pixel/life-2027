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

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow
        Insert: ProfileInsert
        Update: ProfileUpdate
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
