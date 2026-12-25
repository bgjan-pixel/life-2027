import {ModalLayer} from '../components/ModalLayer'
import { useState } from 'react'
import { Check, X } from 'lucide-react'
import type { Habit } from '../types/habit'
import { formatShortDate, toDateKey } from '../lib/date'

const todayKey = toDateKey(new Date())

interface HabitEntryModalProps {
  habit: Habit
  onToggleEntry: (date: string) => void
  onClose: () => void
}

export function HabitEntryModal({
  habit,
  onToggleEntry,
  onClose,
}: HabitEntryModalProps) {
  const [date, setDate] = useState(todayKey)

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
          <button type="button" className="icon-button" aria-label="Schließen" onClick={onClose}>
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
              max={todayKey}
              onChange={(event) => setDate(event.target.value)}
            />
          </label>
          <button
            type="button"
            className="button primary"
            onClick={() => onToggleEntry(date)}
          >
            <Check size={18} />
            Eintrag umschalten
          </button>
        </div>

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
                {formatShortDate(entry)}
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
