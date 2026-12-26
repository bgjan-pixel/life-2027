import { PageHeader } from '../components/PageHeader'
import {ModalLayer} from '../components/ModalLayer'
import {Batch} from '../components/Batch'
import { useReminder } from '../components/Reminder'
import { useEffect,useMemo, useRef, useState } from 'react'
import { useClock } from '../hooks/useClock'
import { Search, ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react'
import {
  addDays,
  fromDateKey,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  toDateKey,
  getTodayKey,
  formatShortDate,
} from '../lib/date'
import { modules, registered } from '../lib/modules'
import {
  project,
  review,
  schoolWeek,
  type Entry,
  type Source,
} from '../lib/planner'
import type { Appointment, Journal } from '../lib/personal'
import { useSpace } from '../hooks/useSpace'
type Props = { data: Source; open: (e: Entry) => void }
function Hit({ value, q }: { value: string; q: string }) {
  const at = value.toLowerCase().indexOf(q)
  return at < 0 || !q ? (
    <>{value}</>
  ) : (
    <>
      {value.slice(0, at)}
      <mark>{value.slice(at, at + q.length)}</mark>
      {value.slice(at + q.length)}
    </>
  )
}
function Row({
  item,
  open,
  q = '',
}: {
  item: Entry
  open: Props['open']
  q?: string
}) {
  const Icon = modules[item.area].icon
  const detail = [item.category, item.extra].filter(Boolean).join(' · ')
  return (
    <button
      className="agenda-row"
      data-area={item.area}
      onClick={() => open(item)}
    >
      <Icon size={17} />
      <span>
        {item.time} {item.priority === 'high' ? '! ' : ''}
        <Hit value={item.title} q={q} />
        {q && detail && (
          <small>
            <Hit value={detail} q={q} />
          </small>
        )}
      </span>
      <small>
        {item.done
          ? 'Erledigt'
          : item.kind === 'event' && item.area === 'sport'
            ? 'Training geplant'
            : item.kind === 'task'
              ? 'Offen'
              : ''}
      </small>
    </button>
  )
}
export function Lookup({ data, open }: Props) {
  const { space } = useSpace()
  const modal = useRef<HTMLDialogElement>(null)
  const [query, search] = useState('')
  const q = query.trim().toLowerCase()
  function show() {
    if (!document.querySelector('dialog[open],.modal-backdrop'))
      modal.current?.showModal()
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        show()
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  const hits = q
    ? project(data, space).filter((v) =>
        [v.title, v.extra, v.category].some((t) =>
          t?.toLowerCase().includes(q),
        ),
      )
    : []
  return (
    <>
      <button className="button secondary lookup" onClick={show}>
        <Search size={17} />
        Suche
      </button>
      <dialog
        ref={modal}
        aria-label="Einträge suchen"
        className="card note-editor"
        onClose={() => search('')}
        onKeyDown={(e) => {
          const buttons = [
            ...e.currentTarget.querySelectorAll<HTMLButtonElement>(
              '.agenda-row',
            ),
          ]
          const i = buttons.indexOf(document.activeElement as HTMLButtonElement)
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            buttons[
              (i + (e.key === 'ArrowDown' ? 1 : -1) + buttons.length) %
                buttons.length
            ]?.focus()
          }
          if (
            e.key === 'Enter' &&
            i < 0 &&
            e.target instanceof HTMLInputElement
          ) {
            e.preventDefault()
            buttons[0]?.click()
          }
        }}
      >
        <input
          aria-label="Globale Suche"
          placeholder="Alle Bereiche durchsuchen"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        {q && !hits.length && (
          <p>Keine passenden Einträge in deinen aktiven Bereichen.</p>
        )}
        {registered(space)
          .filter((m) => m.active && m.search)
          .map((m) => {
            const group = hits.filter((h) => h.area === m.id)
            return group.length ? (
              <section key={m.id}>
                <h2>{m.label}</h2>
                <Batch rows={group} key={q} step={25}>{(item) => (
                  <Row
                    key={item.kind + item.id}
                    item={item}
                    q={q}
                    open={(v) => {
                      modal.current?.close()
                      open(v)
                    }}
                  />
                )}</Batch>
              </section>
            ) : null
          })}
        <button onClick={() => modal.current?.close()}>Schließen</button>
      </dialog>
    </>
  )
}
export function EventForm({
  item,
  date = getTodayKey(),
  close,
}: {
  item?: Appointment
  date?: string
  close: () => void
}) {
  const { space, update } = useSpace()
  const reminder = useReminder('event', item?.id)
  const [start, set] = useState(item?.date ?? date)
  const [end, until] = useState(item?.end ?? date)
  const [all, day] = useState(!item?.time)
  const [error, warn] = useState('')
  return (
    <ModalLayer title="Kalendertermin" close={close}>
      <form
        className="modal"
        onSubmit={(e) => {
          e.preventDefault()
          const form = new FormData(e.currentTarget)
          const v = (key: string) => String(form.get(key) ?? '')
          const entry: Appointment = {
            id: reminder.id,
            date: start,
            end,
            time: all ? undefined : v('time'),
            title: v('title').trim(),
            category: v('category').trim(),
            priority: v('priority') as Appointment['priority'],
            training: form.has('training'),
            repeat: v('repeat') as Appointment['repeat'],
            revision: (item?.revision ?? 0) + 1,
            updatedAt: new Date().toISOString(),
          }
          if (!entry.title) {
            warn('Bitte einen Titel eingeben.')
            return
          }
          reminder.save(() => {
            if (
              update((s) => ({
                ...s,
                events: [
                  ...(s.events ?? []).filter((a) => a.id !== entry.id),
                  entry,
                ],
              }))
            )
              close()
            else warn('Termin konnte nicht gespeichert werden.')
          })
        }}
      >
        <h2>{item ? 'Termin bearbeiten' : 'Neuer Termin'}</h2>
        <label>
          Titel
          <input name="title" required defaultValue={item?.title} />
        </label>
        <label>
          Beginn
          <input
            type="date"
            required
            min="1900-01-01"
            max="2199-12-31"
            value={start}
            onChange={(e) => {
              set(e.target.value)
              if (end < e.target.value || start === end) until(e.target.value)
            }}
          />
        </label>
        <label>
          Ende
          <input
            type="date"
            required
            min={start}
            max="2199-12-31"
            value={end}
            onChange={(e) => until(e.target.value)}
          />
        </label>
        <label>
          <input type="checkbox" checked={all} onChange={() => day(!all)} />
          Ganztägig
        </label>
        {!all && (
          <label>
            Uhrzeit
            <input type="time" required name="time" defaultValue={item?.time} />
          </label>
        )}
        <label>
          Wiederholung
          <select name="repeat" defaultValue={item?.repeat}>
            {Object.entries({
              once: 'Einmalig',
              daily: 'Täglich',
              weekly: 'Wöchentlich',
              biweekly: 'Alle zwei Wochen',
              monthly: 'Monatlich',
              yearly: 'Jährlich',
            }).map(([v, t]) => (
              <option key={v} value={v}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <label>
          Kategorie
          <input name="category" defaultValue={item?.category} />
        </label>
        {!space.hidden.includes('sport') && (
          <label>
            <input
              type="checkbox"
              name="training"
              defaultChecked={item?.training}
            />
            Geplantes Training
          </label>
        )}
        <label>
          Priorität
          <select name="priority" defaultValue={item?.priority ?? 'medium'}>
            <option value="low">Niedrig</option>
            <option value="medium">Mittel</option>
            <option value="high">Hoch</option>
          </select>
        </label>
        {item && item.repeat !== 'once' && (
          <small>Änderungen gelten für die gesamte Serie.</small>
        )}
        {error && <p role="alert">{error}</p>}
        {reminder.control}
        <div className="modal-actions">
          {item && (
            <button
              type="button"
              onClick={() => {
                if (
                  !window.confirm(
                    'Termin einschließlich aller Wiederholungen in den Papierkorb verschieben?',
                  )
                )
                  return
                const now = new Date().toISOString()
                if (
                  update((s) => ({
                    ...s,
                    events: s.events?.map((v) =>
                      v.id === item.id
                        ? {
                            ...v,
                            deletedAt: now,
                            updatedAt: now,
                            revision: v.revision + 1,
                          }
                        : v,
                    ),
                  }))
                )
                  close()
                else warn('Termin konnte nicht gelöscht werden.')
              }}
            >
              Termin löschen
            </button>
          )}
          <button type="button" onClick={close}>
            Abbrechen
          </button>
          <button type="submit" className="button primary">
            Speichern
          </button>
        </div>
      </form>
    </ModalLayer>
  )
}
const journal: Journal = {
  goal: '',
  notes: '',
  good: '',
  improve: '',
  next: '',
}
export function Planner({ data, open }: Props) {
  const { space, update } = useSpace()
  const now = useClock()
  const [cursor, set] = useState(() => new Date())
  const [view, change] = useState(() => (innerWidth < 700 ? 'Agenda' : 'Monat'))
  const [area, select] = useState('')
  const [category, filter] = useState('')
  const [only, toggle] = useState(false)
  const month = view === 'Monat',
    week = view === 'Woche',
    single = view === 'Tag'
  const monday = toDateKey(startOfWeek(cursor))
  const start = month
    ? startOfMonth(cursor)
    : week
      ? startOfWeek(cursor)
      : cursor
  const end = month
    ? endOfMonth(cursor)
    : week
      ? endOfWeek(cursor)
      : single
        ? cursor
        : addDays(cursor, 13)
  const first=toDateKey(start),last=toDateKey(end)
 const rows=useMemo(()=>project(data,space,{start:first,end:last}),[data,space,first,last])
  const days: string[] = []
  for (let d = start; toDateKey(d) <= toDateKey(end); d = addDays(d, 1))
    days.push(toDateKey(d))
  const selected = rows.filter(
    (v) =>
      (!area || v.area === area) &&
      (!category || v.category === category) &&
      (!only || (v.kind === 'task' && !v.done)),
  )
  const values = space.weeks?.[monday] ?? journal
  function field(id: keyof Journal, label: string) {
    return (
      <label>
        {label}
        <textarea
          value={values[id]}
          onChange={(e) => {
            const value = e.target.value
            update((s) => ({
              ...s,
              weeks: { ...s.weeks, [monday]: { ...values, [id]: value } },
            }))
          }}
        />
      </label>
    )
  }
  function shift(n: number) {
    set(
      month
        ? new Date(cursor.getFullYear(), cursor.getMonth() + n, 1)
        : addDays(cursor, n * (single ? 1 : week ? 7 : 14)),
    )
  }
  function create(date: string) {
    open({ area: 'calendar', kind: 'event', id: '', title: '', date })
  }
  return (
    <div className="page planner">
      <PageHeader>
        <h1>Kalender</h1>
        <button
          className="button primary"
          onClick={() => create(toDateKey(cursor))}
        >
          Termin erstellen
        </button>
      </PageHeader>
      <section className="card">
        <div className="note-tools">
          {['Monat', 'Woche', 'Tag', 'Agenda'].map((v) => (
            <button key={v} aria-pressed={view === v} onClick={() => change(v)}>
              {v}
            </button>
          ))}
        </div>
        <div className="note-tools">
          <button aria-label="Zurück" onClick={() => shift(-1)}>
            <ChevronLeft />
          </button>
          <button onClick={() => set(new Date())}>Heute</button>
          <button aria-label="Weiter" onClick={() => shift(1)}>
            <ChevronRight />
          </button>
          <input
            aria-label="Kalenderdatum"
            type="date"
            value={toDateKey(cursor)}
            onChange={(e) => {
              if (e.target.value) set(fromDateKey(e.target.value))
            }}
          />
          <select
            aria-label="Lebensbereich"
            value={area}
            onChange={(e) => select(e.target.value)}
          >
            <option value="">Alle Bereiche</option>
            {registered(space)
              .filter(
                (m) =>
                  m.active &&
                  ['calendar', 'tasks', 'school', 'habits', 'sport'].includes(
                    m.id,
                  ),
              )
              .map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
          </select>
          <select
            aria-label="Kategorie"
            value={category}
            onChange={(e) => filter(e.target.value)}
          >
            <option value="">Alle Kategorien</option>
            {[...new Set([...rows.map((v) => v.category), category])]
              .filter(Boolean)
              .map((c) => (
                <option key={c}>{c}</option>
              ))}
          </select>
          <label>
            <input
              type="checkbox"
              checked={only}
              onChange={() => toggle(!only)}
            />{' '}
            Nur offene Aufgaben
          </label>
        </div>
        <h2>
          {formatShortDate(days[0])} – {formatShortDate(days.at(-1)!)}
        </h2>
      </section>
      {week && (
        <section className="card">
          <h2>Wochenplanung</h2>
          {field('goal', 'Wochenziele')}
          {field('notes', 'Freie Notizen')}
          {!space.hidden.includes('school') && (
            <button
              onClick={() => update((s) => ({ ...s, weekAnchor: monday }))}
            >
              Schulwoche {schoolWeek(cursor, space)} · als A-Woche festlegen
            </button>
          )}
          <details>
            <summary>Wochenrückblick</summary>
            {review(data, space, monday, now).map((t) => (
              <p key={t}>{t}</p>
            ))}
            {field('good', 'Was lief gut?')}
            {field('improve', 'Was möchte ich verbessern?')}
            {field('next', 'Was ist nächste Woche wichtig?')}
          </details>
        </section>
      )}
      {!selected.length && <p>Keine Einträge für diese Auswahl.</p>}
      <div className={month ? 'month-grid' : 'agenda'}>
        {days.map((date, i) => {
          const items = selected.filter((v) => v.date === date)
          if (!items.length && view === 'Agenda') return null
          return (
            <section
              className="card"
              key={date}
              style={
                month && i === 0
                  ? { gridColumnStart: start.getDay() || 7 }
                  : undefined
              }
            >
              <div className="note-tools">
                <button
                  onClick={() => {
                    set(fromDateKey(date))
                    change('Tag')
                  }}
                >
                  {fromDateKey(date).toLocaleDateString('de-DE', {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                  })}
                </button>
                <button
                  aria-label={'Termin am ' + date}
                  onClick={() => create(date)}
                >
                  <CalendarDays size={16} />
                </button>
              </div>
              <Batch rows={month?items.slice(0,3):items}>{(v) => (
                <Row key={v.kind + v.id} item={v} open={open} />
              )}</Batch>
              {month && items.length > 3 && (
                <button
                  onClick={() => {
                    set(fromDateKey(date))
                    change('Tag')
                  }}
                >
                  Weitere {items.length - 3}
                </button>
              )}
            </section>
          )
        })}
      </div>
    </div>
  )
}
