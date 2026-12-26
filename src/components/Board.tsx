import { ModalLayer } from './ModalLayer'
import { PageHeader } from '../components/PageHeader'
import {
  useState,
  useRef,
  useLayoutEffect,
  type PointerEvent,
  type ReactNode,
} from 'react'
import { Grip, Settings2, MoveDiagonal2, SlidersHorizontal } from 'lucide-react'
import {
  labels,
  type Box,
  standard,
  widget,
  type Widget,
  type Card,
} from '../lib/personal'
import { registered } from '../lib/modules'
import { useSpace } from '../hooks/useSpace'

import {
  arrange,
  columns,
  identity,
  preset,
  screenFor,
  normalize,
} from '../lib/grid'
type Drag = {
  key: string
  box: Box
  start: Box
  x: number
  y: number
  scroll: number
  resize: boolean
}
export function Board({
  cards,
  children,
}: {
  cards?: Record<Widget, ReactNode>
  children?: ReactNode
}) {
  const { space, update } = useSpace()
  const [draft, setDraft] = useState<Card[] | null>(null)
  const [history, setHistory] = useState<Card[][]>([])
  const [drag, setDrag] = useState<Drag>()
  const [selected, select] = useState('')
  const board = useRef<HTMLDivElement>(null)
  const [screen, setScreen] = useState(screenFor(window.innerWidth))
  const [heights, measure] = useState<Record<string, number>>({})
  const hasCards = !!cards
  const editing = !!draft
  const layout = draft ?? space.layout ?? standard
  const available = [
    'timer',
    'year',
    'stars',
    ...registered(space)
      .filter((e) => e.active)
      .flatMap((e) => e.widgets),
  ]
  const visible = layout
    .filter((c) => available.includes(c.id) && c.visible !== false)
    .sort((a, b) => Number(b.pinned) - Number(a.pinned))
  const addable = (Object.keys(labels) as Widget[]).filter(
    (id) => available.includes(id) && !visible.some((c) => c.id === id),
  )
  const n = columns[screen]
  const boxes = arrange(visible, screen, drag, heights)
  useLayoutEffect(() => {
    const node = board.current
    if (!node) return
    const observer = new ResizeObserver(() => {
      setScreen(screenFor(node.clientWidth))
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [hasCards, editing])
  const keys = visible.map(identity).join(',')
  useLayoutEffect(() => {
    if (!hasCards || editing) return
    const observer = new ResizeObserver((entries) => {
      measure((previous) => {
        const next = { ...previous }
        for (const e of entries)
          next[(e.target as HTMLElement).dataset.content!] = Math.ceil(
            (e.contentRect.height + 16) / 48,
          )
        return next
      })
    })
    board.current
      ?.querySelectorAll('[data-content]')
      .forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [keys, editing, screen, hasCards])
  function change(next: Card[]) {
    setHistory((list) => [...list.slice(-39), layout])
    setDraft(next)
  }
  function patch(c: Card, p: Partial<Card>) {
    change(layout.map((v) => (v === c ? { ...c, ...p } : v)))
  }
  function position(key: string, box: Box) {
    const placed = arrange(visible, screen, { key, box }, heights)
    change(
      layout.map((c) =>
        placed.has(identity(c))
          ? { ...c, grid: { ...c.grid, [screen]: placed.get(identity(c)) } }
          : c,
      ),
    )
  }
  function pointer(c: Card, resize: boolean) {
    const key = identity(c),
      start = boxes.get(key)!
    return {
      onPointerDown(e: PointerEvent<HTMLButtonElement>) {
        if (!e.isPrimary || e.button !== 0) return
        e.currentTarget.setPointerCapture(e.pointerId)
        setDrag({
          key,
          start,
          box: start,
          x: e.clientX,
          y: e.clientY,
          resize,
          scroll: window.scrollY,
        })
      },
      onPointerMove(e: PointerEvent<HTMLButtonElement>) {
        if (!drag || !e.currentTarget.hasPointerCapture(e.pointerId)) return
        const dx = Math.round(
          ((e.clientX - drag.x) * n) / (board.current!.clientWidth + 16),
        )
        const dy = Math.round(
          (e.clientY - drag.y + window.scrollY - drag.scroll) / 48,
        )
        const b = drag.start
        setDrag({
          ...drag,
          box: normalize(
            c,
            screen,
            resize
              ? { ...b, w: Math.min(n - b.x, b.w + dx), h: b.h + dy }
              : { ...b, x: b.x + dx, y: b.y + dy },
          ),
        })
        if (e.clientY > window.innerHeight - 38 || e.clientY < 38)
          window.scrollBy(0, e.clientY < 38 ? -24 : 24)
      },
      onPointerCancel() {
        setDrag(undefined)
      },
      onPointerUp() {
        if (drag) {
          position(key, drag.box)
          setDrag(undefined)
        }
      },
      onLostPointerCapture() {
        setDrag(undefined)
      },
      onKeyDown(e: React.KeyboardEvent) {
        const dx =
            Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft'),
          dy = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp')
        if (!dx && !dy) return
        e.preventDefault()
        position(
          key,
          resize
            ? {
                ...start,
                w: Math.min(n - start.x, start.w + dx),
                h: start.h + dy,
              }
            : { ...start, x: start.x + dx, y: start.y + dy },
        )
      },
    }
  }
  const editButton = (
    <button className="button secondary" onClick={() => setDraft(layout)}>
      <SlidersHorizontal size={17} />
      Dashboard bearbeiten
    </button>
  )
  function close() {
    setDraft(null)
    setHistory([])
    select('')
    setDrag(undefined)
  }
  const current = visible.find((c) => identity(c) === selected)
  return (
    <>
      {cards ? (
        <PageHeader>
          {children}
          {!editing && editButton}
        </PageHeader>
      ) : (
        !editing && editButton
      )}
      {editing && (
        <section className="card studio grid-studio">
          <h2>Widgets hinzufügen</h2>
          <div className="note-tools">
            {addable.map((id) => (
              <button
                key={id}
                onClick={() => {
                  const old = layout.find((c) => c.id === id)
                  if (old) patch(old, { visible: true })
                  else change([...layout, widget(id)])
                }}
              >
                + {labels[id]}
              </button>
            ))}
          </div>
          <div className="note-tools">
            <button
              disabled={!history.length}
              onClick={() => {
                setDraft(history.at(-1)!)
                setHistory(history.slice(0, -1))
              }}
            >
              Rückgängig
            </button>
            <button onClick={() => change(standard)}>Standardlayout</button>
            <button onClick={close}>Verwerfen</button>
            <button
              className="button primary"
              onClick={() => {
                const saved = layout.map((c) => ({
                  ...c,
                  instance: identity(c),
                  visible: c.visible ?? true,
                  settings: c.settings ?? {},
                  grid: {
                    ...c.grid,
                    ...(boxes.has(identity(c))
                      ? { [screen]: boxes.get(identity(c)) }
                      : {}),
                  },
                }))
                if (update((s) => ({ ...s, layout: saved }))) close()
              }}
            >
              Speichern
            </button>
          </div>
          <p className="muted">
            {n} Spalten · Griffe ziehen oder mit Pfeiltasten bewegen
          </p>
        </section>
      )}
      {(cards || editing) && (
        <div
          ref={board}
          className="board spatial"
          style={{ gridTemplateColumns: 'repeat(' + n + ',minmax(0,1fr))' }}
        >
          {visible.map((c, i) => {
            const key = identity(c),
              label = labels[c.id],
              b = boxes.get(key)!
            return (
              <div
                key={key}
                data-widget={c.id}
                data-size={c.size}
                data-compact-panel={b.h <= 4 || b.w <= 2}
                data-preview={drag?.key === key}
                className={editing ? 'arranging' : ''}
                style={{
                  gridColumn: b.x + 1 + ' / span ' + b.w,
                  gridRow: b.y + 1 + ' / span ' + b.h,
                }}
              >
                {editing && (
                  <div className="grid-controls">
                    <button
                      aria-label={label + ' verschieben'}
                      {...pointer(c, false)}
                    >
                      <Grip size={20} />
                    </button>
                    <strong>{c.settings?.title || label}</strong>
                    <button
                      aria-label={label + ' einstellen'}
                      onClick={() => select(key)}
                    >
                      <Settings2 size={18} />
                    </button>
                  </div>
                )}
                <div className="grid-body" inert={editing && !!cards}>
                  {c.settings?.title && !editing && (
                    <strong>{c.settings.title}</strong>
                  )}
                  <div data-content={key}>
                    {cards?.[c.id] ?? <p>{label}</p>}
                  </div>
                </div>
                {editing && (
                  <button
                    className="grid-resize"
                    aria-label={label + ' skalieren'}
                    {...pointer(c, true)}
                  >
                    <MoveDiagonal2 size={19} />
                  </button>
                )}
                {editing && current === c && (
                  <ModalLayer title={label} close={() => select('')}>
                    <section className="modal grid-settings">
                      <h2>{label}</h2>
                      <label>
                        Titel
                        <input
                          maxLength={60}
                          value={c.settings?.title ?? ''}
                          onChange={(e) =>
                            patch(c, {
                              settings: {
                                ...c.settings,
                                title: e.target.value,
                              },
                            })
                          }
                        />
                      </label>
                      <label>
                        Größe
                        <select
                          aria-label={label + ' Größe'}
                          value={c.size}
                          onChange={(e) => {
                            const size = e.target.value as Card['size']
                            const next = { ...c, size }
                            const target = preset(next, screen)
                            const placed = arrange(
                              visible,
                              screen,
                              { key, box: { ...target, y: b.y, x: b.x } },
                              heights,
                            )
                            change(
                              layout.map((v) => ({
                                ...v,
                                ...(v === c ? { size } : {}),
                                grid: {
                                  ...v.grid,
                                  [screen]:
                                    placed.get(identity(v)) ?? v.grid?.[screen],
                                },
                              })),
                            )
                          }}
                        >
                          {['Klein', 'Mittel', 'Groß'].map((size) => (
                            <option key={size}>{size}</option>
                          ))}
                        </select>
                      </label>
                      <p>
                        {b.w} × {b.h} Rasterfelder
                      </p>
                      <div className="note-tools">
                        {[-1, 1].map((d) => (
                          <button
                            key={d}
                            disabled={!visible[i + d]}
                            aria-label={
                              label + (d < 0 ? ' nach oben' : ' nach unten')
                            }
                            onClick={() =>
                              position(key, { ...b, y: Math.max(0, b.y + d) })
                            }
                          >
                            {d < 0 ? 'Hoch' : 'Runter'}
                          </button>
                        ))}
                        <button
                          aria-label={label + ' anheften'}
                          aria-pressed={c.pinned}
                          onClick={() => {
                            const placed = c.pinned
                              ? boxes
                              : arrange(
                                  visible,
                                  screen,
                                  { key, box: { ...b, x: 0, y: 0 } },
                                  heights,
                                )
                            change(
                              layout.map((v) => ({
                                ...v,
                                ...(v === c ? { pinned: !c.pinned } : {}),
                                grid: {
                                  ...v.grid,
                                  [screen]:
                                    placed.get(identity(v)) ?? v.grid?.[screen],
                                },
                              })),
                            )
                          }}
                        >
                          Anheften
                        </button>
                        <button
                          aria-label={label + ' entfernen'}
                          onClick={() => {
                            patch(c, { visible: false })
                            select('')
                          }}
                        >
                          Ausblenden
                        </button>
                        <button
                          className="button primary"
                          onClick={() => select('')}
                        >
                          Fertig
                        </button>
                      </div>
                    </section>
                  </ModalLayer>
                )}
              </div>
            )
          })}
        </div>
      )}
    </>
  )
}
