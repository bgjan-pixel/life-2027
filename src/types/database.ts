// Generated from isolated SQL by .local-checks/phase735.mjs --write-types
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

type Table<R, Required extends keyof R, F> = {
  Row: R
  Insert: Pick<R, Required> & Partial<Omit<R, Required>>
  Update: Partial<Omit<R, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'revision'>>
  Relationships: F
}

export interface Database {
  public: {
    Tables: {
      calendar_events: Table<{
        user_id: string
        id: string
        content: Json
        created_at: string
        updated_at: string
        deleted_at: string | null
        revision: number
        device_id: string | null
      }, 'user_id' | 'id' | 'content', []>
      focus_sessions: Table<{
        user_id: string
        id: string
        content: Json
        created_at: string
        updated_at: string
        deleted_at: string | null
        revision: number
        device_id: string | null
        task_id: string | null
        subject_id: string | null
      }, 'user_id' | 'id' | 'content', [
        { foreignKeyName: 'focus_subject_fk'; columns: ["subject_id","user_id"]; isOneToOne: false; referencedRelation: 'school_subjects'; referencedColumns: ['id','user_id'] },
        { foreignKeyName: 'focus_task_fk'; columns: ["task_id","user_id"]; isOneToOne: false; referencedRelation: 'tasks'; referencedColumns: ['id','user_id'] },]>
      habit_entries: Table<{
        id: string
        habit_id: string
        user_id: string
        entry_date: string
        created_at: string
        updated_at: string
        deleted_at: string | null
        revision: number
        device_id: string | null
      }, 'id' | 'habit_id' | 'user_id' | 'entry_date', [
        { foreignKeyName: 'habit_entries_habit_fk'; columns: ["habit_id","user_id"]; isOneToOne: false; referencedRelation: 'habits'; referencedColumns: ['id','user_id'] },]>
      habit_frequency_history: Table<{
        id: string
        habit_id: string
        user_id: string
        from_date: string
        frequency_type: string
        count: number | null
        weekdays: number[] | null
        created_at: string
        updated_at: string
        deleted_at: string | null
        revision: number
        device_id: string | null
      }, 'id' | 'habit_id' | 'user_id' | 'from_date' | 'frequency_type', [
        { foreignKeyName: 'habit_frequency_history_habit_fk'; columns: ["habit_id","user_id"]; isOneToOne: false; referencedRelation: 'habits'; referencedColumns: ['id','user_id'] },]>
      habits: Table<{
        id: string
        user_id: string
        name: string
        icon: string
        color: string
        start_date: string
        is_main: boolean
        is_archived: boolean
        is_example: boolean
        created_at: string
        updated_at: string
        deleted_at: string | null
        revision: number
        device_id: string | null
      }, 'id' | 'user_id' | 'name' | 'icon' | 'color' | 'start_date', []>
      notes: Table<{
        user_id: string
        id: string
        content: Json
        created_at: string
        updated_at: string
        deleted_at: string | null
        revision: number
        device_id: string | null
      }, 'user_id' | 'id' | 'content', []>
      profiles: Table<{
        id: string
        display_name: string
        avatar_url: string | null
        created_at: string
        updated_at: string
        deleted_at: string | null
        revision: number
        device_id: string | null
      }, 'id' | 'display_name', []>
      reading_books: Table<{
        id: string
        user_id: string
        title: string
        author: string
        total_pages: number | null
        current_page: number
        genre: string | null
        cover_url: string | null
        language: string | null
        start_date: string | null
        completion_date: string | null
        rating: number | null
        reading_status: string
        notes: string
        review: string
        favorite_quotes: string
        insights: string
        is_archived: boolean
        is_example: boolean
        created_at: string
        updated_at: string
        deleted_at: string | null
        revision: number
        device_id: string | null
        genres: string[]
        metadata: Json
        cover_path: string | null
      }, 'id' | 'user_id' | 'title' | 'author' | 'reading_status', []>
      reading_goals: Table<{
        id: string
        user_id: string
        goal_year: number
        books: number
        pages: number | null
        created_at: string
        updated_at: string
        deleted_at: string | null
        revision: number
        device_id: string | null
      }, 'id' | 'user_id' | 'goal_year', []>
      reading_progress_entries: Table<{
        id: string
        book_id: string
        user_id: string
        page: number
        progress_date: string
        created_at: string
        updated_at: string
        deleted_at: string | null
        revision: number
        device_id: string | null
      }, 'id' | 'book_id' | 'user_id' | 'page' | 'progress_date', [
        { foreignKeyName: 'reading_progress_entries_book_fk'; columns: ["book_id","user_id"]; isOneToOne: false; referencedRelation: 'reading_books'; referencedColumns: ['id','user_id'] },]>
      reminder_rules: Table<{
        user_id: string
        id: string
        content: Json
        created_at: string
        updated_at: string
        deleted_at: string | null
        revision: number
        device_id: string | null
        habit_id: string | null
        task_id: string | null
        exam_id: string | null
        event_id: string | null
      }, 'user_id' | 'content', [
        { foreignKeyName: 'reminder_event_fk'; columns: ["event_id","user_id"]; isOneToOne: false; referencedRelation: 'calendar_events'; referencedColumns: ['id','user_id'] },
        { foreignKeyName: 'reminder_exam_fk'; columns: ["exam_id","user_id"]; isOneToOne: false; referencedRelation: 'school_exams'; referencedColumns: ['id','user_id'] },
        { foreignKeyName: 'reminder_habit_fk'; columns: ["habit_id","user_id"]; isOneToOne: false; referencedRelation: 'habits'; referencedColumns: ['id','user_id'] },
        { foreignKeyName: 'reminder_task_fk'; columns: ["task_id","user_id"]; isOneToOne: false; referencedRelation: 'tasks'; referencedColumns: ['id','user_id'] },]>
      school_exams: Table<{
        id: string
        user_id: string
        subject_id: string
        exam_type: string
        exam_date: string
        exam_time: string | null
        topic: string
        study_material: string
        notes: string
        linked_grade_id: string | null
        created_at: string
        updated_at: string
        deleted_at: string | null
        revision: number
        device_id: string | null
      }, 'id' | 'user_id' | 'subject_id' | 'exam_type' | 'exam_date', [
        { foreignKeyName: 'school_exams_grade_fk'; columns: ["linked_grade_id","user_id"]; isOneToOne: false; referencedRelation: 'school_grades'; referencedColumns: ['id','user_id'] },
        { foreignKeyName: 'school_exams_subject_fk'; columns: ["subject_id","user_id"]; isOneToOne: false; referencedRelation: 'school_subjects'; referencedColumns: ['id','user_id'] },]>
      school_grades: Table<{
        id: string
        user_id: string
        subject_id: string
        value: number
        grade_date: string
        performance_type: string
        weight: number
        group_name: string | null
        topic: string | null
        notes: string | null
        school_year: string
        term: string
        exam_id: string | null
        created_at: string
        updated_at: string
        deleted_at: string | null
        revision: number
        device_id: string | null
      }, 'id' | 'user_id' | 'subject_id' | 'value' | 'grade_date' | 'performance_type' | 'school_year' | 'term', [
        { foreignKeyName: 'school_grades_exam_fk'; columns: ["exam_id","user_id"]; isOneToOne: false; referencedRelation: 'school_exams'; referencedColumns: ['id','user_id'] },
        { foreignKeyName: 'school_grades_subject_fk'; columns: ["subject_id","user_id"]; isOneToOne: false; referencedRelation: 'school_subjects'; referencedColumns: ['id','user_id'] },]>
      school_holidays: Table<{
        id: string
        user_id: string
        name: string
        start_date: string
        end_date: string
        state: string | null
        is_manual: boolean
        created_at: string
        updated_at: string
        deleted_at: string | null
        revision: number
        device_id: string | null
      }, 'id' | 'user_id' | 'name' | 'start_date' | 'end_date', []>
      school_learning_sessions: Table<{
        id: string
        user_id: string
        subject_id: string
        session_date: string
        duration_minutes: number
        topic: string | null
        notes: string | null
        created_at: string
        updated_at: string
        deleted_at: string | null
        revision: number
        device_id: string | null
      }, 'id' | 'user_id' | 'subject_id' | 'session_date' | 'duration_minutes', [
        { foreignKeyName: 'school_learning_sessions_subject_fk'; columns: ["subject_id","user_id"]; isOneToOne: false; referencedRelation: 'school_subjects'; referencedColumns: ['id','user_id'] },]>
      school_learning_timers: Table<{
        user_id: string
        subject_id: string
        running: boolean
        started_at: string | null
        accumulated_seconds: number
        created_at: string
        updated_at: string
        deleted_at: string | null
        revision: number
        device_id: string | null
        mode: string
        focus_minutes: number | null
        break_minutes: number | null
        topic: string | null
      }, 'user_id' | 'subject_id', [
        { foreignKeyName: 'school_learning_timers_subject_fk'; columns: ["subject_id","user_id"]; isOneToOne: false; referencedRelation: 'school_subjects'; referencedColumns: ['id','user_id'] },]>
      school_subjects: Table<{
        id: string
        user_id: string
        name: string
        short_name: string
        color: string
        icon: string
        teacher: string | null
        target: number | null
        grading_system: string
        school_year: string
        term: string
        weighting_mode: string
        weighting_groups: Json
        is_archived: boolean
        created_at: string
        updated_at: string
        deleted_at: string | null
        revision: number
        device_id: string | null
      }, 'id' | 'user_id' | 'name' | 'color' | 'icon' | 'grading_system' | 'school_year' | 'term' | 'weighting_mode', []>
      school_timetable_entries: Table<{
        id: string
        user_id: string
        subject_id: string
        weekday: number
        start_time: string
        end_time: string
        room: string | null
        teacher: string | null
        week_type: string
        exception: string | null
        created_at: string
        updated_at: string
        deleted_at: string | null
        revision: number
        device_id: string | null
      }, 'id' | 'user_id' | 'subject_id' | 'weekday' | 'start_time' | 'end_time' | 'week_type', [
        { foreignKeyName: 'school_timetable_entries_subject_fk'; columns: ["subject_id","user_id"]; isOneToOne: false; referencedRelation: 'school_subjects'; referencedColumns: ['id','user_id'] },]>
      sport_activities: Table<{
        id: string
        user_id: string
        category_id: string
        activity_date: string
        duration_minutes: number | null
        notes: string
        created_at: string
        updated_at: string
        deleted_at: string | null
        revision: number
        device_id: string | null
      }, 'id' | 'user_id' | 'category_id' | 'activity_date', [
        { foreignKeyName: 'sport_activities_category_fk'; columns: ["category_id","user_id"]; isOneToOne: false; referencedRelation: 'sport_categories'; referencedColumns: ['id','user_id'] },]>
      sport_categories: Table<{
        id: string
        user_id: string
        name: string
        color: string
        icon: string
        is_standard: boolean
        created_at: string
        updated_at: string
        deleted_at: string | null
        revision: number
        device_id: string | null
        archived: boolean
        sort_order: number | null
      }, 'id' | 'user_id' | 'name' | 'color' | 'icon', []>
      task_categories: Table<{
        id: string
        user_id: string
        name: string
        color: string
        created_at: string
        updated_at: string
        deleted_at: string | null
        revision: number
        device_id: string | null
        icon: string | null
        archived: boolean
        template: string | null
      }, 'id' | 'user_id' | 'name' | 'color', []>
      task_completion_history: Table<{
        id: string
        task_id: string
        user_id: string
        occurrence_date: string
        completed_at: string
        created_at: string
        updated_at: string
        deleted_at: string | null
        revision: number
        device_id: string | null
      }, 'id' | 'task_id' | 'user_id' | 'occurrence_date' | 'completed_at', [
        { foreignKeyName: 'task_completion_history_task_fk'; columns: ["task_id","user_id"]; isOneToOne: false; referencedRelation: 'tasks'; referencedColumns: ['id','user_id'] },]>
      tasks: Table<{
        id: string
        user_id: string
        title: string
        description: string
        due_date: string
        due_time: string | null
        priority: string
        category_id: string | null
        recurrence_type: string
        recurrence_interval: number | null
        recurrence_unit: string | null
        source: string | null
        subject_id: string | null
        created_at: string
        updated_at: string
        deleted_at: string | null
        revision: number
        device_id: string | null
      }, 'id' | 'user_id' | 'title' | 'due_date', [
        { foreignKeyName: 'tasks_category_fk'; columns: ["category_id","user_id"]; isOneToOne: false; referencedRelation: 'task_categories'; referencedColumns: ['id','user_id'] },
        { foreignKeyName: 'tasks_subject_fk'; columns: ["subject_id","user_id"]; isOneToOne: false; referencedRelation: 'school_subjects'; referencedColumns: ['id','user_id'] },]>
      trash_items: Table<{
        user_id: string
        id: string
        content: Json
        removed_at: string
        created_at: string
        updated_at: string
        deleted_at: string | null
        revision: number
        device_id: string | null
      }, 'user_id' | 'id' | 'content' | 'removed_at', []>
      user_settings: Table<{
        user_id: string
        settings: Json
        created_at: string
        updated_at: string
        deleted_at: string | null
        revision: number
        device_id: string | null
        custom_genres: string[]
        hidden_genres: string[]
        reading_preferences: Json
        navigation: Json
        weekly_plans: Json
        notification_settings: Json
        goal_year: number | null
        timetable_mode: string | null
        week_anchor: string | null
        dashboard: Json
        appearance: Json
        onboarded: boolean | null
        notice_states: Json
      }, 'user_id', []>
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
export type ProfileRow = Database['public']['Tables']['profiles']['Row']
export type ProfileInsert = Database['public']['Tables']['profiles']['Insert']
export type ProfileUpdate = Database['public']['Tables']['profiles']['Update']
