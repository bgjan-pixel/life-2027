import {iconInk} from '../lib/iconInk'
import { useState } from 'react'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import type { SportActivity, SportCategory } from '../types/sport'
import { toDateKey } from '../lib/sportStats'
import { SportIcon } from './SportIcon'

interface SportCalendarProps {
  activities: SportActivity[]
  categories: SportCategory[]
  onAdd: (date: string) => void
  onEdit: (activity: SportActivity) => void
}

export function SportCalendar({
  activities,
  categories,
  onAdd,
  onEdit,
}: SportCalendarProps) {
  const [month, setMonth] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })
  const [selectedDate, setSelectedDate] = useState<string>()

  const monthStart = new Date(month.getFullYear(), month.getMonth(), 1)
  const monthEnd = new Date(month.getFullYear(), month.getMonth() + 1, 0)
  const gridStart = new Date(monthStart)
  gridStart.setDate(gridStart.getDate() - ((gridStart.getDay() + 6) % 7))
  const gridEnd = new Date(monthEnd)
  gridEnd.setDate(gridEnd.getDate() + ((7 - gridEnd.getDay()) % 7))

  const days: Date[] = []
  const cursor = new Date(gridStart)
  while (cursor <= gridEnd) {
    days.push(new Date(cursor))
    cursor.setDate(cursor.getDate() + 1)
  }

  const selectedActivities = selectedDate
    ? activities.filter((activity) => activity.date === selectedDate)
    : []

  function changeMonth(offset: number) {
    setMonth(
      (current) =>
        new Date(current.getFullYear(), current.getMonth() + offset, 1),
    )
    setSelectedDate(undefined)
  }

  const monthLabel = new Intl.DateTimeFormat('de-DE', {
    month: 'long',
    year: 'numeric',
  }).format(month)

  return (
    <section className="card sport-calendar-card">
      <div className="calendar-heading">
        <div>
          <p className="eyebrow">Sportkalender</p>
          <h2>{monthLabel}</h2>
        </div>
        <div className="calendar-navigation">
          <button type="button" aria-label="Vorheriger Monat" onClick={() => changeMonth(-1)}>
            <ChevronLeft size={19} />
          </button>
          <button
            type="button"
            onClick={() => {
              const now = new Date()
              setMonth(new Date(now.getFullYear(), now.getMonth(), 1))
              setSelectedDate(undefined)
            }}
          >
            Heute
          </button>
          <button type="button" aria-label="Nächster Monat" onClick={() => changeMonth(1)}>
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
          const dayActivities = activities.filter(
            (activity) => activity.date === dateKey,
          )
          return (
            <button
              key={dateKey}
              type="button"
              className={`calendar-day sport-day ${
                day.getMonth() !== month.getMonth() ? 'outside' : ''
              } ${selectedDate === dateKey ? 'selected' : ''}`}
              onClick={() => setSelectedDate(dateKey)}
            >
              <span>{day.getDate()}</span>
              <div>
                {dayActivities.map((activity) => {
                  const category = categories.find(
                    (item) => item.id === activity.categoryId,
                  )
                  return (
                    <i
                      key={activity.id}
                      style={{ backgroundColor: category?.color ?? '#DADADA',color:iconInk(category?.color??'#DADADA') }}
                      title={category?.name}
                    />
                  )
                })}
              </div>
            </button>
          )
        })}
      </div>

      {selectedDate && (
        <div className="calendar-selected-day">
          <div>
            <strong>
              {new Intl.DateTimeFormat('de-DE', {
                day: '2-digit',
                month: 'long',
              }).format(new Date(`${selectedDate}T12:00:00`))}
            </strong>
            <span>{selectedActivities.length} Einheit(en)</span>
          </div>
          <button
            type="button"
            className="button primary"
            onClick={() => onAdd(selectedDate)}
          >
            <Plus size={17} />
            Hinzufügen
          </button>
          {selectedActivities.map((activity) => {
            const category = categories.find(
              (item) => item.id === activity.categoryId,
            )
            return (
              <button
                key={activity.id}
                type="button"
                className="calendar-activity"
                onClick={() => onEdit(activity)}
              >
                <span style={{ backgroundColor: category?.color,color:iconInk(category?.color??'#DADADA') }}>
                  <SportIcon name={category?.icon ?? 'Sparkles'} />
                </span>
                <strong>{category?.name ?? 'Sport'}</strong>
                {activity.durationMinutes && (
                  <small>{activity.durationMinutes} Min.</small>
                )}
              </button>
            )
          })}
        </div>
      )}
    </section>
  )
}
