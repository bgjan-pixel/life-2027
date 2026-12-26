import {analytics,analysis} from './analytics.ts'
import { trackers, options } from './trackerModel.ts'
import { z } from 'zod'
export const areaIds = [
  'school',
  'sport',
  'habits',
  'reading',
  'tasks',
  'notes',
  'calendar',
  'tracker',
  'statistics',
] as const
export const actionIds = [
  'task',
  'training',
  'note',
  'book',
  'habit',
  'exam',
  'homework',
  'grade',
  'learning',
  'timer',
  'event',
] as const
export type Area = (typeof areaIds)[number]
export type Action = (typeof actionIds)[number]
const unique = (values: string[]) => new Set(values).size === values.length
const areas = z.array(z.enum(areaIds)).refine(unique)
const note = z
  .object({
    id: z.string().uuid(),
    title: z.string(),
    text: z.string(),
    color: z.string().regex(/^#[0-9a-f]{6}$/i),
    icon: z.string(),
    category: z.string(),
    pinned: z.boolean(),
    favorite: z.boolean(),
    archived: z.boolean(),
    deletedAt: z.iso.datetime().optional(),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
    revision: z.number().int().nonnegative(),
    items: z
      .array(
        z
          .object({
            id: z.string().uuid(),
            text: z.string(),
            done: z.boolean(),
          })
          .strict(),
      )
      .refine((a) => unique(a.map((i) => i.id))),
  })
  .strict()
export const themes = [
  'Pastell-Lila',
  'Salbeigrün',
  'Pastellblau',
  'Rosé',
  'Sand und Beige',
  'Neutrales Grau',
] as const
export const labels = {
  score: 'Daily Score',
  analysis:'Analyse',
  metric: 'Tracker',
  tasks: 'Aufgabenübersicht',
  due: 'Heute fällig',
  soon: 'Anstehende Aufgaben',
  late: 'Überfällige Aufgaben',
  sport: 'Sportübersicht',
  training: 'Trainingszeit',
  year: 'Jahresfortschritt',
  today: 'Heutige Habits',
  radar: 'Habit-Radar',
  streak: 'Habit-Serien',
  school: 'Schule',
  exams: 'Prüfungen',
  homework: 'Hausaufgaben',
  plan: 'Stundenplan',
  timer: 'Fokus',
  learning: 'Lernzeit',
  reading: 'Jahresleseziel',
  books: 'Aktuelle Bücher',
  pins: 'Angeheftete Notizen',
  stars: 'Favoriten',
  calendar: 'Kalender',
  week: 'Wochenübersicht',
}
export type Widget = keyof typeof labels
const box = z
  .object({
    x: z.number().int().min(0).max(11),
    y: z.number().int().min(0).max(1000),
    w: z.number().int().min(2).max(12),
    h: z.number().int().min(3).max(20),
  })
  .strict()
export type Box = z.infer<typeof box>
const card = z
  .object({
    id: z.enum(Object.keys(labels) as Widget[]),
    size: z.enum(['Klein', 'Mittel', 'Groß']),
    pinned: z.boolean(),
    instance: z.string().min(1).optional(),
    visible: z.boolean().optional(),
    linked:z.uuid().optional(), snapshot:analysis.optional(),
    settings: options.optional(),
    grid: z
      .object({
        desktop: box.optional(),
        tablet: box.optional(),
        phone: box.optional(),
      })
      .strict()
      .optional(),
  })
  .strict().refine(c=>c.id==="analysis"?!!c.linked!==!!c.snapshot:!c.linked&&!c.snapshot)
export type Card = z.infer<typeof card>
export function widget(id: Widget): Card {
  return {
    id,
    size: ['tasks', 'timer', 'year'].includes(id) ? 'Groß' : 'Mittel',
    pinned: false,
  }
}
export const standard: Card[] = (
  [
    'tasks',
    'sport',
    'year',
    'radar',
    'today',
    'reading',
    'school',
    'score',
  ] as Widget[]
).map(widget)
const appointment = z
  .object({
    id: z.string().uuid(),
    title: z.string().trim().min(1),
    date: z.iso.date(),
    end: z.iso.date(),
    time: z.iso.time({ precision: -1 }).optional(),
    repeat: z.enum([
      'once',
      'daily',
      'weekly',
      'biweekly',
      'monthly',
      'yearly',
    ]),
    category: z.string(),
    training: z.boolean(),
    priority: z.enum(['low', 'medium', 'high']),
    revision: z.number().int().positive(),
    updatedAt: z.iso.datetime(),
    deletedAt: z.iso.datetime().optional(),
  })
  .strict()
  .refine((e) => e.end >= e.date)
export type Appointment = z.infer<typeof appointment>
const journal = z
  .object({
    goals: z
      .array(
        z
          .object({
            id: z.string().uuid(),
            text: z.string().min(1),
            done: z.boolean(),
          })
          .strict(),
      )
      .refine((a) => unique(a.map((v) => v.id)))
      .optional(),
    goal: z.string(),
    notes: z.string(),
    good: z.string(),
    improve: z.string(),
    next: z.string(),
  })
  .strict()
export type Journal = z.infer<typeof journal>
const minute = z.iso.time({ precision: -1 })
const timestamp = z.number().int().min(0).max(8640000000000000)
export const kinds = ['task', 'habit', 'exam', 'event', 'focus'] as const
const rule = z
  .object({
    kind: z.enum(['task', 'habit', 'exam', 'event']),
    id: z.string().min(1),
    since: timestamp,
    offsets: z
      .array(
        z.union([
          z.literal(0),
          z.literal(5),
          z.literal(10),
          z.literal(15),
          z.literal(30),
          z.literal(60),
          z.literal(1440),
          z.literal(10080),
        ]),
      )
      .refine((a) => new Set(a).size === a.length),
    clock: minute,
    custom: z.iso.datetime({ local: true, precision: -1 }).optional(),
  })
  .strict()
export type Rule = z.infer<typeof rule>
const notice = z
  .object({
    read: z.boolean().optional(),
    removed: z.boolean().optional(),
    sent: timestamp.optional(),
    snooze: timestamp.optional(),
  })
  .strict()
export type Notice = z.infer<typeof notice>
const prefs = z
  .object({
    muted: areas,
    blocked: z.array(z.enum(kinds)).refine(unique),
    sound: z.boolean(),
    browser: z.boolean(),
    pause: z.boolean(),
    from: minute.optional(),
    until: minute.optional(),
  })
  .strict()
export type Prefs = z.infer<typeof prefs>
export const initialPrefs: Prefs = {
  muted: [],
  blocked: [],
  sound: false,
  browser: false,
  pause: true,
}
const focus = z
  .object({
    id: z.string().uuid(),
    subjectId: z.string(),
    taskId: z.string().optional(),
    occurrence: z.iso.date().optional(),
    running: z.boolean(),
    startedAt: z.iso.datetime().optional(),
    accumulatedSeconds: z.number().int().nonnegative(),
    mode: z.enum(['pomodoro', 'deep', 'custom', 'stopwatch']),
    focusMinutes: z.number().int().min(1).max(1440).optional(),
    breakMinutes: z.number().int().min(0).max(1440).optional(),
    topic: z.string().optional(),
    note: z.string().optional(),
    ending: z.boolean().optional(),
    endedAt: z.iso.datetime().optional(),
  })
  .strict()
  .refine(
    (t) =>
      (!t.running || !!t.startedAt) && (!t.endedAt || (t.ending && !t.running)),
  )
export type Focus = z.infer<typeof focus>
const session = z
  .object({
    id: z.string().uuid(),
    finishedAt: z.iso.datetime(),
    seconds: z.number().int().positive(),
    rest: z.number().int().nonnegative(),
    note: z.string(),
    topic: z.string(),
    taskId: z.string().optional(),
    subjectId: z.string().optional(),
  })
  .strict()
export const spaceSchema = z
  .object({
    analytics:analytics.optional(),
    trackers: trackers.optional(),
    assignments: z
      .array(
        z
          .object({ id: z.string(), created: z.string(), date: z.iso.date() })
          .strict(),
      )
      .refine((a) =>
        unique(a.map((x) => JSON.stringify([x.id, x.created, x.date]))),
      )
      .optional(),
    habitDays: z
      .array(
        z
          .object({
            id: z.string().min(1),
            created: z.string(),
            date: z.iso.date(),
            count: z.number().int().min(0).max(99999),
            changedAt: z.iso.datetime(),
          })
          .strict(),
      )
      .refine((a) =>
        unique(a.map((d) => JSON.stringify([d.id, d.created, d.date]))),
      )
      .optional(),
    rules: z
      .array(rule)
      .refine((a) => unique(a.map((r) => r.kind + ':' + r.id)))
      .optional(),
    notices: z.record(z.string(), notice).optional(),
    alerts: prefs.optional(),
    focus: focus.optional(),
    sessions: z
      .array(session)
      .refine((a) => unique(a.map((r) => r.id)))
      .optional(),
    layout: z
      .array(card)
      .refine((a) => unique(a.map((c) => c.instance ?? c.id)))
      .optional(),
    calendarView: z.enum(['Monat', 'Woche', 'Tag', 'Agenda']).optional(),
    density: z.enum(['Kompakt', 'Standard', 'Großzügig']).optional(),
    collapsed: z.boolean().optional(),
    theme: z.enum(themes).optional(),
    mode: z.enum(['System', 'Hell', 'Dunkel']).optional(),
    onboarded: z.boolean().optional(),
    stars: z.array(z.string()).refine(unique).optional(),
    events: z
      .array(appointment)
      .refine((a) => unique(a.map((e) => e.id)))
      .optional(),
    weeks: z.record(z.iso.date(), journal).optional(),
    timetableMode: z.enum(['weekly', 'alternating']).optional(),
    weekAnchor: z.iso.date().optional(),
    order: areas,
    hidden: areas,
    favorites: areas,
    actions: z.array(z.enum(actionIds)).max(4).refine(unique),
    notes: z.array(note).refine((a) => unique(a.map((n) => n.id))),
    revision: z.number().int().nonnegative(),
  })
  .strict()
export const ownerSchema = z.union([z.literal('guest'), z.string().uuid()])
export type Space = z.infer<typeof spaceSchema> & {
  plans?: import('./storage/schema.ts').PlanVersion[]
  removed?: import('./storage/schema.ts').Removed[]
}
export type Note = z.infer<typeof note>
export const defaultOrder: Area[] = [
  'tasks',
  'calendar',
  'notes',
  'habits',
  'school',
  'sport',
  'reading',
  'tracker',
  'statistics',
]
export function defaults(): Space {
  return {
    order: [...defaultOrder],
    hidden: [],
    favorites: [],
    actions: ['task', 'training', 'note'],
    notes: [],
    revision: 0,
  }
}
export function ordered(space: Space) {
  const order =
    space.order.join() === areaIds.join() ? defaultOrder : space.order
  const visibleOrder = [...order]
  if (!visibleOrder.includes('tracker'))
    visibleOrder.splice(
      visibleOrder.indexOf('statistics') < 0
        ? visibleOrder.length
        : visibleOrder.indexOf('statistics'),
      0,
      'tracker',
    )
  return [...new Set([...visibleOrder, ...areaIds])].sort(
    (a, b) =>
      Number(space.favorites.includes(b)) - Number(space.favorites.includes(a)),
  )
}
export function move<T>(items: T[], index: number, delta: number) {
  const result = [...items]
  const to = index + delta
  if (index >= 0 && index < items.length && to >= 0 && to < items.length)
    result.splice(to, 0, ...result.splice(index, 1))
  return result
}
export function toggle<T>(items: T[], id: T) {
  return items.includes(id) ? items.filter((v) => v !== id) : [...items, id]
}
