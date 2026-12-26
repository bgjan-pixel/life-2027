import { z } from 'zod'
import type { Database } from '../../types/database.ts'
import { parseAppData } from '../storage/schema.ts'

type Tables = Database['public']['Tables']
type Rows = { [K in Exclude<keyof Tables, 'profiles'>]: Tables[K]['Insert'][] }

// No client, network or local repository. Only for explicit, already isolated input.
// The resulting rows describe the target state, not an ordered write batch.
const uuid = z.string().uuid()
const derived = (...parts: (string | number)[]) => JSON.stringify(parts)
const formats = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
} as const
export function coverPath(
  owner: string,
  objectId: string,
  mime: string,
  bytes: number,
) {
  if (
    !Object.hasOwn(formats, mime) ||
    !Number.isSafeInteger(bytes) ||
    bytes < 1 ||
    bytes > 1500000
  )
    throw Error('Ungültiger Covertyp oder Dateigröße')
  return (
    uuid.parse(owner).toLowerCase() +
    '/' +
    uuid.parse(objectId).toLowerCase() +
    '.' +
    formats[mime as keyof typeof formats]
  )
}
function externalCover(value?: string) {
  if (!value) return null
  const url = new URL(value)
  if (url.protocol !== 'https:' || url.password || url.username)
    throw Error('Lokales oder unsicheres Cover separat prüfen')
  return value
}
export function previewCloudModel(owner: string, input: unknown): Rows {
  const user_id = uuid.parse(owner)
  const d = parseAppData(input)
  const s = d.spaces?.[user_id]
  if (!s || Object.keys(d.spaces ?? {}).length !== 1)
    throw Error('Genau ein passendes Kontoprofil erforderlich')
  if (
    s.sources ||
    s.analytics || s.layout?.some(c=>c.id==="analysis") || s.trackers?.length ||
    s.plans?.length ||
    s.assignments?.length
  )
    throw Error(
      'Tracker und Planhistorie benötigen vor Übernahme die Kontomigration',
    )
  if (s.habitDays?.length)
    throw Error(
      'Profilbezogene Habit-Korrekturen benötigen vor Übernahme die Kontomigration',
    )
  const school = d.school,
    r = d.reading,
    t = school.timer
  const ref = (id: string) => ({ user_id, id })
  const ruleLinks = {
    task: 'task_id',
    habit: 'habit_id',
    event: 'event_id',
    exam: 'exam_id',
  } as const
  const {
    sound: localSound,
    browser: localBrowser,
    ...notifications
  } = s.alerts ?? {}
  void localSound
  void localBrowser
  const rows: Rows = {
    habits: d.habits.map((h) => ({
      ...ref(h.id),
      name: h.name,
      icon: h.icon,
      color: h.color,
      start_date: h.startDate,
      is_main: h.isMain,
      is_example: h.isExample,
      is_archived: h.isArchived,
      created_at: h.createdAt,
    })),
    habit_entries: d.habits.flatMap((h) =>
      h.entries.map((entry_date) => ({
        ...ref(derived(h.id, entry_date)),
        habit_id: h.id,
        entry_date,
      })),
    ),
    habit_frequency_history: d.habits.flatMap((h) =>
      h.frequencyHistory.map(({ fromDate, frequency: f }) => ({
        ...ref(derived(h.id, fromDate)),
        habit_id: h.id,
        from_date: fromDate,
        frequency_type: f.type,
        count: f.count,
        weekdays: f.weekdays,
      })),
    ),
    task_categories: d.taskCategories.map((c) => ({ ...c, user_id })),
    tasks: d.tasks.map((v) => ({
      ...ref(v.id),
      title: v.title,
      description: v.description,
      due_date: v.dueDate,
      due_time: v.dueTime,
      priority: v.priority,
      category_id: v.categoryId,
      recurrence_type: v.recurrence.type,
      recurrence_interval: v.recurrence.interval,
      recurrence_unit: v.recurrence.unit,
      source: v.source,
      subject_id: v.subjectId,
      created_at: v.createdAt,
    })),
    task_completion_history: d.tasks.flatMap((t) =>
      t.completionHistory.map((c) => ({
        ...ref(derived(t.id, c.occurrenceDate)),
        task_id: t.id,
        occurrence_date: c.occurrenceDate,
        completed_at: c.completedAt,
      })),
    ),
    sport_categories: d.sportCategories.map((v, sort_order) => ({
      ...ref(v.id),
      name: v.name,
      color: v.color,
      icon: v.icon,
      is_standard: v.isStandard,
      archived: v.archived,
      sort_order,
    })),
    sport_activities: d.sportActivities.map((v) => ({
      ...ref(v.id),
      category_id: v.categoryId,
      activity_date: v.date,
      duration_minutes: v.durationMinutes,
      notes: v.notes,
      created_at: v.createdAt,
    })),
    school_subjects: school.subjects.map((v) => ({
      ...ref(v.id),
      name: v.name,
      short_name: v.shortName,
      color: v.color,
      icon: v.icon,
      teacher: v.teacher,
      target: v.target,
      grading_system: v.gradingSystem,
      school_year: v.schoolYear,
      term: v.term,
      weighting_mode: v.weightingMode,
      weighting_groups: v.weightingGroups,
      is_archived: v.isArchived,
      created_at: v.createdAt,
    })),
    school_grades: school.grades.map((v) => ({
      ...ref(v.id),
      subject_id: v.subjectId,
      value: v.value,
      grade_date: v.date,
      performance_type: v.performanceType,
      weight: v.weight,
      group_name: v.group,
      topic: v.topic,
      notes: v.notes,
      school_year: v.schoolYear,
      term: v.term,
      exam_id: v.examId,
      created_at: v.createdAt,
    })),
    school_exams: school.exams.map((v) => ({
      ...ref(v.id),
      subject_id: v.subjectId,
      exam_type: v.type,
      exam_date: v.date,
      exam_time: v.time,
      topic: v.topic,
      study_material: v.studyMaterial,
      notes: v.notes,
      linked_grade_id: v.linkedGradeId,
      created_at: v.createdAt,
    })),
    school_learning_sessions: school.learningSessions.map((v) => ({
      ...ref(v.id),
      subject_id: v.subjectId,
      session_date: v.date,
      duration_minutes: v.durationMinutes,
      topic: v.topic,
      notes: v.notes,
      created_at: v.createdAt,
    })),
    school_timetable_entries: school.timetable.map((v) => ({
      ...ref(v.id),
      subject_id: v.subjectId,
      weekday: v.weekday,
      start_time: v.startTime,
      end_time: v.endTime,
      room: v.room,
      teacher: v.teacher,
      week_type: v.week,
      exception: v.exception,
      created_at: v.createdAt,
    })),
    school_holidays: school.holidays.map((v) => ({
      ...ref(v.id),
      name: v.name,
      start_date: v.startDate,
      end_date: v.endDate,
      state: v.state,
      is_manual: v.isManual,
    })),
    school_learning_timers: t
      ? [
          {
            user_id,
            subject_id: t.subjectId,
            running: t.running,
            started_at: t.startedAt,
            accumulated_seconds: t.accumulatedSeconds,
            mode: t.mode,
            focus_minutes: t.focusMinutes,
            break_minutes: t.breakMinutes,
            topic: t.topic,
          },
        ]
      : [],
    reading_books: r.books.map((v) => ({
      ...ref(v.id),
      title: v.title,
      author: v.author,
      total_pages: v.totalPages,
      current_page: v.currentPage,
      genre: v.genre,
      genres: v.genres ?? (v.genre ? [v.genre] : []),
      metadata: v.metadata,
      cover_url: externalCover(v.coverUrl),
      language: v.language,
      start_date: v.startDate,
      completion_date: v.completionDate,
      rating: v.rating,
      reading_status: v.status,
      notes: v.notes,
      review: v.review,
      favorite_quotes: v.favoriteQuotes,
      insights: v.insights,
      is_archived: v.isArchived,
      is_example: v.isExample,
      created_at: v.createdAt,
    })),
    reading_goals: r.goals.map((v) => ({
      ...ref(derived(v.year)),
      goal_year: v.year,
      books: v.books,
      pages: v.pages,
    })),
    reading_progress_entries: r.books.flatMap((b) =>
      b.progressHistory.map((v) => ({
        ...ref(v.id),
        book_id: b.id,
        page: v.page,
        progress_date: v.date,
        created_at: v.createdAt,
      })),
    ),
    notes: s.notes.map(({ id, createdAt, deletedAt, ...content }) => ({
      ...ref(id),
      created_at: createdAt,
      deleted_at: deletedAt,
      content,
    })),
    calendar_events: (s.events ?? []).map(({ id, deletedAt, ...content }) => ({
      ...ref(id),
      deleted_at: deletedAt,
      content,
    })),
    reminder_rules: (s.rules ?? []).map(({ kind, id, ...content }) => ({
      user_id,
      [ruleLinks[kind]]: id,
      content,
    })),
    focus_sessions: (s.sessions ?? []).map(
      ({ id, taskId, subjectId, ...content }) => ({
        ...ref(id),
        task_id: taskId,
        subject_id: subjectId || null,
        content,
      }),
    ),
    trash_items: (s.removed ?? []).map(({ row, deletedAt }) => {
      const base = {
        ...ref(derived(row.kind, row.value.id)),
        removed_at: deletedAt,
      }
      if (row.kind !== 'book') return { ...base, content: row }
      const { coverUrl, ...value } = row.value
      return {
        ...base,
        content: {
          kind: row.kind,
          value,
          externalCover: externalCover(coverUrl),
        },
      }
    }),
    user_settings: [
      {
        user_id,
        custom_genres: r.customGenres,
        hidden_genres: r.hiddenGenres,
        reading_preferences: r.preferences,
        goal_year: r.goalYear,
        navigation: {
          order: s.order,
          hidden: s.hidden,
          favorites: s.favorites,
          actions: s.actions,
          stars: s.stars,
        },
        appearance: {
          mode: s.mode,
          theme: s.theme,
          density: s.density,
          calendarView: s.calendarView,
        },
        dashboard: s.layout,
        onboarded: s.onboarded,
        weekly_plans: s.weeks,
        week_anchor: s.weekAnchor,
        timetable_mode: s.timetableMode,
        notification_settings: notifications,
        notice_states: s.notices,
      },
    ],
  }
  for (const list of Object.values(rows)) {
    const ids = list.flatMap((row) => ('id' in row && row.id ? [row.id] : []))
    if (new Set(ids).size !== ids.length)
      throw Error('Doppelte lokale Schlüssel vor Übernahme klären')
  }
  return rows
}
