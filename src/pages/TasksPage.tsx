import { useState } from 'react'
import { BarChart3, Plus } from 'lucide-react'
import { TaskCard } from '../components/TaskCard'
import { TaskCalendar } from '../components/TaskCalendar'
import { TaskForm } from '../components/TaskForm'
import {
  getCompletedOccurrenceKeys,
  getNextOccurrence,
  getOutstandingOccurrence,
  toDateKey,
} from '../lib/taskRecurrence'
import { getTasksForView } from '../lib/taskSelectors'
import type {
  Task,
  TaskCategory,
  TaskFilters,
  TaskPriority,
  TaskView,
} from '../types/task'

interface TasksPageProps {
  tasks: Task[]
  categories: TaskCategory[]
  onSave: (task: Task) => void
  onDelete: (taskId: string) => void
  onToggle: (task: Task, date: string) => void
  onCreateCategory: (name: string) => TaskCategory
  onNavigate: (page: 'statistics') => void
}

const views: { id: TaskView; label: string }[] = [
  { id: 'today', label: 'Heute' },
  { id: 'upcoming', label: 'Anstehend' },
  { id: 'overdue', label: 'Überfällig' },
  { id: 'all', label: 'Alle Aufgaben' },
  { id: 'recurring', label: 'Wiederkehrend' },
  { id: 'completed', label: 'Erledigt' },
  { id: 'calendar', label: 'Kalender' },
]

const today = toDateKey(new Date())

export function TasksPage({
  tasks,
  categories,
  onSave,
  onDelete,
  onToggle,
  onCreateCategory,
  onNavigate,
}: TasksPageProps) {
  const [view, setView] = useState<TaskView>('today')
  const [filters, setFilters] = useState<TaskFilters>({})
  const [editing, setEditing] = useState<Task | undefined>()
  const [formOpen, setFormOpen] = useState(false)
  const filteredTasks = getTasksForView(tasks, view, today, filters)

  function createTask() {
    setEditing(undefined)
    setFormOpen(true)
  }

  function editTask(task: Task) {
    setEditing(task)
    setFormOpen(true)
  }

  function occurrenceForTask(task: Task): string {
    if (view === 'completed') {
      return [...task.completionHistory].sort(
        (a, b) => b.occurrenceDate.localeCompare(a.occurrenceDate),
      )[0]?.occurrenceDate ?? task.dueDate
    }
    return (
      getOutstandingOccurrence(task, today) ??
      getNextOccurrence(task, today) ??
      task.dueDate
    )
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Aufgaben</p>
          <h1>Meine Aufgaben</h1>
          <p className="page-subtitle">
            Einmalige und wiederkehrende Termine an einem Ort.
          </p>
        </div>
        <button type="button" className="button primary" onClick={createTask}>
          <Plus size={18} />
          Aufgabe erstellen
        </button>
        <button
          type="button"
          className="button secondary"
          onClick={() => onNavigate('statistics')}
        >
          <BarChart3 size={18} /> Statistiken
        </button>
      </header>

      <div className="task-view-tabs" aria-label="Aufgabenansichten">
        {views.map((item) => (
          <button
            key={item.id}
            type="button"
            className={view === item.id ? 'active' : ''}
            onClick={() => setView(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <section className="task-filter-card card">
        <div className="task-filter-grid">
          <label>
            Kategorie
            <select
              value={filters.categoryId ?? ''}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  categoryId: event.target.value || undefined,
                }))
              }
            >
              <option value="">Alle Kategorien</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Priorität
            <select
              value={filters.priority ?? ''}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  priority:
                    (event.target.value as TaskPriority) || undefined,
                }))
              }
            >
              <option value="">Alle Prioritäten</option>
              <option value="low">Niedrig</option>
              <option value="medium">Mittel</option>
              <option value="high">Hoch</option>
            </select>
          </label>
          <label>
            Von
            <input
              type="date"
              value={filters.fromDate ?? ''}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  fromDate: event.target.value || undefined,
                }))
              }
            />
          </label>
          <label>
            Bis
            <input
              type="date"
              value={filters.toDate ?? ''}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  toDate: event.target.value || undefined,
                }))
              }
            />
          </label>
        </div>
      </section>

      {view === 'calendar' ? (
        <TaskCalendar
          tasks={tasks}
          categories={categories}
          onToggle={onToggle}
        />
      ) : (
        <section className="task-list">
          {filteredTasks.map((task) => {
            const occurrenceDate = occurrenceForTask(task)
            const completed = getCompletedOccurrenceKeys(task).has(
              occurrenceDate,
            )
            return (
              <TaskCard
                key={task.id}
                task={task}
                occurrenceDate={occurrenceDate}
                categories={categories}
                completed={completed}
                onToggle={() => onToggle(task, occurrenceDate)}
                onEdit={() => editTask(task)}
                onDelete={() => onDelete(task.id)}
              />
            )
          })}
          {filteredTasks.length === 0 && (
            <div className="empty-state">
              Keine Aufgaben in dieser Ansicht.
            </div>
          )}
        </section>
      )}

      {formOpen && (
        <TaskForm
          task={editing}
          categories={categories}
          onSave={(task) => {
            onSave(task)
            setFormOpen(false)
            setEditing(undefined)
          }}
          onCreateCategory={onCreateCategory}
          onClose={() => setFormOpen(false)}
        />
      )}
    </div>
  )
}
