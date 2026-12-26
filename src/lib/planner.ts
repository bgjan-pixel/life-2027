import { frequencyForDate } from './frequency.ts'
import type { Area, Space } from './personal.ts'
import type { AppData } from './storage/schema.ts'
import { addDays, fromDateKey, startOfWeek, toDateKey } from './date.ts'
import { getScheduledDates } from './taskRecurrence.ts'
import { getWeekPlan } from './schoolCalculations.ts'
import { habitStatistics } from './statistics.ts'
export type Source = Omit<AppData, 'spaces'>
export type Entry = {
  area: Area
  kind:
    | 'task'
    | 'training'
    | 'habit'
    | 'note'
    | 'book'
    | 'exam'
    | 'subject'
    | 'holiday'
    | 'timetable'
    | 'event'
  id: string
  title: string
  extra?: string
  date?: string
  time?: string
  category?: string
  done?: boolean
  priority?: string
}
export function calendarWeek(date: Date) {
  const first = startOfWeek(date)
  const year = addDays(first, 3).getFullYear()
  return (
    1 + Math.round((+first - +startOfWeek(new Date(year, 0, 4))) / 604800000)
  )
}
export function alternating(space: Space, school: Source['school']) {
  return space.timetableMode
    ? space.timetableMode === 'alternating'
    : !!space.weekAnchor || school.timetable.some((v) => v.week !== 'both')
}
export function schoolWeek(date: Date, space: Space) {
  return Math.round(
    (+startOfWeek(date) -
      +startOfWeek(fromDateKey(space.weekAnchor ?? '2026-01-05'))) /
      604800000,
  ) %
    2 ===
    0
    ? 'A'
    : 'B'
}
export function project(
  d: Source,
  s: Space,
  range?: { start: string; end: string },
) {
  const rows: Entry[] = []
  const enabled = (id: Area) => !s.hidden.includes(id)
  const day = (date: string) =>
    !range || (date >= range.start && date <= range.end)
  const subject = (id: string) =>
    d.school.subjects.find((v) => v.id === id)?.name ?? 'Fach'
  function add(row: Entry) {
    if (enabled(row.area) && (!range || (row.date && day(row.date))))
      rows.push(row)
  }
  for (const t of d.tasks) {
    const area = t.source === 'school' ? 'school' : 'tasks'
    if (!enabled(area)) continue
    for (const date of range
      ? getScheduledDates(t, range.start, range.end)
      : [t.dueDate])
      add({
        area,
        kind: 'task',
        id: t.id,
        title: t.title,
        extra: t.description,
        date,
        time: t.dueTime,
        category: t.subjectId
          ? subject(t.subjectId)
          : d.taskCategories.find((c) => c.id === t.categoryId)?.name,
        done: t.completionHistory.some((v) => v.occurrenceDate === date),
        priority: t.priority,
      })
  }
  for (const v of d.sportActivities) {
    const name =
      d.sportCategories.find((c) => c.id === v.categoryId)?.name ?? 'Training'
    add({
      area: 'sport',
      kind: 'training',
      id: v.id,
      title: name,
      category: name,
      date: v.date,
      extra: v.notes,
      done: true,
    })
  }
  for (const e of d.school.exams)
    add({
      area: 'school',
      kind: 'exam',
      id: e.id,
      title: subject(e.subjectId) + ' · ' + e.type + ' ' + e.topic,
      extra: e.notes,
      date: e.date,
      time: e.time,
      category: subject(e.subjectId),
      done: !!e.linkedGradeId,
    })
  for (const e of s.events ?? []) {
    if (
      e.deletedAt ||
      (e.training && !enabled('sport')) ||
      !enabled('calendar')
    )
      continue
    const base: Entry = {
      kind: 'event',
      id: e.id,
      area: e.training ? 'sport' : 'calendar',
      title: e.title,
      category: e.category,
      time: e.time,
      priority: e.priority,
    }
    if (!range) {
      add({ ...base, date: e.date })
      continue
    }
    const span = Math.round(
      (+fromDateKey(e.end) - +fromDateKey(e.date)) / 86400000,
    )
    const starts = getScheduledDates(
      { dueDate: e.date, recurrence: { type: e.repeat } },
      toDateKey(addDays(fromDateKey(range.start), -span)),
      range.end,
    )
    let occurrence = -1
    for (
      let cursor = fromDateKey(range.start);
      toDateKey(cursor) <= range.end;
      cursor = addDays(cursor, 1)
    ) {
      const date = toDateKey(cursor)
      while (starts[occurrence + 1] <= date) occurrence++
      const start = starts[occurrence]
      if (start && toDateKey(addDays(fromDateKey(start), span)) >= date)
        add({ ...base, date, time: date === start ? e.time : undefined })
    }
  }
  if (!range) {
    for (const h of d.habits)
      if (!h.isArchived)
        add({ kind: 'habit', area: 'habits', id: h.id, title: h.name })
    for (const b of d.reading.books)
      if (!b.isArchived)
        add({
          kind: 'book',
          area: 'reading',
          id: b.id,
          title: b.title,
          extra: b.author,
        })
    for (const v of d.school.subjects)
      if (!v.isArchived)
        add({
          kind: 'subject',
          area: 'school',
          id: v.id,
          title: v.name,
          extra: v.shortName,
        })
    for (const n of s.notes)
      if (!n.deletedAt && !n.archived)
        add({
          kind: 'note',
          area: 'notes',
          id: n.id,
          title: n.title || 'Notiz',
          extra: [n.text, ...n.items.map((i) => i.text)].join(' '),
          category: n.category,
        })
    return rows
  }
  for (
    let cursor = fromDateKey(range.start);
    toDateKey(cursor) <= range.end;
    cursor = addDays(cursor, 1)
  ) {
    const date = toDateKey(cursor)
    const holidays = d.school.holidays.filter(
      (h) => h.startDate <= date && date <= h.endDate,
    )
    for (const h of holidays)
      add({ area: 'school', kind: 'holiday', id: h.id, date, title: h.name })
    if (!holidays.length)
      for (const v of getWeekPlan(
        d.school.timetable,
        cursor,
        alternating(s, d.school) ? schoolWeek(cursor, s) : 'weekly',
      ))
        if (v.exception !== 'cancelled')
          add({
            area: 'school',
            kind: 'timetable',
            id: v.id,
            date,
            time: v.startTime,
            title: subject(v.subjectId) + ' · Unterricht',
            category: subject(v.subjectId),
          })
    for (const h of d.habits) {
      if (h.isArchived || h.startDate > date) continue
      const f = frequencyForDate(h, date)
      const done = h.entries.includes(date)
      if (
        done ||
        f?.type === 'daily' ||
        (f?.type === 'weekdays' && f.weekdays?.includes(cursor.getDay()))
      )
        add({
          kind: 'habit',
          area: 'habits',
          id: h.id,
          title: h.name,
          date,
          done,
        })
    }
  }
  return rows.sort(
    (a, b) =>
      (a.date! + (a.time ?? '')).localeCompare(b.date! + (b.time ?? '')) ||
      Number(b.priority === 'high') - Number(a.priority === 'high'),
  )
}
export function review(d: Source, s: Space, start: string, now: Date) {
  const end = toDateKey(addDays(fromDateKey(start), 6))
  const inside = (v: string) => v >= start && v <= end && v <= toDateKey(now)
  const sport = d.sportActivities.filter((v) => inside(v.date))
  const results: string[] = []
  if (!s.hidden.includes('habits'))
    results.push(
      habitStatistics(d.habits, { start, end }, now).average +
        ' % Habit-Erfüllung',
    )
  if (!s.hidden.includes('sport'))
    results.push(
      sport.length +
        (sport.length === 1 ? ' Training · ' : ' Trainings · ') +
        sport.reduce((a, b) => a + (b.durationMinutes ?? 0), 0) +
        ' min',
    )
  if (!s.hidden.includes('school')) {
    const minutes = d.school.learningSessions.reduce(
      (a, b) => a + (inside(b.date) ? b.durationMinutes : 0),
      0,
    )
    results.push(minutes + (minutes === 1 ? ' Lernminute' : ' Lernminuten'))
  }
  if (!s.hidden.includes('reading')) {
    const count = d.reading.books.filter(
      (b) =>
        b.status === 'read' && b.completionDate && inside(b.completionDate),
    ).length
    results.push(count + (count === 1 ? ' Buch beendet' : ' Bücher beendet'))
  }
  const tasks = d.tasks.filter(
    (t) => !s.hidden.includes(t.source === 'school' ? 'school' : 'tasks'),
  )
  if (!s.hidden.includes('tasks') || tasks.length) {
    const count = tasks
      .flatMap((t) => t.completionHistory)
      .filter((c) => inside(toDateKey(new Date(c.completedAt)))).length
    results.push(
      count + (count === 1 ? ' Aufgabe erledigt' : ' Aufgaben erledigt'),
    )
  }
  return results
}
