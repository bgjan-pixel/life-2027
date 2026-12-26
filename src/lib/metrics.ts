import type { Source } from './planner.ts'
import type { Space } from './personal.ts'
import { dailyScore } from './score.ts'
import { addDays, fromDateKey, toDateKey, getTodayKey } from './date.ts'
import { getPeriodRange, shiftPeriod, type DateRange } from './statistics.ts'
import {
  type Tracker,
  type Goal,
  type Measurement,
  type SourceId,
  sources,
  definition,
  sourceDefaults,
} from './trackerModel.ts'

export interface MeasurementProvider {
  read(range: DateRange): Promise<readonly Measurement[]>
}
export function sleepMinutes(date: string, bed: string, wake: string) {
  const end = fromDateKey(date),
    start = addDays(end, bed > wake ? -1 : 0)
  const apply = (d: Date, time: string) => {
    const [h, m] = time.split(':').map(Number)
    d.setHours(h, m, 0, 0)
    if (d.getHours() !== h || d.getMinutes() !== m)
      throw Error('Diese Ortszeit existiert nicht.')
  }
  apply(end, wake)
  apply(start, bed)
  const minutes = (+end - +start) / 60000
  if (!(minutes > 0)) throw Error('Schlafzeiten prüfen.')
  return minutes
}
export function withMeasurement(
  t: Tracker,
  e: Measurement,
  today = getTodayKey(),
) {
  if (t.source !== 'manual' || t.archived || e.date > today)
    throw Error('Nur tatsächliche Messwerte bis heute eintragen.')
  if (
    t.special !== 'normal' &&
    t.entries.some((v) => v.id !== e.id && v.date === e.date)
  )
    throw Error('Tageswert vorhanden. Bitte im Verlauf bearbeiten.')
  return definition.parse({
    ...t,
    entries: [...t.entries.filter((v) => v.id !== e.id), e],
  })
}
export function aggregate(
  values: number[],
  method: Tracker['method'],
): number | null {
  if (!values.length) return null
  if (method === 'last') return values.at(-1)!
  if (method === 'min' || method === 'max')
    return values.reduce((a, b) => Math[method](a, b))
  const sum = values.reduce((a, b) => a + b, 0)
  return method === 'sum' ? sum : sum / values.length
}
export function days(range: DateRange) {
  const dates: string[] = []
  if (!range.start || !range.end) return dates
  const end = fromDateKey(range.end)
  for (let d = fromDateKey(range.start); d <= end; d = addDays(d, 1))
    dates.push(toDateKey(d))
  return dates
}
export function targetAt(t: Pick<Tracker, 'targets'>, date: string) {
  return t.targets
    .filter((g) => g.from <= date)
    .sort((a, b) => b.from.localeCompare(a.from))[0] as Goal | undefined
}
export function meets(g: Goal, v: number) {
  const eps = 1e-9
  return g.type === 'max'
    ? v <= g.value + eps
    : g.type === 'min'
      ? v >= g.value - eps
      : g.type === 'range'
        ? v >= g.value - eps && v <= g.upper + eps
        : g.type === 'exact' && Math.abs(v - g.value) < eps
}
export type Metric = Pick<
  Tracker,
  'source' | 'filter' | 'method' | 'entries' | 'targets'
