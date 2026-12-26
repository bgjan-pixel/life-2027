import type { SchoolData } from '../types/school'
import type { Task } from '../types/task'
import {
  calculateSubjectAverage,
  daysUntil,
  toDateKey,
  getWeekPlan,
} from './schoolCalculations.ts'
import {
  getNextOccurrence,
  getOutstandingOccurrence,
} from './taskRecurrence.ts'

export function schoolOverview(
  data: SchoolData,
  tasks: Task[],
  date: Date,
  week: 'A' | 'B' | 'weekly',
) {
  const today = toDateKey(date)
  const clock = date.toTimeString().slice(0, 5)
  const subject = (id?: string) =>
    data.subjects.find((s) => s.id === id)?.name ?? 'Fach'
  const grades = data.subjects
    .filter((s) => !s.isArchived)
    .map((s) => ({ s, value: calculateSubjectAverage(s, data.grades) }))
    .filter((g) => g.value !== null)
  const summary =
    ['grades', 'points']
      .flatMap((system) => {
        const group = grades.filter((g) => g.s.gradingSystem === system)
        return group.length
          ? [
              (
                group.reduce((sum, g) => sum + Number(g.value), 0) /
                group.length
              ).toLocaleString('de-DE', { maximumFractionDigits: 2 }) +
                (system === 'grades' ? ' Note' : ' Pkt.'),
            ]
          : []
      })
      .join(' · ') || 'Noch keine Noten'
  const exams = data.exams
    .filter((e) => !e.linkedGradeId && e.date >= today)
    .sort((a, b) =>
      (a.date + (a.time ?? '')).localeCompare(b.date + (b.time ?? '')),
    )
    .map((e) => ({
      ...e,
      name: subject(e.subjectId),
      days: daysUntil(e.date, today),
    }))
  const homework = tasks
    .filter((t) => t.source === 'school')
    .flatMap((t) => {
      const due =
        getOutstandingOccurrence(t, today) ?? getNextOccurrence(t, today)
      return due
        ? [
            {
              ...t,
              due,
              name: subject(t.subjectId),
              late:
                due < today ||
                (due === today && !!t.dueTime && t.dueTime < clock),
            },
          ]
        : []
    })
    .sort((a, b) => a.due.localeCompare(b.due))
  const plan = data.holidays.some(
    (h) => h.startDate <= today && h.endDate >= today,
  )
    ? []
    : getWeekPlan(data.timetable, date, week)
  const next = plan.find(
    (p) => p.exception !== 'cancelled' && p.endTime > clock,
  )
  return { summary, grades, exams, homework, plan, next, clock }
}
