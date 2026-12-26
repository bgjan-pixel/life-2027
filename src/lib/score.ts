import type { Source } from './planner.ts'
import type { Space } from './personal.ts'
import type { PlanVersion } from './storage/schema.ts'
import { getScheduledDates } from './taskRecurrence.ts'
import { getTodayKey, fromDateKey } from './date.ts'
import { frequencyForDate } from './frequency.ts'

type Data = Pick<Source, 'tasks' | 'habits'>
const key = (row: { id: string; createdAt: string }) =>
  JSON.stringify([row.id, row.createdAt])
// Only superseded plans. Same-day edits never replace the first pre-change version.
export function preservePlan(
  before: Data,
  after: Data,
  s: Space,
  until = getTodayKey(),
): Space {
  if (before.tasks === after.tasks && before.habits === after.habits) return s
  const plans = [...(s.plans ?? [])]
  const old = plans.find((p) => p.until === until)
  const tasks = [...(old?.tasks ?? [])],
    habits = [...(old?.habits ?? [])]
  for (const {
    id,
    title,
    createdAt,
    dueDate,
    recurrence,
    completionHistory,
  } of before.tasks) {
    const next = after.tasks.find(
      (t) => t.id === id && t.createdAt === createdAt,
    )
    if (
      next &&
      next.dueDate === dueDate &&
      JSON.stringify(next.recurrence) === JSON.stringify(recurrence)
    )
      continue
    if (!tasks.some((t) => t.id === id && t.createdAt === createdAt))
      tasks.push({
        id,
        title,
        createdAt,
        dueDate,
        recurrence,
        completionHistory,
      })
  }
  for (const {
    id,
    name,
    createdAt,
    startDate,
    isArchived,
    frequencyHistory,
    entries,
  } of before.habits) {
    const next = after.habits.find(
      (h) => h.id === id && h.createdAt === createdAt,
    )
    if (
      next &&
      next.startDate === startDate &&
      next.isArchived === isArchived &&
      JSON.stringify(next.frequencyHistory) === JSON.stringify(frequencyHistory)
    )
      continue
    if (!habits.some((h) => h.id === id && h.createdAt === createdAt))
      habits.push({
        id,
        name,
        createdAt,
        startDate,
        isArchived,
        frequencyHistory,
        entries,
      })
  }
  if (!tasks.length && !habits.length) return s
  return {
    ...s,
    plans: [...plans.filter((p) => p !== old), { until, tasks, habits }].sort(
      (a, b) => a.until.localeCompare(b.until),
    ),
  }
}
export type Activity = {
  id: string
  kind: 'task' | 'habit'
  title: string
  done: boolean
}
export function dailyScore(
  data: Data,
  s: Space,
  date: string,
  today = getTodayKey(),
) {
  const items: Activity[] = []
  const tasks = new Map<string, PlanVersion['tasks'][number]>(
    data.tasks.map((t) => [key(t), t]),
  )
  const liveTasks = new Map(tasks)
  const habits = new Map<string, PlanVersion['habits'][number]>(
    data.habits.map((h) => [key(h), h]),
  )
  for (const v of [...(s.plans ?? [])].reverse())
    if (date < v.until) {
      for (const t of v.tasks) tasks.set(key(t), t)
      for (const h of v.habits) habits.set(key(h), h)
    }
  for (const [id, t] of tasks) {
    if (!getScheduledDates(t, date, date).length) continue
    const live = liveTasks.get(id)
    const history =
      live?.completionHistory ??
      s.plans
        ?.slice()
        .reverse()
        .find((v) => v.tasks.some((x) => key(x) === id) && v.until > date)
        ?.tasks.find((x) => key(x) === id)?.completionHistory ??
      t.completionHistory
    items.push({
      id,
      kind: 'task',
      title: t.title,
      done: history.some((x) => x.occurrenceDate === date),
    })
  }
  for (const [id, h] of habits) {
    if (h.isArchived || date < h.startDate) continue
    const freq = frequencyForDate(h, date)
    if (
      freq.type === 'weekdays' &&
      !freq.weekdays?.includes(fromDateKey(date).getDay())
    )
      continue
    if (
      ['monthly', 'weekly'].includes(freq.type) &&
      !s.assignments?.some(
        (a) => a.id === h.id && a.created === h.createdAt && a.date === date,
      )
    )
      continue
    const change = s.habitDays?.find(
      (d) => d.id === h.id && d.created === h.createdAt && d.date === date,
    )
    items.push({
      id,
      kind: 'habit',
      title: h.name,
      done: change ? change.count > 0 : h.entries.includes(date),
    })
  }
  const count = (kind: Activity['kind']) => {
    const rows = items.filter((x) => x.kind === kind)
    return { planned: rows.length, done: rows.filter((x) => x.done).length }
  }
  const done = items.filter((x) => x.done).length
  return {
    date,
    items,
    task: count('task'),
    habit: count('habit'),
    value: date > today || !items.length ? null : (done * 100) / items.length,
  }
}
