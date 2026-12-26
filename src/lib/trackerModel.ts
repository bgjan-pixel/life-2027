import { z } from 'zod'
export const sources = {
  manual: 'Manuell',
  sport: 'Sportzeit',
  workouts: 'Trainingseinheiten',
  study: 'Lernzeit',
  lessons: 'Lerneinheiten',
  books: 'Gelesene Bücher',
  pages: 'Gelesene Seiten',
  focus: 'Fokuszeit',
  tasks: 'Erledigte Aufgaben',
  tasksPlan: 'Geplante Aufgaben',
  tasksRate: 'Aufgabenquote',
  habits: 'Erledigte Habits',
  habitsPlan: 'Geplante Habits',
  habitsRate: 'Habitquote',
  score: 'Daily Score',
}
export type SourceId = keyof typeof sources
export const kinds = {
  integer: 'Ganzzahl',
  decimal: 'Dezimalzahl',
  duration: 'Zeitdauer',
  scale: 'Bewertung',
  boolean: 'Ja / Nein',
  custom: 'Eigene numerische Einheit',
}
export const methods = {
  sum: 'Summe',
  mean: 'Durchschnitt',
  last: 'Letzter Wert',
  min: 'Minimum',
  max: 'Maximum',
}
export const goals = {
  none: 'Kein Ziel',
  min: 'Mindestziel',
  max: 'Maximalziel',
  exact: 'Exakt',
  range: 'Zielbereich',
}
export const periods = { day: 'Tag', week: 'Woche', month: 'Monat' }
export const forms = {
  value: 'Einzelwert',
  line: 'Linie',
  bar: 'Balken',
  progress: 'Fortschritt',
  ring: 'Ring',
}
export const options = z
  .object({
    title: z.string().max(60).optional(),
    tracker: z.string().uuid().optional(),
    period: z.enum(['today', 'week', 'month', 'year', 'custom']).optional(),
    start: z.iso.date().optional(),
    end: z.iso.date().optional(),
    form: z.enum(Object.keys(forms) as (keyof typeof forms)[]).optional(),
    average: z.boolean().optional(),
    total: z.boolean().optional(),
    daily: z.boolean().optional(),
    target: z.boolean().optional(),
    quick: z.boolean().optional(),
  })
  .strict()
export const goalSchema = z
  .object({
    from: z.iso.date(),
    type: z.enum(Object.keys(goals) as (keyof typeof goals)[]),
    period: z.enum(Object.keys(periods) as (keyof typeof periods)[]),
    value: z.number(),
    upper: z.number(),
  })
  .strict()
  .refine((g) => g.type !== 'range' || g.upper >= g.value)
export type Goal = z.infer<typeof goalSchema>
export const measurement = z
  .object({
    id: z.string().uuid(),
    date: z.iso.date(),
    value: z.number(),
    note: z.string(),
    quality: z.number().int().min(1).max(5).optional(),
    bed: z.iso.time({ precision: -1 }).optional(),
    wake: z.iso.time({ precision: -1 }).optional(),
    created: z.iso.datetime(),
    changed: z.iso.datetime(),
    zone: z.string(),
  })
  .strict()
