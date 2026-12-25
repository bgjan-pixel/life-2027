import { useState } from 'react'
import { ManagerDialog } from './ManagerDialog'
import { IconPicker } from './HabitIcon'
import type { SportActivity, SportCategory } from '../types/sport'

export function SportManager({
  items,
  activities,
  save,
}: {
  items: SportCategory[]
  activities: SportActivity[]
  save: (next: SportCategory[]) => void
}) {
  const [draft, set] = useState<SportCategory>()
  const index = items.findIndex((i) => i.id === draft?.id)
  const original = items[index]
  function move(offset: number) {
    const next = [...items]
    next.splice(index, 1)
    next.splice(index + offset, 0, original)
    save(next)
  }
  function update(item: SportCategory) {
    save(items.map((c) => (c.id === item.id ? item : c)))
    set(item)
  }
  return (
    <ManagerDialog title="Sportarten verwalten">
      <select
        aria-label="Sportart bearbeiten"
        value={draft?.id ?? ''}
        onChange={(e) => set(items.find((c) => c.id === e.target.value))}
      >
        <option value="">Sportart auswählen</option>
        {items.map((i) => (
          <option key={i.id} value={i.id}>
            {i.name}
            {i.archived ? ' · Archiv' : ''}
          </option>
        ))}
      </select>
      {draft && original && (
        <>
          <label>
            Name
            <input
              value={draft.name}
              onChange={(e) => set({ ...draft, name: e.target.value })}
            />
          </label>
          <label>
            Farbe
            <input
              type="color"
              value={draft.color}
              onChange={(e) => set({ ...draft, color: e.target.value })}
            />
          </label>
          <IconPicker
            value={draft.icon}
            color={draft.color}
            onChange={(icon) => set({ ...draft, icon })}
          />
          <div className="choices">
            <button
              disabled={
                !draft.name.trim() ||
                items.some(
                  (c) =>
                    c.id !== draft.id &&
                    c.name.toLowerCase() === draft.name.trim().toLowerCase(),
                )
              }
              onClick={() => update({ ...draft, name: draft.name.trim() })}
            >
              Änderungen speichern
            </button>
            <button disabled={index === 0} onClick={() => move(-1)}>
              Nach oben
            </button>
            <button
              disabled={index === items.length - 1}
              onClick={() => move(1)}
            >
              Nach unten
            </button>
            <button
              onClick={() =>
                update({ ...original, archived: !original.archived })
              }
            >
              {original.archived ? 'Wiederherstellen' : 'Archivieren'}
            </button>
            {!activities.some((a) => a.categoryId === draft.id) && (
              <button
                onClick={() => {
                  if (confirm('Unbenutzte Sportart löschen?')) {
                    save(items.filter((c) => c.id !== draft.id))
                    set(undefined)
                  }
                }}
              >
                Löschen
              </button>
            )}
          </div>
        </>
      )}
    </ManagerDialog>
  )
}
