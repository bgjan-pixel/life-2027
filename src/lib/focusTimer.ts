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
    elapsed,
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
