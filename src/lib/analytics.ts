import { z } from 'zod'
import { addDays, fromDateKey, getTodayKey, toDateKey } from './date.ts'
import { getPeriodRange, shiftPeriod, type DateRange } from './statistics.ts'
import { sources, sourceDefaults, type SourceId } from './trackerModel.ts'
import { metric, series, summarize, type Metric } from './metrics.ts'
import type { Source } from './planner.ts'
import type { Space } from './personal.ts'

export const presets = {
  today: 'Heute',
  yesterday: 'Gestern',
  week: 'Diese Woche',
  lastWeek: 'Letzte Woche',
  month: 'Dieser Monat',
  lastMonth: 'Letzter Monat',
  year: 'Dieses Jahr',
  lastYear: 'Letztes Jahr',
  days7: 'Letzte 7 Tage',
  days30: 'Letzte 30 Tage',
  days90: 'Letzte 90 Tage',
  quarter: 'Quartal',
  custom: 'Eigener Zeitraum',
}
export type Rule = keyof typeof presets
export const charts = {
  line: 'Linie',
  bar: 'Balken',
  area: 'Fläche',
  number: 'Einzelwert',
  progress: 'Fortschrittsbalken',
  ring: 'Fortschrittsring',
  heat: 'Kalender-Heatmap',
}
const dates = z
  .object({ start: z.iso.date(), end: z.iso.date() })
  .strict()
  .refine(valid)
export function valid(r: DateRange) {
  return (
    r.start >= '1000-01-01' &&
    r.end <= '9999-12-31' &&
    r.start <= r.end &&
    Date.parse(r.end) - Date.parse(r.start) < 3660 * 86400000
  )
}
const key = z
  .string()
  .refine((k) =>
    k.startsWith('t:')
      ? z.uuid().safeParse(k.slice(2)).success
      : k !== 'manual' && Object.hasOwn(sources, k),
  )
