import {eligible} from '../lib/habitDays'
import {getTodayKey} from '../lib/date'
import { MoreActions } from './MoreActions'
import { iconInk } from '../lib/iconInk'
import { Archive, CalendarPlus, Pencil, Trash2 } from 'lucide-react'
import type { Habit } from '../types/habit'
import { HabitIcon } from './HabitIcon'

interface HabitCardProps {
  habit: Habit
  isDoneToday: boolean
  onToggleToday: () => void
  onEdit: () => void
  onEntries: () => void
  onArchive: () => void
  onDelete: () => void
}

export function HabitCard({
  habit,
  isDoneToday,
  onToggleToday,
  onEdit,
  onEntries,
  onArchive,
  onDelete,
}: HabitCardProps) {
  return (
    <article className="habit-card">
      <button
        type="button"
        className={`habit-check ${isDoneToday ? 'done' : ''}`}
        disabled={!eligible(habit,getTodayKey(),getTodayKey())&&!isDoneToday}
        onClick={onToggleToday}
        aria-label={
          isDoneToday
            ? `${habit.name} für heute zurücknehmen`
            : `${habit.name} für heute erledigen`
        }
      >
        <span
          style={{ backgroundColor: habit.color, color: iconInk(habit.color) }}
        >
          <HabitIcon name={habit.icon} />
        </span>
        <span>
          <strong>{habit.name}</strong>
          <small>{isDoneToday ? 'Heute erledigt' : eligible(habit,getTodayKey(),getTodayKey())?'Heute offen':'Heute nicht geplant'}</small>
        </span>
      </button>

      <div className="habit-card-actions">
        {habit.isExample && <span className="example-badge">Beispiel</span>}
        <button type="button" className="habit-log" title="Einträge" onClick={onEntries}>
          <CalendarPlus size={17} /> Einträge
        </button>
        <MoreActions name={habit.name}>
          <button type="button" title="Bearbeiten" onClick={onEdit}>
            <Pencil size={17} /> Bearbeiten
          </button>
          <button type="button" title="Archivieren" onClick={onArchive}>
            <Archive size={17} /> Archivieren
          </button>
          <button type="button" title="Löschen" onClick={onDelete}>
            <Trash2 size={17} /> Löschen
          </button>
        </MoreActions>
      </div>
    </article>
  )
}