>
export function metric(source: SourceId): Metric {
  return { ...sourceDefaults(source), entries: [], targets: [] }
}
export function series(
  t: Metric,
  data: Source,
  s: Space,
  r: DateRange,
  today = getTodayKey(),
  sparse = false,
) {
  const map = new Map<string, number[]>(),
    seen = new Set<string>()
  function add(date: string, id: string, value?: number) {
    if (
      date < r.start ||
      date > r.end ||
      date > today ||
      value === undefined ||
      seen.has(id)
    )
      return
    seen.add(id)
    if (!map.has(date)) map.set(date, [])
    map.get(date)!.push(value)
  }
  const src = t.source
  switch (src) {
    case 'manual':
      for (const e of [...t.entries].sort(
        (a, b) =>
          a.created.localeCompare(b.created) || a.id.localeCompare(b.id),
      ))
        add(e.date, e.id, e.value)
      break
    case 'sport':
    case 'workouts':
      for (const v of data.sportActivities)
        if (!t.filter || t.filter === v.categoryId)
          add(v.date, v.id, src === 'sport' ? v.durationMinutes : 1)
      break
    case 'study':
    case 'lessons':
      for (const v of data.school.learningSessions)
        if (!t.filter || t.filter === v.subjectId)
          add(v.date, v.id, src === 'study' ? v.durationMinutes : 1)
      break
    case 'focus':
      for (const v of s.sessions ?? [])
        add(toDateKey(new Date(v.finishedAt)), v.id, v.seconds / 60)
      break
    case 'books':
      for (const b of data.reading.books)
        if (b.status === 'read' && b.completionDate)
          add(b.completionDate, b.id, 1)
      break
    case 'pages':
      for (const b of data.reading.books) {
        const rows = [...b.progressHistory].sort((a, b) =>
          a.date.localeCompare(b.date),
        )
        for (let i = 1; i < rows.length; i++) {
          const a = rows[i - 1],
            v = rows[i]
          if (
            toDateKey(addDays(fromDateKey(a.date), 1)) === v.date &&
            v.page >= a.page
          )
            add(v.date, JSON.stringify([b.id, v.id]), v.page - a.page)
        }
      }
      break
    default:
      // Avoid scanning every one-off task for each day in a long range.
      const recurring: Source['tasks'] = []
      const once = new Map<string, Source['tasks']>()
      if (!s.plans?.length) {
        for (const t of data.tasks) {
          if (t.recurrence.type !== 'once') recurring.push(t)
          else {
            if (!once.has(t.dueDate)) once.set(t.dueDate, [])
            once.get(t.dueDate)!.push(t)
          }
        }
      }
      for (const date of days(r)) {
        if (date > today) continue
        const selected = s.plans?.length
          ? data
          : {
              habits: data.habits,
              tasks: [...recurring, ...(once.get(date) ?? [])],
            }
        const result = dailyScore(selected, s, date, today)
        const group = src.startsWith('tasks') ? result.task : result.habit
        const value =
          src === 'score'
            ? result.value
            : src.endsWith('Rate')
              ? group.planned
                ? (100 * group.done) / group.planned
                : null
              : src.endsWith('Plan')
                ? group.planned
                : group.done
        if (value !== null) add(date, date, value)
      }
  }
  return (sparse ? [...map.keys()].sort() : days(r)).map((date) => {
    const goal = targetAt(t, date)
    return {
      date,
      value: aggregate(map.get(date) ?? [], t.method),
      target:
        goal && goal.period === 'day' && goal.type !== 'none'
          ? goal.value
          : null,
      upper:
        goal?.type === 'range' && goal.period === 'day' ? goal.upper : null,
    }
  })
}
export type Points = ReturnType<typeof series>
export function summarize(rows: Points, t: Metric) {
  const numbers = rows.flatMap((r) => (r.value === null ? [] : [r.value]))
  const groups = new Map<string, { g: Goal; values: number[] }>()
  for (const row of rows) {
    const g = targetAt(t, row.date)
    if (!g || g.type === 'none' || row.value === null) continue
    const key =
      g.from +
      '/' +
      getPeriodRange(
        g.period === 'day' ? 'today' : g.period,
        fromDateKey(row.date),
      ).start
    if (!groups.has(key)) groups.set(key, { g, values: [] })
    groups.get(key)!.values.push(row.value)
  }
  const hits = [...groups.values()].filter(({ g, values }) =>
    meets(g, aggregate(values, t.method === 'last' ? 'mean' : t.method)!),
  ).length
  return {
    days: numbers.length,
    mean: aggregate(numbers, 'mean'),
    sum: aggregate(numbers, 'sum'),
    min: aggregate(numbers, 'min'),
    max: aggregate(numbers, 'max'),
    rate: groups.size ? (100 * hits) / groups.size : null,
  }
}
export function previous(
  r: DateRange,
  period: 'week' | 'month' | 'year' | 'custom',
) {
  const start = fromDateKey(r.start)
  return period === 'custom'
    ? {
        start: toDateKey(addDays(start, -days(r).length)),
        end: toDateKey(addDays(start, -1)),
      }
    : getPeriodRange(period, shiftPeriod(period, start, -1))
}
export function weekSummary(
  data: Source,
  s: Space,
  day: string,
  today = getTodayKey(),
) {
  const r = getPeriodRange('week', fromDateKey(day))
  const scores = days(r)
    .filter((d) => d <= today)
    .map((d) => dailyScore(data, s, d, today))
  const prior = previous(r, 'week')
  const stats = (t: Metric, range = r) =>
    summarize(series(t, data, s, range, today), t)
  const scoreBefore = stats(metric('score'), prior).mean
  const records = (t: Metric) => {
    const dense = ['score', 'tasks', 'habits'].some((k) =>
      t.source.startsWith(k),
    )
    const start = dense
      ? [
          ...data.tasks.map((x) => x.dueDate),
          ...data.habits.map((x) => x.startDate),
          ...(s.plans ?? []).flatMap((p) => [
            ...p.habits.map((h) => h.startDate),
            ...p.tasks.map((t) => t.dueDate),
          ]),
        ].sort()[0]
      : '0001-01-01'
    if (!start || start >= r.start) return null
    const history = summarize(
      series(t, data, s, { start, end: prior.end }, today, true),
      t,
    )
    const current = stats(t)
    return {
      high:
        current.max !== null &&
        history.max !== null &&
        current.max > history.max
          ? current.max
          : null,
      low:
        current.min !== null &&
        history.min !== null &&
        current.min < history.min
          ? current.min
          : null,
    }
  }
  return {
    week: r.start,
    previousMean: scoreBefore,
    selected: (s.analytics?.cards ?? []).flatMap((key) => {
      const t = key.startsWith('t:')
        ? s.trackers?.find(
            (x) => x.id === key.slice(2) && x.recap && !x.archived,
          )
        : Object.hasOwn(sources, key) && key !== 'manual'
          ? metric(key as SourceId)
          : undefined
      return t
        ? [{ key, ...stats(t), previous: stats(t, prior), records: records(t) }]
        : []
    }),
    revision: s.revision,
    scores,
    mean: aggregate(
      scores.flatMap((v) => (v.value === null ? [] : [v.value])),
      'mean',
    ),
    tasks: scores.reduce((a, b) => a + b.task.done, 0),
    habits: scores.reduce((a, b) => a + b.habit.done, 0),
    sport: stats(metric('sport')).sum,
    study: stats(metric('study')).sum,
    trackers: (s.trackers ?? [])
      .filter((t) => t.recap && !t.archived)
      .map((t) => ({
        id: t.id,
        type: t.special,
        previous: stats(t, prior),
        records: records(t),
        ...stats(t),
      })),
  }
}