const line = z
  .object({
    key,
    color: z.string().regex(/^#[0-9a-f]{6}$/i),
    show: z.boolean(),
  })
  .strict()
export const analysis = z
  .object({
    id: z.uuid(),
    name: z.string().trim().min(1).max(80),
    lines: z
      .array(line)
      .min(1)
      .max(5)
      .refine((a) => new Set(a.map((l) => l.key)).size === a.length),
    chart: z.enum(Object.keys(charts) as (keyof typeof charts)[]),
    rule: z.enum(Object.keys(presets) as Rule[]),
    fixed: dates.optional(),
    against: dates.optional(),
    mean: z.boolean(),
    target: z.boolean(),
    labels: z.boolean(),
    compare: z.boolean(),
    stat: z.enum(['auto', 'mean', 'max', 'min', 'rate']),
  })
  .strict()
  .refine((a) => a.rule !== 'custom' || !!a.fixed)
export const analytics = z
  .object({
    cards: z
      .array(key)
      .refine((a) => new Set(a).size === a.length)
      .optional(),
    saved: z
      .array(analysis)
      .refine((a) => new Set(a.map((x) => x.id)).size === a.length),
  })
  .strict()
export type Analysis = z.infer<typeof analysis>
export const palette = ['#9470bc', '#35867c', '#bf6784', '#5878ba', '#ab732e']
export function initial(
  keys = ['score', 'study'],
  id: string = crypto.randomUUID(),
): Analysis {
  return {
    id,
    name: '',
    lines: keys.map((key, i) => ({ key, color: palette[i], show: true })),
    chart: 'line',
    rule: 'month',
    mean: false,
    target: true,
    labels: false,
    compare: true,
    stat: 'auto',
  }
}
export function calendarPeriod(rule: Rule) {
  switch (rule) {
    case 'lastMonth':
      return 'month'
    case 'lastWeek':
      return 'week'
    case 'lastYear':
      return 'year'
    case 'yesterday':
      return 'today'
    case 'days7':
    case 'days30':
    case 'days90':
      return 'custom'
    default:
      return rule
  }
}
export function resolve(
  rule: Rule,
  today = getTodayKey(),
  fixed?: DateRange,
  offset = 0,
): DateRange {
  const d = fromDateKey(today)
  if (rule === 'custom' || rule.startsWith('days')) {
    const r =
      rule === 'custom'
        ? fixed!
        : {
            start: toDateKey(addDays(d, 1 - Number(rule.slice(4)))),
            end: today,
          }
    if (!valid(r)) throw Error('Zeitraum prüfen')
    const delta =
      offset * (1 + (Date.parse(r.end) - Date.parse(r.start)) / 86400000)
    return {
      start: toDateKey(addDays(fromDateKey(r.start), delta)),
      end: toDateKey(addDays(fromDateKey(r.end), delta)),
    }
  }
  const period = calendarPeriod(rule)
  return getPeriodRange(
    period,
    shiftPeriod(
      period,
      d,
      offset - Number(rule.startsWith('last') || rule === 'yesterday'),
    ),
  )
}
// Calendar comparisons only include the elapsed part of a running period.
export function comparisonRange(rule: Rule, today: string, range: DateRange) {
  const previous = resolve(rule, today, range, -1)
  if (
    calendarPeriod(rule) === 'custom' ||
    today < range.start ||
    today >= range.end
  )
    return previous
  const elapsed = (Date.parse(today) - Date.parse(range.start)) / 86400000
  const end = toDateKey(addDays(fromDateKey(previous.start), elapsed))
  return { ...previous, end: end < previous.end ? end : previous.end }
}
export function delta(a: number | null, b: number | null) {
  const change = a === null || b === null ? null : a - b
  return {
    change,
    percent: change === null || !b ? null : (100 * change) / Math.abs(b),
  }
}
export function stateOf(date: string, value: number | null, today: string) {
  return date > today
    ? 'future'
    : value === null
      ? 'missing'
      : value === 0
        ? 'zero'
        : 'value'
}
export type Item = {
  key: string
  name: string
  unit: string
  t: Metric
  archived?: boolean
}
export function catalog(s: Space): Item[] {
  const map: Record<string, string> = {
    sport: 'sport',
    workouts: 'sport',
    study: 'school',
    lessons: 'school',
    pages: 'reading',
    books: 'reading',
  }
  const allowed = (key: string) =>
    !s.hidden.some(
      (id) =>
        id ===
        (map[key] ??
          (key.startsWith('habits')
            ? 'habits'
            : key.startsWith('tasks')
              ? 'tasks'
              : '')),
    )
  const base = (Object.keys(sources) as SourceId[])
    .filter((k) => k !== 'manual' && allowed(k))
    .map((key) => ({
      key,
      name: sources[key],
      unit: sourceDefaults(key).unit,
      t: metric(key),
    }))
  return [
    ...base,
    ...(s.hidden.includes('tracker')
      ? []
      : (s.trackers ?? [])
          .filter((t) => allowed(t.source))
          .map((t) => ({
            key: 't:' + t.id,
            name: t.name + (t.archived ? ' (Archiv)' : ''),
            unit: t.unit,
            t,
            archived: t.archived || !t.visible,
          }))),
  ]
}
export function overview(s: Space) {
  return (
    s.analytics?.cards ?? [
      'score',
      'tasks',
      'habitsRate',
      'sport',
      'study',
      'books',
      ...(s.trackers ?? [])
        .filter((t) => t.special !== 'normal' && !t.archived && t.visible)
        .map((t) => 't:' + t.id),
    ]
  )
}
// Cache only for the lifetime of the immutable profile and its current sources.
const cache = new WeakMap<Space, Map<string, ReturnType<typeof calculate>>>()
function calculate(
  item: Item,
  data: Source,
  s: Space,
  r: DateRange,
  today: string,
) {
  const rows = series(item.t, data, s, r, today)
  return { rows, ...summarize(rows, item.t) }
}
const owners = new WeakMap<Space, Source>()
export function report(
  item: Item,
  data: Source,
  s: Space,
  r: DateRange,
  today = getTodayKey(),
) {
  if (owners.get(s) !== data) {
    owners.set(s, data)
    cache.set(s, new Map())
  }
  const bucket = cache.get(s)!
  const key = JSON.stringify([
    item.key,
    r.start,
    r.end,
    today,
    new Date().getTimezoneOffset(),
    Intl.DateTimeFormat().resolvedOptions().timeZone,
  ])
  if (!bucket.has(key)) {
    if (bucket.size >= 96) bucket.delete(bucket.keys().next().value!)
    bucket.set(key, calculate(item, data, s, r, today))
  }
  return bucket.get(key)!
}
export function measure(
  item: Item,
  a: ReturnType<typeof calculate>,
  stat: Analysis['stat'],
) {
  if (stat !== 'auto') return a[stat]
  return item.t.method === 'sum' ? a.sum : a.mean
}

export function fmt(v: number | null) {
  return v === null
    ? '–'
    : v.toLocaleString('de-DE', { maximumFractionDigits: 2 })
}
