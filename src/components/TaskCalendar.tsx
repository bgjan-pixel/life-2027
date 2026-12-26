import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Task, TaskCategory } from '../types/task'
import {
  getCompletedOccurrenceKeys,
  getScheduledDates,
  toDateKey,
} from '../lib/taskRecurrence'

interface TaskCalendarProps {
  tasks: Task[]
  categories: TaskCategory[]
  onToggle: (task: Task, date: string) => void
}

export function TaskCalendar({
  tasks,
  categories,
  onToggle,
}: TaskCalendarProps) {
  const [month, setMonth] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })

  const monthStart = new Date(month.getFullYear(), month.getMonth(), 1)
  const monthEnd = new Date(month.getFullYear(), month.getMonth() + 1, 0)
  const gridStart = new Date(monthStart)
  gridStart.setDate(gridStart.getDate() - ((gridStart.getDay() + 6) % 7))
  const gridEnd = new Date(monthEnd)
  gridEnd.setDate(gridEnd.getDate() + ((7 - gridEnd.getDay()) % 7))

  const days: Date[] = []
  const dayCursor = new Date(gridStart)
  while (dayCursor <= gridEnd) {
    days.push(new Date(dayCursor))
    dayCursor.setDate(dayCursor.getDate() + 1)
  }

  const scheduledByDate = new Map<string, Task[]>()
  for (const task of tasks) {
    for (const date of getScheduledDates(
      task,
      toDateKey(gridStart),
      toDateKey(gridEnd),
    )) {
      scheduledByDate.set(date, [
        ...(scheduledByDate.get(date) ?? []),
        task,
      ])
    }
  }

  function changeMonth(offset: number) {
    setMonth(
      (current) =>
        new Date(current.getFullYear(), current.getMonth() + offset, 1),
    )
  }

  const monthLabel = new Intl.DateTimeFormat('de-DE', {
    month: 'long',
    year: 'numeric',
  }).format(month)

  return (
    <section className="card calendar-card">
      <div className="calendar-heading">
        <div>
          <p className="eyebrow">Kalenderansicht</p>
          <h2>{monthLabel}</h2>
        </div>
        <div className="calendar-navigation">
          <button type="button" onClick={() => changeMonth(-1)}>
            <ChevronLeft size={19} />
          </button>
          <button type="button" onClick={() => setMonth(new Date())}>
            Heute
          </button>
          <button type="button" onClick={() => changeMonth(1)}>
            <ChevronRight size={19} />
          </button>
        </div>
      </div>

      <div className="calendar-weekdays">
        {['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>
      <div className="calendar-grid">
        {days.map((day) => {
          const dateKey = toDateKey(day)
          const dayTasks = scheduledByDate.get(dateKey) ?? []
          const outside = day.getMonth() !== month.getMonth()
          return (
            <div
              key={dateKey}
              className={`calendar-day ${outside ? 'outside' : ''}`}
            >
              <span>{day.getDate()}</span>
              {dayTasks.map((task) => {
                const completed = getCompletedOccurrenceKeys(task).has(dateKey)
                const category = categories.find(
                  (item) => item.id === task.categoryId,
                )
                return (
                  <button
                    key={task.id}
                    type="button"
                    className={completed ? 'completed' : ''}
                    style={{
                      borderLeftColor: category?.color ?? 'var(--muted)',
                    }}
                    onClick={() => onToggle(task, dateKey)}
                    title={task.title}
                  >
                    {task.title}
                  </button>
                )
              })}
            </div>
          )
        })}
      </div>
    </section>
  )
}
