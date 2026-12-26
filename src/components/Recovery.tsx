import { useState } from 'react'
import { Trash2, RotateCcw, Undo2, X } from 'lucide-react'
import { useSpace } from '../hooks/useSpace'
import { bin } from '../lib/recovery'
import { modules } from '../lib/modules'
import { toggle } from '../lib/personal'

export function UndoToast() {
  const { history, undo, dismiss } = useSpace()
  const item = history[0]
  if (!item) return null
  return (
    <aside className="undo" role="status">
      <span>
        {item.label} {history.length > 1 ? '(' + history.length + ')' : ''}
      </span>
      <button onClick={() => undo(item)}>
        <Undo2 size={16} />
        Rückgängig
      </button>
      <button aria-label="Meldung schließen" onClick={() => dismiss(item.id)}>
        <X size={16} />
      </button>
    </aside>
  )
}
export function Trash() {
  const profile = useSpace()
  const items = bin(profile)
  const [query, search] = useState('')
  const [area, select] = useState('')
  const [selection, choose] = useState<string[]>([])
  const visible = items.filter(
    (v) =>
      (!area || v.area === area) &&
      v.title.toLowerCase().includes(query.trim().toLowerCase()),
  )
  const keys = visible
    .filter((v) => selection.includes(v.key))
    .map((v) => v.key)
  function apply(ids: string[], purge = false, all = false) {
    if (!ids.length) return
    if (
      purge &&
      !window.confirm(
        (all
          ? 'Gesamten Papierkorb dieses Profils leeren und alle ' +
            ids.length +
            ' Einträge'
          : '„' + items.find((v) => v.key === ids[0])?.title + '“') +
          ' endgültig löschen? Dies kann nicht rückgängig gemacht werden.',
      )
    )
      return
    if (profile.manage(ids, purge)) choose([])
  }
  return (
    <details name="settings" className="card studio trash">
      <summary>
        <Trash2 size={19} />
        Papierkorb ({items.length})
      </summary>
      <p>
        Einträge bleiben bis zur endgültigen Löschung erhalten.
        Wiederhergestellte Tracker-Einträge sind im gemeinsamen lokalen Bestand
        sichtbar.
      </p>
      <div className="note-tools">
        <input
          type="search"
          aria-label="Papierkorb durchsuchen" placeholder="Papierkorb durchsuchen"
          value={query}
          onChange={(e) => {
            search(e.target.value)
            choose([])
          }}
        />
        <select
          aria-label="Papierkorb filtern"
          value={area}
          onChange={(e) => {
            select(e.target.value)
            choose([])
          }}
        >
          <option value="">Alle Bereiche</option>
          {[...new Set(items.map((v) => v.area))].map((id) => (
            <option key={id} value={id}>
              {modules[id].label}
            </option>
          ))}
        </select>
        <button disabled={!keys.length} onClick={() => apply(keys)}>
          Auswahl wiederherstellen ({keys.length})
        </button>
      </div>
      {!visible.length && <p>Keine gelöschten Einträge gefunden.</p>}
      {visible.map((v) => {
        const Icon = modules[v.area].icon
        return (
          <article key={v.key}>
            <label>
              <input
                type="checkbox"
                checked={selection.includes(v.key)}
                onChange={() => choose(toggle(selection, v.key))}
              />
              <Icon size={17} />
              {v.title}
            </label>
            <small>
              {modules[v.area].label} · Gelöscht am{' '}
              {new Date(v.date).toLocaleString('de-DE')}
            </small>
            <div className="note-tools">
              <button onClick={() => apply([v.key])}>
                <RotateCcw size={15} />
                Wiederherstellen
              </button>
              <button onClick={() => apply([v.key], true)}>
                Endgültig löschen
              </button>
            </div>
          </article>
        )
      })}
      <button
        disabled={!items.length}
        onClick={() =>
          apply(
            items.map((v) => v.key),
            true,
            true,
          )
        }
      >
        Papierkorb vollständig leeren
      </button>
    </details>
  )
}
