import { themeColor } from '../components/themeColor'
import { iconInk } from '../lib/iconInk'
import { useState } from 'react'
import { categories } from '../data/templates'
import type { TaskCategory } from '../types/task'
import { HabitIcon, IconPicker } from './HabitIcon'

const blank = () => ({ name: '', color: themeColor(), icon: 'Tag', id: '' })
export function CategoryPicker({
  items,
  value,
  select,
  save,
}: {
  items: TaskCategory[]
  value: string
  select: (id: string) => void
  save: (item: TaskCategory) => void
}) {
  const [q, search] = useState('')
  const [draft, set] = useState<TaskCategory>(blank)
  const available = categories
    .filter(
      (t) =>
        !items.some(
          (i) =>
            i.template === t.name ||
            i.name.toLowerCase() === t.name.toLowerCase(),
        ),
    )
    .map((t) => ({ ...t, id: '', template: t.name }))
  function apply(item: TaskCategory) {
    const next = {
      ...item,
      id: item.id || crypto.randomUUID(),
      name: item.name.trim(),
    }
    save(next)
    if (!next.archived) select(next.id)
    set(blank)
  }
  return (
    <div className="studio">
      <strong>Kategorie</strong>
      <input
        aria-label="Kategorie suchen"
        placeholder="Kategorie suchen"
        value={q}
        onChange={(e) => search(e.target.value)}
      />
      <div className="choices">
        <button type="button" aria-pressed={!value} onClick={() => select('')}>
          Keine
        </button>
        {([...items, ...available] as TaskCategory[])
          .filter(
            (i) =>
              (!i.archived || i.id === value) &&
              i.name.toLowerCase().includes(q.toLowerCase()),
          )
          .map((i) => (
            <button
              type="button"
              key={i.id || i.name}
              aria-pressed={!!value && value === i.id}
              onClick={() => (i.id ? select(i.id) : apply(i))}
            >
              <span
                style={{
                  backgroundColor: i.color,
                  color: iconInk(i.color),
                  padding: 4,
                  borderRadius: 8,
                }}
              >
                <HabitIcon name={i.icon ?? 'Tag'} />
              </span>
              {i.name}
            </button>
          ))}
      </div>
      <details>
        <summary>Eigene Kategorie · Verwalten</summary>
        <select
          aria-label="Kategorie bearbeiten"
          value={draft.id}
          onChange={(e) =>
            set(items.find((i) => i.id === e.target.value) ?? blank())
          }
        >
          <option value="">Neu erstellen</option>
          {items.map((i) => (
            <option key={i.id} value={i.id}>
              {i.name}
              {i.archived ? ' · Archiv' : ''}
            </option>
          ))}
        </select>
        <input
          aria-label="Kategoriename" placeholder="Kategoriename"
          value={draft.name}
          onChange={(e) => set({ ...draft, name: e.target.value })}
        />
        <input
          type="color"
          aria-label="Kategoriefarbe"
          value={draft.color}
          onChange={(e) => set({ ...draft, color: e.target.value })}
        />
        <IconPicker
          value={draft.icon ?? 'Tag'}
          color={draft.color}
          onChange={(icon) => set({ ...draft, icon })}
        />
        <button
          type="button"
          disabled={
            !draft.name.trim() ||
            items.some(
              (i) =>
                i.id !== draft.id &&
                i.name.toLowerCase() === draft.name.trim().toLowerCase(),
            )
          }
          onClick={() => apply({ ...draft, archived: false })}
        >
          Speichern und wählen
        </button>
        {draft.id && !draft.archived && (
          <button
            type="button"
            onClick={() =>
              apply({
                ...items.find((i) => i.id === draft.id)!,
                archived: true,
              })
            }
          >
            Archivieren
          </button>
        )}
      </details>
    </div>
  )
}
