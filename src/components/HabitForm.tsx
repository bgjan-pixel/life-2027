import { useState } from 'react'
import { X } from 'lucide-react'
import type {
  Habit,
  HabitFrequency,
  HabitFrequencyType,
} from '../types/habit'
import { toDateKey } from '../lib/date'

const habitIconNames = [
  'Bike',
  'BookOpen',
  'Brain',
  'Dumbbell',
  'Droplets',
  'HeartPulse',
  'Moon',
  'Sparkles',
  'Sun',
]

const defaultStartDate = toDateKey(new Date())

interface HabitFormProps {
  habit?: Habit
  onSave: (habit: Habit) => void
  onClose: () => void
}

const weekdayLabels = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa']

function frequencyFromHabit(habit?: Habit): HabitFrequency {
  return habit?.frequencyHistory.at(-1)?.frequency ?? { type: 'daily' }
}

export function HabitForm({ habit, onSave, onClose }: HabitFormProps) {
  const initialFrequency = frequencyFromHabit(habit)
  const [name, setName] = useState(habit?.name ?? '')
  const [icon, setIcon] = useState(habit?.icon ?? 'Sparkles')
  const [color, setColor] = useState(habit?.color ?? '#AA96C1')
  const [startDate, setStartDate] = useState(
    habit?.startDate ?? defaultStartDate,
  )
  const [isMain, setIsMain] = useState(habit?.isMain ?? false)
  const [frequencyType, setFrequencyType] =
    useState<HabitFrequencyType>(initialFrequency.type)
  const [count, setCount] = useState(initialFrequency.count ?? 2)
  const [weekdays, setWeekdays] = useState<number[]>(
    initialFrequency.weekdays ?? [1, 3, 5],
  )

  function toggleWeekday(day: number) {
    setWeekdays((current) =>
      current.includes(day)
        ? current.filter((item) => item !== day)
        : [...current, day].sort(),
    )
  }

  function save() {
    if (!name.trim()) return

    const frequency: HabitFrequency =
      frequencyType === 'daily'
        ? { type: 'daily' }
        : frequencyType === 'weekdays'
          ? { type: 'weekdays', weekdays }
          : {
              type: frequencyType,
              count: Math.max(1, Math.min(31, count)),
            }

    const now = new Date().toISOString()
    const previousFrequency = frequencyFromHabit(habit)
    const frequencyChanged =
      JSON.stringify(previousFrequency) !== JSON.stringify(frequency)
    const startDateChanged = habit?.startDate !== startDate
    const frequencyHistory = startDateChanged
      ? [{ fromDate: startDate, frequency }]
      : [...(habit?.frequencyHistory ?? [{ fromDate: startDate, frequency }])]

    if (
      habit &&
      frequencyChanged &&
      !startDateChanged &&
      frequencyHistory.length > 0
    ) {
      frequencyHistory.push({
        fromDate: toDateKey(new Date()),
        frequency,
      })
    }

    onSave({
      id: habit?.id ?? crypto.randomUUID(),
      name: name.trim(),
      icon,
      color,
      startDate,
      isMain,
      isArchived: habit?.isArchived ?? false,
      isExample: false,
      entries: habit?.entries ?? [],
      frequencyHistory,
      createdAt: habit?.createdAt ?? now,
      updatedAt: now,
    })
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="habit-form-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal-heading">
          <div>
            <p className="eyebrow">{habit ? 'Habit bearbeiten' : 'Neuer Habit'}</p>
            <h2 id="habit-form-title">
              {habit ? habit.name : 'Habit hinzufügen'}
            </h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault()
            save()
          }}
        >
          <label>
            Name
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="z. B. Meditation"
              required
            />
          </label>

          <div className="form-grid">
            <label>
              Icon
              <select value={icon} onChange={(event) => setIcon(event.target.value)}>
                {habitIconNames.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Farbe
              <input
                type="color"
                value={color}
                onChange={(event) => setColor(event.target.value)}
              />
            </label>
          </div>

          <label>
            Startdatum
            <input
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
              required
            />
          </label>

          <label>
            Häufigkeit
            <select
              value={frequencyType}
              onChange={(event) =>
                setFrequencyType(event.target.value as HabitFrequencyType)
              }
            >
              <option value="daily">Täglich</option>
              <option value="weekdays">Bestimmte Wochentage</option>
              <option value="weekly">Anzahl pro Woche</option>
              <option value="monthly">Anzahl pro Monat</option>
            </select>
          </label>

          {frequencyType === 'weekdays' && (
            <fieldset>
              <legend>Wochentage</legend>
              <div className="weekday-picker">
                {weekdayLabels.map((label, day) => (
                  <button
                    key={label}
                    type="button"
                    className={weekdays.includes(day) ? 'active' : ''}
                    onClick={() => toggleWeekday(day)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          {(frequencyType === 'weekly' || frequencyType === 'monthly') && (
            <label>
              Anzahl
              <input
                type="number"
                min="1"
                max="31"
                value={count}
                onChange={(event) => setCount(Number(event.target.value))}
              />
            </label>
          )}

          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={isMain}
              onChange={(event) => setIsMain(event.target.checked)}
            />
            Als Main-Habit im Radar-Diagramm anzeigen
          </label>

          <p className="form-help">
            Änderungen der Häufigkeit gelten ab heute. Das Startdatum bleibt für
            frühere Einträge maßgeblich.
          </p>

          <div className="modal-actions">
            <button type="button" className="button secondary" onClick={onClose}>
              Abbrechen
            </button>
            <button type="submit" className="button primary">
              Speichern
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
