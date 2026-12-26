import {corrected} from './habitDays.ts'
import { frequencyForDate } from './frequency.ts'
import {
  initialPrefs,
  type Rule,
  type Space,
  type Prefs,
  type Notice,
} from './personal.ts'
import { addDays, fromDateKey, toDateKey } from './date.ts'
import { scheduledOnOrAfter, getScheduledDates } from './taskRecurrence.ts'
import type { Source, Entry } from './planner.ts'
export const offsets = [0, 5, 10, 15, 30, 60, 1440, 10080] as const
export type Alert = {
  key: string
  entry: Entry
  at: number
  due: number
  status: Notice
}
export function quiet(p: Prefs, now: Date) {
  const { from, until } = p
  const t = now.toTimeString().slice(0, 5)
  return (
    !!from &&
    !!until &&
    (from < until
      ? t >= from && t < until
      : from !== until && (t >= from || t < until))
  )
}
export function before(date: string, time: string, minutes: number) {
  const d = new Date(date + 'T' + time)
  if (minutes >= 1440) return +addDays(d, -minutes / 1440)
  return +d - minutes * 60000
}
export function withRule(s: Space, r: Rule): Space {
  const other = (s.rules ?? []).filter(
    (v) => v.kind !== r.kind || v.id !== r.id,
  )
  return { ...s, rules: r.offsets.length || r.custom ? [...other, r] : other }
}
export function schedule(data: Source, s: Space, now: number) {
  const p = s.alerts ?? initialPrefs
  const result = new Map<string, Alert>()
  const index = <T extends { id: string }>(values: T[]) =>
    new Map(values.map((v) => [v.id, v]))
  const tasks = index(s.rules?.length ? data.tasks : [])
  const events = index(s.rules?.length ? (s.events ?? []) : [])
  const habits = index(s.rules?.length ? data.habits : [])
  const exams = index(s.rules?.length ? data.school.exams : [])
  const limit = toDateKey(addDays(new Date(now), 38))
  for (const r of s.rules ?? []) {
    if (p.blocked.includes(r.kind)) continue
    const start = toDateKey(new Date(r.since))
    function emit(entry: Entry, date: string, done: boolean, custom = false) {
      if (done || p.muted.includes(entry.area)) return
      const hidden =
        s.hidden.includes(entry.area) ||
        (r.kind === 'event' && s.hidden.includes('calendar'))
      if (hidden && p.pause) return
      const clock = entry.time || r.clock
      const due = before(date, clock, 0)
      const times = custom
        ? [+new Date(r.custom!)]
        : r.offsets.map((n) => before(date, clock, n))
      for (const original of times) {
        if (
          !Number.isFinite(original) ||
          original < Math.floor(r.since / 60000) * 60000
        )
          continue
        const key = JSON.stringify([r.kind, r.id, date, original])
        // Older calendar overrides used the first date of the series as identity.
        const firstDate =
          custom && r.kind === 'event' ? events.get(r.id)?.date : undefined
        const legacyKey = firstDate
          ? JSON.stringify([r.kind, r.id, firstDate, original])
          : key
        const status = s.notices?.[key] ?? s.notices?.[legacyKey] ?? {}
        if (status.removed || (hidden && !status.sent)) {
          result.delete(key)
          continue
        }
        result.set(key, {
          entry: { ...entry, date },
          key,
          status,
          at: status.snooze ?? original,
          due,
        })
      }
    }
    if (r.kind === 'task') {
      const t = tasks.get(r.id)
      if (!t) continue
      const entry: Entry = {
        kind: r.kind,
        id: r.id,
        area: t.source === 'school' ? 'school' : 'tasks',
        title: t.title,
        time: t.dueTime,
      }
      const dates =
        t.recurrence.type === 'once'
          ? [t.dueDate]
          : getScheduledDates(t, start, limit)
      const completed = new Set(
        t.completionHistory.map((c) => c.occurrenceDate),
      )
      for (const date of dates) emit(entry, date, completed.has(date))
      if (r.custom) {
        const key = toDateKey(new Date(r.custom))
        const target = scheduledOnOrAfter(t, key)
        emit(entry, target, completed.has(target), true)
      }
    } else if (r.kind === 'exam') {
      const e = exams.get(r.id)
      if (!e || e.linkedGradeId) continue
      const entry: Entry = {
        kind: r.kind,
        id: r.id,
        area: 'school',
        title: e.topic || e.type,
        time: e.time,
      }
      emit(entry, e.date, false)
      if (r.custom) emit(entry, e.date, false, true)
    } else if (r.kind === 'event') {
      const e = events.get(r.id)
      if (!e || e.deletedAt) continue
      const entry: Entry = {
        kind: r.kind,
        id: r.id,
        area: e.training ? 'sport' : 'calendar',
        title: e.title,
        time: e.time,
      }
      for (const date of e.repeat === 'once'
        ? [e.date]
        : getScheduledDates(
            { dueDate: e.date, recurrence: { type: e.repeat } },
            start,
            limit,
          ))
        emit(entry, date, false)
      if (r.custom) {
        const target = scheduledOnOrAfter(
          { dueDate: e.date, recurrence: { type: e.repeat } },
          toDateKey(new Date(r.custom)),
        )
        emit(entry, target, false, true)
      }
    } else {
      const h = habits.get(r.id)
      if (!h || h.isArchived) continue
      const entry: Entry = {
        area: 'habits',
        kind: r.kind,
        id: r.id,
        title: h.name,
      }
      const completed = new Set(corrected(h,s).entries)
      for (
        let d = fromDateKey(start > h.startDate ? start : h.startDate);
        toDateKey(d) <= limit;
        d = addDays(d, 1)
      ) {
        const date = toDateKey(d),
          f = frequencyForDate(h, date)
        if (
          f?.type === 'daily' ||
          (f?.type === 'weekdays' && f.weekdays?.includes(d.getDay()))
        )
          emit(entry, date, completed.has(date))
      }
      if (r.custom) {
        const date = toDateKey(new Date(r.custom))
        emit(entry, date, completed.has(date), true)
      }
    }
  }
  const timer = s.focus
  if (
    timer?.running &&
    timer.startedAt &&
    timer.mode !== 'stopwatch' &&
    !p.blocked.includes('focus')
  ) {
    const focus =
      timer.mode === 'deep'
        ? 50
        : timer.mode === 'pomodoro'
          ? 25
          : (timer.focusMinutes ?? 25)
    const rest =
      timer.mode === 'deep'
        ? 10
        : timer.mode === 'pomodoro'
          ? 5
          : (timer.breakMinutes ?? 0)
    for (const n of new Set([focus, focus + rest])) {
      if (n * 60 <= timer.accumulatedSeconds) continue
      const at =
        Date.parse(timer.startedAt) +
        n * 60000 -
        timer.accumulatedSeconds * 1000
      const key = JSON.stringify(['focus', timer.id, n]),
        status = s.notices?.[key] ?? {}
      if (!status.removed)
        result.set(key, {
          key,
          status,
          entry: {
            area: 'tasks',
            kind: 'task',
            id: timer.id,
            title:
              n === focus && rest
                ? 'Fokus beendet · Pause'
                : 'Fokuszyklus beendet',
          },
          at: status.snooze ?? at,
          due: at,
        })
    }
  }
  return [...result.values()].sort((a, b) => a.at - b.at)
}
export function mark(s: Space, keys: string[], change: Notice) {
  const notices = { ...s.notices }
  for (const key of keys) notices[key] = { ...notices[key], ...change }
  return { ...s, notices }
}
export function pending(rows: Alert[], now: number) {
  return rows.filter(
    (v) => v.at <= now && !v.status.sent && !v.status.read && !v.status.removed,
  )
}
