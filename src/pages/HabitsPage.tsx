import { EmptyState } from '../components/EmptyState'
import { PageHeader } from '../components/PageHeader'
import { useState } from 'react'
import { BarChart3, Plus } from 'lucide-react'
import { HabitCard } from '../components/HabitCard'
import { HabitEntryModal } from '../components/HabitEntryModal'
import { HabitForm } from '../components/HabitForm'
import { getTodayKey } from '../lib/date'
import type { Habit } from '../types/habit'

interface HabitsPageProps {
  habits: Habit[]
  onSave: (habit: Habit) => void
  onToggleEntry: (habitId: string, date: string, amount?:number) => void
  onArchive: (habitId: string) => void
  onDelete: (habitId: string) => void
  onNavigate: (page: 'statistics') => void
}

export function HabitsPage({
  habits,
  onSave,
  onToggleEntry,
  onArchive,
  onDelete,
  onNavigate,
}: HabitsPageProps) {
  const [editing, setEditing] = useState<Habit | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [entryId, setEntryHabit] = useState<string|null>(null)
  const entryHabit=habits.find(h=>h.id===entryId)
  const today = getTodayKey()
  const active = habits.filter((habit) => !habit.isArchived)
  const archived = habits.filter((habit) => habit.isArchived)

  function edit(habit: Habit) {
    setEditing(habit)
    setFormOpen(true)
  }

  function closeForm() {
    setEditing(null)
    setFormOpen(false)
  }

  function save(habit: Habit) {
    onSave(habit)
    closeForm()
  }

  return (
    <div className="page">
      <PageHeader>
        <div>
          <p className="eyebrow">Habit-System</p>
          <h1>Meine Habits</h1>
          <p className="page-subtitle">
            Individuelle Ziele, Häufigkeiten und Einträge.
          </p>
        </div>
        <button
          type="button"
          className="button primary"
          onClick={() => {
            setEditing(null)
            setFormOpen(true)
          }}
        >
          <Plus size={18} />
          Habit hinzufügen
        </button>
        <button
          type="button"
          className="button secondary"
          onClick={() => onNavigate('statistics')}
        >
          <BarChart3 size={18} />
          Statistiken
        </button>
      </PageHeader>

      <section className="habit-section">
        <div className="section-heading">
          <h2>Aktive Habits</h2>
          <span>{active.length} {active.length===1?'Habit':'Habits'}</span>
        </div>
        <div className="habit-grid">
          {active.map((habit) => (
            <HabitCard
              key={habit.id}
              habit={habit}
              isDoneToday={habit.entries.includes(today)}
              onToggleToday={() => onToggleEntry(habit.id, today)}
              onEdit={() => edit(habit)}
              onEntries={() => setEntryHabit(habit.id)}
              onArchive={() => onArchive(habit.id)}
              onDelete={() => onDelete(habit.id)}
            />
          ))}
          {active.length === 0 && (
            <EmptyState kind="habits" title="Noch keine aktiven Habits" hint="Starte mit einer kleinen Gewohnheit und wähle ihren Rhythmus." action={['Neuer Habit',()=>{setEditing(null);setFormOpen(true)}]}/>
          )}
        </div>
      </section>

      {archived.length > 0 && (
        <section className="habit-section">
          <div className="section-heading">
            <h2>Archiviert</h2>
            <span>{archived.length} {archived.length===1?'Habit':'Habits'}</span>
          </div>
          <div className="habit-grid">
            {archived.map((habit) => (
              <HabitCard
                key={habit.id}
                habit={habit}
                isDoneToday={habit.entries.includes(today)}
                onToggleToday={() => onToggleEntry(habit.id, today)}
                onEdit={() => edit(habit)}
                onEntries={() => setEntryHabit(habit.id)}
                onArchive={() => onArchive(habit.id)}
                onDelete={() => onDelete(habit.id)}
              />
            ))}
          </div>
        </section>
      )}

      {formOpen && (
        <HabitForm habit={editing ?? undefined} onSave={save} onClose={closeForm} />
      )}
      {entryHabit && (
        <HabitEntryModal
          habit={entryHabit}
          onToggleEntry={(date,amount) => onToggleEntry(entryHabit.id, date,amount)}
          onClose={() => setEntryHabit(null)}
        />
      )}
    </div>
  )
}
