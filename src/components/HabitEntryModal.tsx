import { useSpace } from '../hooks/useSpace'
import { ModalLayer } from '../components/ModalLayer'
import { useState } from 'react'
import { Check, X } from 'lucide-react'
import type { Habit } from '../types/habit'
import {
  getTodayKey,
  addDays,
  fromDateKey,
  startOfWeek,
  formatShortDate,
  toDateKey,
} from '../lib/date'

import { eligible, dayCount, allowsCount } from '../lib/habitDays'

interface HabitEntryModalProps {
  habit: Habit
  onToggleEntry: (date: string, amount?: number) => void
  onClose: () => void
}

export function HabitEntryModal({
  habit,
  onToggleEntry,
  onClose,
}: HabitEntryModalProps) {
  const { space, update } = useSpace()
  const matches = (a: { id: string; created: string; date: string }) =>
    a.id === habit.id && a.created === habit.createdAt && a.date === date
  const todayKey = getTodayKey()
  const [date, setDate] = useState(todayKey)

  const start = startOfWeek(fromDateKey(date || todayKey))
  const count = dayCount(habit, date)
  const valid = eligible(habit, date, todayKey)
  return (
    <ModalLayer title="Habit-Eintrag" close={onClose}>
      <section
        className="modal"
        aria-labelledby="entry-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal-heading">
          <div>
            <p className="eyebrow">Einträge</p>
            <h2 id="entry-title">{habit.name}</h2>
          </div>
          <button
            type="button"
            className="icon-button"
            aria-label="Schließen"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>

        <div className="entry-picker">
          <label>
            Datum
            <input
              type="date"
              value={date}
              min={habit.startDate}
              max={allowsCount(habit, date || todayKey) ? undefined : todayKey}
              onChange={(event) => setDate(event.target.value)}
            />
          </label>
          <button
            type="button"
            className="button primary"
            disabled={!valid && !count}
            onClick={() => onToggleEntry(date)}
          >
            <Check size={18} />
            {count ? 'Zurücknehmen' : 'Abhaken'}
          </button>
        </div>

        {date >= habit.startDate && allowsCount(habit, date) && (
          <label>
            <input
              type="checkbox"
              checked={space.assignments?.some(matches) ?? false}
              onChange={() =>
                update((s) => ({
                  ...s,
                  assignments: s.assignments?.some(matches)
                    ? s.assignments.filter((a) => !matches(a))
                    : [
                        ...(s.assignments ?? []),
                        { id: habit.id, created: habit.createdAt, date },
                      ],
                }))
              }
            />{' '}
            Für diesen Tag einplanen
          </label>
        )}
        <div className="entry-week">
          {Array.from({ length: 7 }, (_, i) => {
            const day = addDays(start, i),
              key = toDateKey(day),
              amount = dayCount(habit, key)
            return (
              <button
                key={key}
                type="button"
                aria-label={key}
                aria-pressed={!!amount}
                disabled={!eligible(habit, key, todayKey) && !amount}
                onClick={() => {
                  setDate(key)
                  onToggleEntry(key)
                }}
              >
                {day.toLocaleDateString('de-DE', { weekday: 'short' })}
                <br />
                {day.getDate()} {amount ? '✓' : ''}
              </button>
            )
          })}
        </div>
        {!valid && <p className="muted">An diesem Tag nicht geplant.</p>}
        {valid && allowsCount(habit, date) && (
          <form
            className="entry-picker"
            key={date + ':' + count}
            onSubmit={(e) => {
              e.preventDefault()
              onToggleEntry(
                date,
                Number(new FormData(e.currentTarget).get('amount')),
              )
            }}
          >
            <label>
              Anzahl
              <input
                name="amount"
                type="number"
                defaultValue={count}
                required
                min="0"
                max="99999"
              />
            </label>
            <button className="button secondary">Anzahl speichern</button>
          </form>
        )}
        <div className="entry-list">
          {[...habit.entries]
            .sort()
            .reverse()
            .slice(0, 20)
            .map((entry) => (
              <button
                key={entry}
                type="button"
                onClick={() => onToggleEntry(entry)}
              >
                {formatShortDate(entry)}{' '}
                {dayCount(habit, entry) > 1
                  ? dayCount(habit, entry) + '×'
                  : null}
                <span>Entfernen</span>
              </button>
            ))}
          {habit.entries.length === 0 && (
            <p className="muted">Noch keine Einträge vorhanden.</p>
          )}
        </div>
      </section>
    </ModalLayer>
  )
}
