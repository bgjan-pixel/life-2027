import { PageHeader } from '../components/PageHeader'
import { useEffect, useRef, useState } from 'react'
import { Pin, Star, ArrowDown, ArrowUp, X } from 'lucide-react'
import { useSpace } from '../hooks/useSpace'
import { HabitIcon, IconPicker } from '../components/HabitIcon'
import { move, type Note } from '../lib/personal'

const colors = ['#ebe5f3', '#fae6e9', '#f9efce', '#dceee5', '#dcebf7']
function blank(): Note {
  const now = new Date().toISOString()
  return {
    id: crypto.randomUUID(),
    title: '',
    text: '',
    category: '',
    items: [],
    icon: 'Book',
    color: colors[0],
    favorite: false,
    pinned: false,
    archived: false,
    createdAt: now,
    updatedAt: now,
    revision: 0,
  }
}
function categories(notes: Note[]) {
  return [
    ...new Set(
      notes
        .filter((n) => !n.deletedAt)
        .map((n) => n.category)
        .filter(Boolean),
    ),
  ].sort()
}
const date = (v: string) =>
  new Date(v).toLocaleString('de-DE', {
    dateStyle: 'short',
    timeStyle: 'short',
  })

export function NoteEditor({
  initial,
  close,
}: {
  initial?: Note
  close: () => void
}) {
  const { space, update } = useSpace()
  const [draft, set] = useState(initial ?? blank)
  const [status, show] = useState('')
  const pending = useRef<Note | null>(null)
  const timeout = useRef<number>(undefined)
  const dialog = useRef<HTMLDialogElement>(null)
  const [persist] = useState(() => () => {
    const n = pending.current
    if (!n) return true
    if (
      !initial &&
      !n.revision &&
      !n.title.trim() &&
      !n.text.trim() &&
      !n.items.length
    )
      return true
    const saved = {
      ...n,
      updatedAt: new Date().toISOString(),
      revision: n.revision + 1,
    }
    if (
      !update((s) => ({
        ...s,
        notes: [saved, ...s.notes.filter((i) => i.id !== n.id)],
      }))
    ) {
      show('Speicherfehler – bitte Inhalt kopieren.')
      return false
    }
    pending.current = null
    set(saved)
    show('Lokal gespeichert')
    return true
  })
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    function leave(e: BeforeUnloadEvent) {
      if (!persist()) {
        e.preventDefault()
        e.returnValue = true
      }
    }
    function navigate(event: HashChangeEvent) {
      if (persist()) return
      event.stopImmediatePropagation()
      history.replaceState(history.state, '', event.oldURL)
    }
    window.addEventListener('hashchange', navigate, true)
    window.addEventListener('beforeunload', leave)
    window.addEventListener('pagehide', persist)
    document.addEventListener('visibilitychange', persist)
    return () => {
      clearTimeout(timeout.current)
      persist()
      el.close()
      window.removeEventListener('hashchange', navigate, true)
      window.removeEventListener('beforeunload', leave)
      window.removeEventListener('pagehide', persist)
      document.removeEventListener('visibilitychange', persist)
    }
  }, [persist])
  function change(patch: Partial<Note>) {
    const next = { ...draft, ...patch }
    pending.current = next
    set(next)
    show('Änderungen ausstehend')
    clearTimeout(timeout.current)
    timeout.current = window.setTimeout(persist, 350)
  }
  function done() {
    if (persist()) close()
  }
  const items = draft.items
  return (
    <dialog
      ref={dialog}
      className="note-editor card"
      aria-label="Notiz"
      onCancel={(e) => {
        e.preventDefault()
        done()
      }}
    >
      <div className="note-tools">
        <strong>Notiz</strong>
        <small role="status">{status}</small>
        <button className="button primary" onClick={done}>
          Fertig
        </button>
      </div>
      <input
        aria-label="Titel"
        placeholder="Titel (optional)"
        value={draft.title}
        onChange={(e) => change({ title: e.target.value })}
      />
      <textarea
        aria-label="Notiztext"
        rows={5}
        placeholder="Was möchtest du festhalten?"
        value={draft.text}
        onChange={(e) => change({ text: e.target.value })}
      />
      {items.map((item, i) => {
        const patch = (values: Partial<typeof item>) =>
          change({
            items: items.map((v) =>
              v.id === item.id ? { ...v, ...values } : v,
            ),
          })
        return (
          <div key={item.id} className="note-line">
            <input
              aria-label="Erledigt"
              type="checkbox"
              checked={item.done}
              onChange={() => patch({ done: !item.done })}
            />
            <input
              aria-label={'Punkt ' + (i + 1)}
              style={{ textDecoration: item.done ? 'line-through' : '' }}
              value={item.text}
              onChange={(e) => patch({ text: e.target.value })}
            />
            <button
              aria-label="Hoch"
              disabled={!i}
              onClick={() => change({ items: move(items, i, -1) })}
            >
              <ArrowUp size={16} />
            </button>
            <button
              aria-label="Runter"
              disabled={i === items.length - 1}
              onClick={() => change({ items: move(items, i, 1) })}
            >
              <ArrowDown size={16} />
            </button>
            <button
              aria-label="Punkt entfernen"
              onClick={() => change({ items: items.filter((v) => v !== item) })}
            >
              <X size={16} />
            </button>
          </div>
        )
      })}
      <button
        onClick={() =>
          change({
            items: [
              ...items,
              { text: '', id: crypto.randomUUID(), done: false },
            ],
          })
        }
      >
        + Listenpunkt
      </button>
      <input
        aria-label="Kategorie"
        placeholder="Kategorie wählen oder erstellen"
        list="note-categories"
        value={draft.category}
        onChange={(e) => change({ category: e.target.value })}
      />
      <datalist id="note-categories">
        {categories(space.notes).map((c) => (
          <option key={c}>{c}</option>
        ))}
      </datalist>
      <div className="note-tools">
        {colors.map((color, i) => (
          <button
            key={color}
            style={{
              background: color,
              borderRadius: '50%',
              width: 34,
              height: 34,
              border: draft.color === color ? '2px solid var(--ink)' : 'none',
            }}
            aria-label={'Farbe ' + (i + 1)}
            onClick={() => change({ color })}
          />
        ))}
      </div>
      <details>
        <summary>Symbol wählen</summary>
        <IconPicker
          value={draft.icon}
          color={draft.color}
          onChange={(icon) => change({ icon })}
        />
      </details>
      <small>
        Erstellt {date(draft.createdAt)} · Geändert {date(draft.updatedAt)}
      </small>
    </dialog>
  )
}

