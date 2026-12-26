import { MoreActions } from './MoreActions'
import { useSpace } from '../hooks/useSpace'
import { Timer } from 'lucide-react'
import { HabitIcon } from './HabitIcon'
import { Check, Pencil, Trash2 } from 'lucide-react'
import type { Task, TaskCategory } from '../types/task'
import { parseDateKey } from '../lib/taskRecurrence'

interface TaskCardProps {
  task: Task
  occurrenceDate: string
  categories: TaskCategory[]
  completed: boolean
  onToggle: () => void
  onEdit: () => void
  onDelete: () => void
}

const priorityLabels = {
  low: 'Niedrig',
  medium: 'Mittel',
  high: 'Hoch',
}

export function TaskCard({
  task,
  occurrenceDate,
  categories,
  completed,
  onToggle,
  onEdit,
  onDelete,
}: TaskCardProps) {
  const { openFocus } = useSpace()
  const category = categories.find((item) => item.id === task.categoryId)
  const completion = task.completionHistory.find(
    (c) => c.occurrenceDate === occurrenceDate,
  )
  const date = parseDateKey(occurrenceDate)
  const formattedDate = new Intl.DateTimeFormat('de-DE', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
  }).format(date)

  return (
    <article className={`task-card ${completed ? 'completed' : ''}`}>
      <button
        type="button"
        className="task-check"
        onClick={onToggle}
        aria-label={
          completed
            ? `${task.title} als offen markieren`
            : `${task.title} erledigen`
        }
      >
        {completed && <Check size={17} />}
      </button>

      <div className="task-card-content">
        <div className="task-card-title-row">
          <strong>{task.title}</strong>
          <span className={`priority-pill ${task.priority}`}>
            {priorityLabels[task.priority]}
          </span>
        </div>
        {task.description && <p>{task.description}</p>}
        <div className="task-meta">
          <span>
            Fällig {formattedDate} {date.getFullYear()}
          </span>
          {completion && (
            <span>
              Erledigt am{' '}
              {new Date(completion.completedAt).toLocaleDateString('de-DE')}
            </span>
          )}
          {task.dueTime && <span>{task.dueTime} Uhr</span>}
          {category && (
            <span
              className="category-chip"
              style={{ borderColor: category.color }}
            >
              <HabitIcon name={category.icon ?? 'Tag'} size={16} />{' '}
              {category.name}
            </span>
          )}
          {task.recurrence.type !== 'once' && <span>Wiederkehrend</span>}
        </div>
      </div>

      <div className="task-card-actions">
        {!completed && (
          <button
            type="button"
            aria-label={'Fokus für ' + task.title}
            onClick={() => openFocus(task.id, occurrenceDate)}
          >
            <Timer size={17} />
          </button>
        )}
        <MoreActions name={task.title}>
          <button type="button" title="Bearbeiten" onClick={onEdit}>
            <Pencil size={17} /> Bearbeiten
          </button>
          <button type="button" title="Löschen" onClick={onDelete}>
            <Trash2 size={17} /> Löschen
          </button>
        </MoreActions>
      </div>
    </article>
  )
}
