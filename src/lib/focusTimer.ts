import type { State } from './recovery.ts'
import type { Focus, Space } from './personal.ts'
import {
  isOccurrenceScheduled,
  toggleTaskOccurrence,
} from './taskRecurrence.ts'
import type { LearningTimer, SchoolData } from '../types/school'
import { toDateKey } from './schoolCalculations.ts'

export function timerState(timer: LearningTimer, now: number) {
  const elapsed =
    timer.accumulatedSeconds +
    (timer.running && timer.startedAt
      ? Math.max(0, Math.floor((now - Date.parse(timer.startedAt)) / 1000))
      : 0)
  const focus =
    timer.mode === 'pomodoro'
      ? 1500
      : timer.mode === 'deep'
        ? 3000
        : timer.mode === 'custom'
          ? (timer.focusMinutes ?? 25) * 60
          : 0
  const rest =
    timer.mode === 'pomodoro'
      ? 300
      : timer.mode === 'deep'
        ? 600
        : timer.mode === 'custom'
          ? (timer.breakMinutes ?? 0) * 60
          : 0
  const total = focus + rest
  const finished = !!focus && elapsed >= total
  const onBreak = !!focus && !finished && elapsed >= focus
  const studied = focus ? Math.min(elapsed, focus) : elapsed
  return {
    elapsed: finished ? total : elapsed,
    studied,
    finished,
    onBreak,
    remaining: focus
      ? Math.max(0, (onBreak ? total : focus) - elapsed)
      : elapsed,
    progress: finished
      ? 1
      : onBreak
        ? (elapsed - focus) / rest
        : focus
          ? studied / focus
          : (elapsed % 3600) / 3600,
  }
}

export function saveFocus(
  data: SchoolData,
  now: number,
  id: string,
  repeat = false,
): SchoolData {
  const timer = data.timer
  if (!timer || data.learningSessions.some((s) => s.id === id)) return data
  const { studied } = timerState(timer, now)
  if (studied < 1) return data
  const createdAt = new Date(now).toISOString()
  return {
    ...data,
    timer: repeat
      ? { ...timer, startedAt: createdAt, running: true, accumulatedSeconds: 0 }
      : null,
    learningSessions: [
      ...data.learningSessions,
      {
        id,
        subjectId: timer.subjectId,
        topic: timer.topic,
        date: toDateKey(new Date(now)),
        durationMinutes: Math.round(studied / 60),
        createdAt,
      },
    ],
  }
}

export function completeFocus(
  s: State,
  id: string,
  now: number,
  done: boolean,
  repeat?: string,
): State {
  const t = s.space.focus
  if (!t || t.id !== id || s.space.sessions?.some((v) => v.id === id)) return s
  const result = timerState(t, now)
  if (!result.studied) return s
  const finishedAt = t.endedAt ?? new Date(now).toISOString()
  const subjectId =
    !s.space.hidden.includes('school') &&
    s.data.school.subjects.some((v) => v.id === t.subjectId)
      ? t.subjectId
      : undefined
  const task = s.data.tasks.find((v) => v.id === t.taskId)
  const tasks =
    done &&
    task &&
    t.occurrence &&
    !s.space.hidden.includes(task.source === 'school' ? 'school' : 'tasks') &&
    isOccurrenceScheduled(task, t.occurrence) &&
    !task.completionHistory.some((c) => c.occurrenceDate === t.occurrence)
      ? s.data.tasks.map((v) =>
          v.id === task.id ? toggleTaskOccurrence(v, t.occurrence!) : v,
        )
      : s.data.tasks
  const session = {
    id,
    finishedAt,
    subjectId,
    taskId: t.taskId,
    seconds: result.studied,
    rest: Math.max(0, result.elapsed - result.studied),
    topic: t.topic ?? '',
    note: t.note ?? '',
  }
  const school = s.data.school
  const learningSessions =
    subjectId && !school.learningSessions.some((v) => v.id === id)
      ? [
          ...school.learningSessions,
          {
            id,
            subjectId,
            date: toDateKey(new Date(finishedAt)),
            durationMinutes: Math.round(result.studied / 60),
            createdAt: finishedAt,
            topic: t.topic,
            notes: t.note,
          },
        ]
      : school.learningSessions
  return {
    data: { ...s.data, tasks, school: { ...school, learningSessions } },
    space: {
      ...s.space,
      focus: repeat
        ? {
            ...t,
            id: repeat,
            running: true,
            startedAt: new Date(now).toISOString(),
            endedAt: undefined,
            accumulatedSeconds: 0,
            note: '',
            ending: false,
          }
        : undefined,
      sessions: [...(s.space.sessions ?? []), session],
    },
  }
}
export function pauseFocus(timer: Focus, now: number, ending = false): Focus {
  return {
    ...timer,
    running: false,
    accumulatedSeconds: timerState(timer, now).elapsed,
    ending,
    endedAt: ending ? new Date(now).toISOString() : undefined,
  }
}

export function focusTotals(
  sessions: Space['sessions'],
  range?: { start: string; end: string },
) {
  const days = new Map<string, number>()
  let seconds = 0,
    rest = 0,
    count = 0,
    linked = 0
  for (const session of sessions ?? []) {
    const day = toDateKey(new Date(session.finishedAt))
    if (range && (day < range.start || day > range.end)) continue
    seconds += session.seconds
    rest += session.rest
    count++
    if (session.taskId) linked += session.seconds
    days.set(day, (days.get(day) ?? 0) + session.seconds)
  }
  return {
    count,
    seconds,
    rest,
    linked,
    days: days.size,
    average: count ? Math.round(seconds / count) : 0,
  }
}
export function duration(seconds: number) {
  return [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
    .map((n) => String(n).padStart(2, '0'))
    .join(':')
}