export function NotesPage() {
  const { space, update } = useSpace()
  const [editor, edit] = useState<Note | 'new'>()
  const [query, search] = useState('')
  const [category, filter] = useState('')
  const [view, choose] = useState('Notizen')
  const trash = view === 'Papierkorb'
  const notes = space.notes
    .filter(
      (n) =>
        (trash
          ? !!n.deletedAt
          : !n.deletedAt &&
            n.archived === (view === 'Archiv') &&
            (view !== 'Favoriten' || n.favorite)) &&
        (!category || n.category === category) &&
        [n.title, n.text, n.category, ...n.items.map((i) => i.text)]
          .join(' ')
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort(
      (a, b) =>
        Number(b.pinned) - Number(a.pinned) ||
        b.updatedAt.localeCompare(a.updatedAt),
    )
  return (
    <div className="page">
      <PageHeader>
        <h1>Notizen</h1>
        <button className="button primary" onClick={() => edit('new')}>
          Neue Notiz
        </button>
      </PageHeader>
      <div className="note-tools">
        <input
          type="search"
          aria-label="Notizen durchsuchen" placeholder="Notizen durchsuchen"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <select
          aria-label="Kategorie filtern"
          value={category}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">Alle Kategorien</option>
          {categories(space.notes).map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        {['Notizen', 'Favoriten', 'Archiv', 'Papierkorb'].map((v) => (
          <button
            key={v}
            aria-pressed={view === v}
            onClick={() => {
              choose(v)
              filter('')
            }}
          >
            {v}
          </button>
        ))}
      </div>
      {!notes.length && (
        <p className="empty-state">Keine Notizen in dieser Ansicht.</p>
      )}
      <div className="notes">
        {notes.map((n) => {
          function patch(values: Partial<Note>) {
            update((s) => ({
              ...s,
              notes: s.notes.map((v) =>
                v.id === n.id
                  ? {
                      ...v,
                      ...values,
                      updatedAt: new Date().toISOString(),
                      revision: v.revision + 1,
                    }
                  : v,
              ),
            }))
          }
          return (
            <article
              className="card"
              key={n.id}
              style={
                {
                  background: "color-mix(in srgb, var(--note-color) 20%, var(--surface))",
                  '--note-color': n.color,
                } as React.CSSProperties
              }
            >
              <button
                className="note-content"
                disabled={trash}
                onClick={() => edit(n)}
              >
                <HabitIcon name={n.icon} />
                <strong>{n.title || 'Ohne Titel'}</strong>
                {n.text.slice(0, 320)}
                {n.text.length > 320 ? '…' : ''}
                {n.items.map((i) => (
                  <span key={i.id}>
                    {i.done ? <del>✓ {i.text}</del> : '□ ' + i.text}
                  </span>
                ))}
                <small>
                  {n.category} · {date(n.updatedAt)}
                </small>
              </button>
              <div className="note-tools">
                {trash ? (
                  <button
                    onClick={() =>
                      patch({ deletedAt: undefined, archived: false })
                    }
                  >
                    Wiederherstellen
                  </button>
                ) : (
                  <>
                    <button
                      aria-label="Anheften"
                      aria-pressed={n.pinned}
                      onClick={() => patch({ pinned: !n.pinned })}
                    >
                      <Pin size={17} />
                    </button>
                    <button
                      aria-label="Favorit"
                      aria-pressed={n.favorite}
                      onClick={() => patch({ favorite: !n.favorite })}
                    >
                      <Star size={17} />
                    </button>
                    <button onClick={() => patch({ archived: !n.archived })}>
                      {n.archived ? 'Zurückholen' : 'Archivieren'}
                    </button>
                    <button
                      onClick={() =>
                        patch({ deletedAt: new Date().toISOString() })
                      }
                    >
                      Löschen
                    </button>
                  </>
                )}
              </div>
            </article>
          )
        })}
      </div>
      {editor && (
        <NoteEditor
          initial={editor === 'new' ? undefined : editor}
          close={() => edit(undefined)}
        />
      )}
    </div>
  )
}
