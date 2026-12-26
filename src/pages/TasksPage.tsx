import { EmptyState } from '../components/EmptyState'
import { PageHeader } from '../components/PageHeader'
import {Batch} from '../components/Batch'
import { iconInk } from '../lib/iconInk'
import { ManagerDialog } from '../components/ManagerDialog'
import { CategoryPicker } from '../components/CategoryPicker'
import { useClock } from '../hooks/useClock'
import { HabitIcon } from '../components/HabitIcon'
import { useState } from 'react'
import { BarChart3, Plus } from 'lucide-react'
import { TaskCard } from '../components/TaskCard'
import { TaskCalendar } from '../components/TaskCalendar'
import { TaskForm } from '../components/TaskForm'
import { toDateKey } from '../lib/taskRecurrence'
import { taskRows } from '../lib/taskSelectors'
import type {
  Task,
  TaskCategory,
  TaskFilters,
  TaskPriority,
  TaskView,
} from '../types/task'

interface TasksPageProps {
  removeCategory: (id: string) => void
  tasks: Task[]
  categories: TaskCategory[]
  onSave: (task: Task) => void
  onDelete: (taskId: string) => void
  onToggle: (task: Task, date: string) => void
  onCreateCategory: (item: TaskCategory) => void
  onNavigate: (page: 'statistics') => void
}

const views: { id: TaskView; label: string }[] = [
  { id: 'today', label: 'Heute' },
  { id: 'upcoming', label: 'Anstehend' },
  { id: 'overdue', label: 'Überfällig' },
  { id: 'all', label: 'Alle offenen' },
  { id: 'recurring', label: 'Wiederkehrend' },
  { id: 'completed', label: 'Erledigt' },
  { id: 'calendar', label: 'Kalender' },
]

export function TasksPage({
  removeCategory,
  tasks,
  categories,
  onSave,
  onDelete,
  onToggle,
  onCreateCategory,
  onNavigate,
}: TasksPageProps) {
  const [view, setView] = useState<TaskView>('today')
  const [categoryQuery, searchCategories] = useState('')
  const [filters, setFilters] = useState<TaskFilters>({})
  const [editing, setEditing] = useState<Task | undefined>()
  const [formOpen, setFormOpen] = useState(false)
  const [query, setQuery] = useState('')
  const filteredTasks = taskRows(
    tasks,
    view,
    toDateKey(useClock()),
    filters,
    query,
  )

  function createTask() {
    setEditing(undefined)
    setFormOpen(true)
  }

  function editTask(task: Task) {
    setEditing(task)
    setFormOpen(true)
  }

  return (
    <div className="page">
      <PageHeader>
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
      </PageHeader>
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
        <div className="task-tools">
          <input
            type="search"
            aria-label="Aufgaben durchsuchen" placeholder="Aufgaben durchsuchen"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <ManagerDialog title="Kategorien verwalten">
            <CategoryPicker
              items={categories}
              value={filters.categoryId ?? ''}
              select={(id) =>
                setFilters({ ...filters, categoryId: id || undefined })
              }
              save={onCreateCategory}
            />{' '}
            <p>
              Farben und Symbole im Aufgabenformular bearbeiten. Verwendete
              Kategorien bleiben beim Archivieren zugeordnet.
            </p>
            {categories.map((c) => {
              const count = tasks.filter((t) => t.categoryId === c.id).length
              return (
                <div key={c.id}>
                  {c.name} · {count} Aufgaben{' '}
                  <button
                    type="button"
                    onClick={() =>
                      onCreateCategory({ ...c, archived: !c.archived })
                    }
                  >
                    {c.archived ? 'Wiederherstellen' : 'Archivieren'}
                  </button>
                  {!count && !c.template && (
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm('Unbenutzte Kategorie löschen?')) {
                          removeCategory(c.id)
                          setFilters({ ...filters, categoryId: undefined })
                        }
                      }}
                    >
                      Löschen
                    </button>
                  )}
                </div>
              )
            })}
          </ManagerDialog>
        </div>
        {!!categories.length && (
          <div className="studio">
            {categories.length > 6 && (
              <input
                aria-label="Kategorien filtern"
                placeholder="Kategorien filtern"
                value={categoryQuery}
                onChange={(e) => searchCategories(e.target.value)}
              />
            )}
            <div className="choices">
              {categories
                .filter((c) =>
                  c.name.toLowerCase().includes(categoryQuery.toLowerCase()),
                )
                .map((c) => (
                  <button
                    type="button"
                    key={c.id}
                    aria-pressed={filters.categoryId === c.id}
                    onClick={() =>
                      setFilters({
                        ...filters,
                        categoryId:
                          filters.categoryId === c.id ? undefined : c.id,
                      })
                    }
                  >
                    <span
                      style={{
                        backgroundColor: c.color,
                        color: iconInk(c.color),
                        padding: 4,
                        borderRadius: 8,
                      }}
                    >
                      <HabitIcon name={c.icon ?? 'Tag'} />
                    </span>
                    {c.name}
                  </button>
                ))}
            </div>
          </div>
        )}
        <div className="task-filter-grid">
          {filters.categoryId && (
            <button
              type="button"
              className="button secondary"
              onClick={() => setFilters({ ...filters, categoryId: undefined })}
            >
              Alle Kategorien
            </button>
          )}
          <label>
            Priorität
            <select
              value={filters.priority ?? ''}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  priority: (event.target.value as TaskPriority) || undefined,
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
            {view === 'completed' ? 'Erledigt von' : 'Von'}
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
            {view === 'completed' ? 'Erledigt bis' : 'Bis'}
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
          <Batch rows={filteredTasks} key={view+query}>{({ task, occurrenceDate, completedAt }) => {
            return (
              <TaskCard
                key={task.id + '-' + occurrenceDate}
                task={task}
                occurrenceDate={occurrenceDate}
                categories={categories}
                completed={!!completedAt}
                onToggle={() => onToggle(task, occurrenceDate)}
                onEdit={() => editTask(task)}
                onDelete={() => onDelete(task.id)}
              />
            )
          }}</Batch>
          {filteredTasks.length === 0 && (
            <EmptyState kind={query?'search':'tasks'} title={query?'Keine passenden Aufgaben':tasks.length?'Keine Aufgaben in dieser Ansicht':'Deine Aufgabenliste ist noch leer'} hint={tasks.length?'Prüfe deine Filter oder wechsle die Ansicht.':'Lege eine Aufgabe mit Termin oder Wiederholung an.'} action={['Neue Aufgabe',createTask]}/>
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
