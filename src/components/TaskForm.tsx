import {ModalLayer} from '../components/ModalLayer'
import { useReminder } from './Reminder'
import { CategoryPicker } from './CategoryPicker'
import { useState } from 'react'
import { X } from 'lucide-react'
import type {
  CustomRecurrenceUnit,
  RecurrenceType,
  Task,
  TaskCategory,
  TaskPriority,
} from '../types/task'
import { toDateKey } from '../lib/taskRecurrence'

interface TaskFormProps {
  task?: Task
  categories: TaskCategory[]
  onSave: (task: Task) => void
  onCreateCategory: (item: TaskCategory) => void
  onClose: () => void
}

const recurrenceLabels: Record<RecurrenceType, string> = {
  once: 'Einmalig',
  daily: 'Täglich',
  weekly: 'Wöchentlich',
  biweekly: 'Alle zwei Wochen',
  triweekly: 'Alle drei Wochen',
  monthly: 'Monatlich',
  yearly: 'Jährlich',
  custom: 'Benutzerdefiniert',
}

const defaultDueDate = toDateKey(new Date())

export function TaskForm({
  task,
  categories,
  onSave,
  onCreateCategory,
  onClose,
}: TaskFormProps) {
  const reminder = useReminder('task', task?.id)
  const [title, setTitle] = useState(task?.title ?? '')
  const [description, setDescription] = useState(task?.description ?? '')
  const [dueDate, setDueDate] = useState(task?.dueDate ?? defaultDueDate)
  const [dueTime, setDueTime] = useState(task?.dueTime ?? '')
  const [priority, setPriority] = useState<TaskPriority>(
    task?.priority ?? 'medium',
  )
  const [categoryId, setCategoryId] = useState(task?.categoryId ?? '')

  const [recurrenceType, setRecurrenceType] = useState<RecurrenceType>(
    task?.recurrence.type ?? 'once',
  )
  const [interval, setInterval] = useState(task?.recurrence.interval ?? 2)
  const [unit, setUnit] = useState<CustomRecurrenceUnit>(
    task?.recurrence.unit ?? 'days',
  )

  function save(event: React.FormEvent) {
    event.preventDefault()
    if (!title.trim()) return

    const selectedCategory = categoryId || undefined

    const now = new Date().toISOString()
    reminder.save(() =>
      onSave({
        source: task?.source,
        subjectId: task?.subjectId,
        id: reminder.id,
        title: title.trim(),
        description: description.trim(),
        dueDate,
        dueTime: dueTime || undefined,
        priority,
        categoryId: selectedCategory,
        recurrence:
          recurrenceType === 'custom'
            ? {
                type: 'custom',
                interval: Math.max(1, interval),
                unit,
              }
            : { type: recurrenceType },
        completionHistory: task?.completionHistory ?? [],
        createdAt: task?.createdAt ?? now,
        updatedAt: now,
      }),
    )
  }

  return (
    <ModalLayer title="Aufgabe" close={onClose}>
      <section
        className="modal"
                        aria-labelledby="task-form-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal-heading">
          <div>
            <p className="eyebrow">
              {task ? 'Aufgabe bearbeiten' : 'Neue Aufgabe'}
            </p>
            <h2 id="task-form-title">
              {task ? task.title : 'Aufgabe hinzufügen'}
            </h2>
          </div>
          <button type="button" className="icon-button" aria-label="Schließen" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={save}>
          <label>
            Titel
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="z. B. Projekt vorbereiten"
              required
            />
          </label>

          <label>
            Beschreibung (optional)
            <textarea
              rows={3}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Weitere Informationen..."
            />
          </label>

          <div className="form-grid task-form-grid">
            <label>
              Fälligkeitsdatum
              <input
                type="date"
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
                required
              />
            </label>
            <label>
              Uhrzeit (optional)
              <input
                type="time"
                value={dueTime}
                onChange={(event) => setDueTime(event.target.value)}
              />
            </label>
          </div>

          <div className="form-grid">
            <label>
              Priorität
              <select
                value={priority}
                onChange={(event) =>
                  setPriority(event.target.value as TaskPriority)
                }
              >
                <option value="low">Niedrig</option>
                <option value="medium">Mittel</option>
                <option value="high">Hoch</option>
              </select>
            </label>
          </div>

          <CategoryPicker
            items={categories}
            value={categoryId}
            select={setCategoryId}
            save={onCreateCategory}
          />

          <label>
            Wiederholung
            <select
              value={recurrenceType}
              onChange={(event) =>
                setRecurrenceType(event.target.value as RecurrenceType)
              }
            >
              {Object.entries(recurrenceLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>

          {recurrenceType === 'custom' && (
            <div className="form-grid">
              <label>
                Intervall
                <input
                  type="number"
                  min="1"
                  max="365"
                  value={interval}
                  onChange={(event) => setInterval(Number(event.target.value))}
                />
              </label>
              <label>
                Einheit
                <select
                  value={unit}
                  onChange={(event) =>
                    setUnit(event.target.value as CustomRecurrenceUnit)
                  }
                >
                  <option value="days">Tage</option>
                  <option value="weeks">Wochen</option>
                  <option value="months">Monate</option>
                </select>
              </label>
            </div>
          )}

          <p className="form-help">
            Wiederkehrende Aufgaben orientieren sich am ursprünglichen
            Fälligkeitsdatum. Verspätetes Abhaken verschiebt den Termin nicht.
          </p>

          {reminder.control}
          <div className="modal-actions">
            <button
              type="button"
              className="button secondary"
              onClick={onClose}
            >
              Abbrechen
            </button>
            <button type="submit" className="button primary">
              Speichern
            </button>
          </div>
        </form>
      </section>
    </ModalLayer>
  )
}