export type Measurement = z.infer<typeof measurement>
export const definition = z
  .object({
    version: z.literal(1),
    id: z.string().uuid(),
    name: z.string().trim().min(1).max(100),
    description: z.string(),
    icon: z.string(),
    color: z.string().regex(/^#[0-9a-f]{6}$/i),
    source: z.enum(Object.keys(sources) as (keyof typeof sources)[]),
    filter: z.string(),
    kind: z.enum(Object.keys(kinds) as (keyof typeof kinds)[]),
    unit: z.string().trim().min(1),
    frequency: z.enum(Object.keys(periods) as (keyof typeof periods)[]),
    method: z.enum(Object.keys(methods) as (keyof typeof methods)[]),
    low: z.number(),
    high: z.number(),
    special: z.enum(['sleep', 'screen', 'normal']),
    visible: z.boolean(),
    archived: z.boolean(),
    recap: z.boolean(),
    targets: z.array(goalSchema),
    entries: z.array(measurement),
  })
  .strict()
  .refine((t) => {
    if (
      t.source !== 'manual' &&
      (t.kind !== sourceDefaults(t.source).kind ||
        t.unit !== sourceDefaults(t.source).unit)
    )
      return false
    if (
      t.kind === 'duration' &&
      t.targets.some((g) => g.type !== 'none' && g.value < 0)
    )
      return false
    if (t.low >= t.high || (t.source !== 'manual' && t.entries.length))
      return false
    if (
      t.special !== 'normal' &&
      (t.kind !== 'duration' || t.source !== 'manual' || t.method !== 'last')
    )
      return false
    if (new Set(t.targets.map((g) => g.from)).size !== t.targets.length)
      return false
    if (
      t.special !== 'normal' &&
      new Set(t.entries.map((e) => e.date)).size !== t.entries.length
    )
      return false
    return (
      new Set(t.entries.map((e) => e.id)).size === t.entries.length &&
      t.entries.every((e) =>
        t.kind === 'duration'
          ? e.value >= 0 && Number.isSafeInteger(e.value)
          : t.kind === 'integer'
            ? Number.isSafeInteger(e.value)
            : t.kind === 'boolean'
              ? [0, 1].includes(e.value)
              : t.kind === 'scale'
                ? e.value >= t.low && e.value <= t.high
                : true,
      )
    )
  })
export type Tracker = z.infer<typeof definition>
export const trackers = z
  .array(definition)
  .refine((a) => new Set(a.map((t) => t.id)).size === a.length)
export function sourceDefaults(
  source: SourceId,
): Pick<Tracker, 'source' | 'kind' | 'unit' | 'method' | 'filter'> {
  const duration = ['sport', 'study', 'focus'].includes(source),
    rate = source.endsWith('Rate') || source === 'score'
  return {
    source,
    kind: duration ? 'duration' : rate ? 'decimal' : 'integer',
    unit: duration
      ? 'Minuten'
      : rate
        ? '%'
        : source === 'pages'
          ? 'Seiten'
          : 'Anzahl',
    method: rate ? 'mean' : 'sum',
    filter: '',
  }
}
export const templates: Record<string, Partial<Tracker>> = {
  Schlafdauer: {
    kind: 'duration',
    special: 'sleep',
    method: 'last',
    icon: 'Moon',
  },
  Bildschirmzeit: {
    kind: 'duration',
    special: 'screen',
    method: 'last',
    icon: 'Monitor',
  },
  Sportzeit: sourceDefaults('sport'),
  Lernzeit: sourceDefaults('study'),
  Schritte: { unit: 'Schritte' },
  Wasserverbrauch: { kind: 'decimal', unit: 'Liter' },
  'Gelesene Seiten': sourceDefaults('pages'),
  Lesezeit: { kind: 'duration' },
  Meditation: { kind: 'duration' },
  Stimmung: { kind: 'scale', method: 'mean', unit: 'Punkte' },
  Energielevel: { kind: 'scale', method: 'last', unit: 'Punkte' },
  Fokuszeit: sourceDefaults('focus'),
  'Eigener Tracker': {},
}
export function createTracker(label: string): Tracker {
  const t: Tracker = {
    version: 1,
    id: crypto.randomUUID(),
    name: label === 'Eigener Tracker' ? '' : label,
    description: '',
    icon: 'Sparkles',
    color: '#AA96C1',
    ...sourceDefaults('manual'),
    frequency: 'day',
    low: 1,
    high: 10,
    visible: true,
    recap: true,
    archived: false,
    targets: [],
    entries: [],
    special: 'normal',
    ...templates[label],
  }
  if (t.kind === 'duration') t.unit = 'Minuten'
  return t
}
