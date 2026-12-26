import { themeColor } from '../components/themeColor'
import {ModalLayer} from '../components/ModalLayer'
import { useState } from 'react'
import { X } from 'lucide-react'
import type { SportActivity, SportCategory } from '../types/sport'
import { toDateKey } from '../lib/sportStats'
import { IconPicker, HabitIcon } from './HabitIcon'
import { sports } from '../data/templates'

interface SportFormProps {
  activity?: SportActivity
  categories: SportCategory[]
  initialDate?: string
  onSave: (activity: SportActivity) => void
  onCreateCategory: (name: string, color: string, icon: string) => SportCategory
  onClose: () => void
}

const defaultDate = toDateKey(new Date())

export function SportForm({
  activity,
  categories,
  initialDate,
  onSave,
  onCreateCategory,
  onClose,
}: SportFormProps) {
  const [categoryId, setCategoryId] = useState(
    activity?.categoryId ?? categories.find((c) => !c.archived)?.id ?? '',
  )
  const [date, setDate] = useState(activity?.date ?? initialDate ?? defaultDate)
  const [duration, setDuration] = useState(
    activity?.durationMinutes?.toString() ?? '',
  )
  const [notes, setNotes] = useState(activity?.notes ?? '')
  const [query, search] = useState('')
  const [newCategoryName, setNewCategoryName] = useState('')
  const [newCategoryColor, setNewCategoryColor] = useState(themeColor)
  const [newCategoryIcon, setNewCategoryIcon] = useState('Sparkles')

  function save(event: React.FormEvent) {
    event.preventDefault()
    let selectedCategory = categoryId
    if (newCategoryName.trim()) {
      const existing = categories.find(
        (c) => c.name.toLowerCase() === newCategoryName.trim().toLowerCase(),
      )
      if (existing?.archived) {
        alert(
          'Bitte die vorhandene Sportart zuerst im Sportbereich wiederherstellen.',
        )
        return
      }
      selectedCategory =
        existing?.id ??
        onCreateCategory(
          newCategoryName.trim(),
          newCategoryColor,
          newCategoryIcon,
        ).id
    }
    if (!selectedCategory) return

    const now = new Date().toISOString()
    onSave({
      id: activity?.id ?? crypto.randomUUID(),
      categoryId: selectedCategory,
      date,
      durationMinutes: duration ? Number(duration) : undefined,
      notes: notes.trim(),
      createdAt: activity?.createdAt ?? now,
      updatedAt: now,
    })
  }

  return (
    <ModalLayer title="Training" close={onClose}>
      <section
        className="modal"
                        aria-labelledby="sport-form-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal-heading">
          <div>
            <p className="eyebrow">
              {activity ? 'Einheit bearbeiten' : 'Neue Sporteinheit'}
            </p>
            <h2 id="sport-form-title">
              {activity ? 'Sporteinheit bearbeiten' : 'Sporteinheit hinzufügen'}
            </h2>
          </div>
          <button type="button" className="icon-button" aria-label="Schließen" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={save}>
          <label>
            Sportart
            <select
              value={categoryId}
              onChange={(event) => {
                setCategoryId(event.target.value)
                setNewCategoryName('')
              }}
              required={!newCategoryName.trim()}
            >
              <option value="">Vorlage oder eigene Sportart wählen</option>
              {categories
                .filter((c) => !c.archived || c.id === activity?.categoryId)
                .map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
            </select>
          </label>

          <div className="form-grid">
            <label>
              Datum
              <input
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                required
              />
            </label>
            <label>
              Dauer in Minuten (optional)
              <input
                type="number"
                min="1"
                max="1440"
                value={duration}
                onChange={(event) => setDuration(event.target.value)}
                placeholder="z. B. 60"
              />
            </label>
          </div>

          <label>
            Notizen (optional)
            <textarea
              rows={3}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Kurze Notiz..."
            />
          </label>

          <fieldset className="sport-category-fieldset">
            <legend>Neue Sportart</legend>
            <details className="studio">
              <summary>Aus Vorlagen wählen</summary>
              <input
                aria-label="Sportart oder Gruppe suchen" placeholder="Sportart oder Gruppe suchen"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              <div className="choices">
                {sports
                  .filter(
                    (t) =>
                      (t.group + ' ' + t.name)
                        .toLowerCase()
                        .includes(query.toLowerCase()) &&
                      !categories.some(
                        (c) => c.name.toLowerCase() === t.name.toLowerCase(),
                      ),
                  )
                  .map((t) => (
                    <button
                      type="button"
                      key={t.name}
                      aria-pressed={newCategoryName === t.name}
                      onClick={() => {
                        setCategoryId('')
                        setNewCategoryName(t.name)
                        setNewCategoryColor(t.color)
                        setNewCategoryIcon(t.icon)
                      }}
                    >
                      <HabitIcon name={t.icon} />
                      {t.name}
                    </button>
                  ))}
              </div>
            </details>
            <div className="form-grid sport-category-grid">
              <label>
                Name
                <input
                  value={newCategoryName}
                  onChange={(event) => {
                    setNewCategoryName(event.target.value)
                    setCategoryId('')
                  }}
                  placeholder="z. B. Kletterhalle"
                />
              </label>
              <label>
                Farbe
                <input
                  type="color"
                  value={newCategoryColor}
                  onChange={(event) => setNewCategoryColor(event.target.value)}
                />
              </label>
            </div>
            <IconPicker
              color={newCategoryColor}
              value={newCategoryIcon}
              onChange={setNewCategoryIcon}
            />
          </fieldset>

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
