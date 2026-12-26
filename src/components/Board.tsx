import { PageHeader } from '../components/PageHeader'
import { useState, type ReactNode } from 'react'
import { ArrowUp, ArrowDown, Pin, X, SlidersHorizontal } from 'lucide-react'
import {
  labels,
  move,
  standard,
  widget,
  type Widget,
  type Card,
} from '../lib/personal'
import { registered } from '../lib/modules'
import { useSpace } from '../hooks/useSpace'

export function Board({
  cards,
  children,
}: {
  cards?: Record<Widget, ReactNode>
  children?: ReactNode
}) {
  const { space, update } = useSpace()
  const [editing, edit] = useState(!cards)
  const available = [
    'timer','year',
    'stars',
    ...registered(space)
      .filter((e) => e.active)
      .flatMap((e) => e.widgets),
  ]
  const layout = space.layout ?? standard
  const visible = layout
    .filter((c) => available.includes(c.id))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned))
  const addable = (Object.keys(labels) as Widget[]).filter(
    (id) => available.includes(id) && !layout.some((c) => c.id === id),
  )
  const save = (layout: Card[]) => update((s) => ({ ...s, layout }))
  function reorder(from: number, to: number) {
    if (
      !visible[from] ||
      !visible[to] ||
      visible[from].pinned !== visible[to].pinned
    )
      return
    const sorted = move(visible, from, to)
    save(layout.map((c) => (visible.includes(c) ? sorted.shift()! : c)))
  }
  return (
    <>
      {cards&&<PageHeader>
        {children}
        <button className="button secondary" onClick={() => edit(!editing)}>
          <SlidersHorizontal size={17} />
          {editing ? 'Fertig' : 'Dashboard bearbeiten'}
        </button>
      </PageHeader>}
      {editing && (
        <section className="card studio">
          <h2>Widgets hinzufügen</h2>
          <p>
            Angeheftete Karten stehen oben. Ziehe Karten innerhalb ihrer Gruppe
            oder verwende die Pfeile.
          </p>
          <div className="note-tools">
            {addable.map((id) => (
              <button key={id} onClick={() => save([...layout, widget(id)])}>
                + {labels[id]}
              </button>
            ))}
            <button onClick={() => save(standard)}>Standardlayout</button>
          </div>
        </section>
      )}
      <div className="board">
        {visible.map((c, i) => {
          const patch = (p: Partial<Card>) =>
            save(layout.map((v) => (v === c ? { ...v, ...p } : v)))
          const label = labels[c.id]
          return (
            <div
              key={c.id}
              data-widget={c.id}
              data-size={c.size}
              draggable={editing}
              onDragStart={(e) =>
                e.dataTransfer.setData('application/x-widget', c.id)
              }
              onDragOver={(e) => editing && e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                if (editing)
                  reorder(
                    visible.findIndex(
                      (v) =>
                        v.id === e.dataTransfer.getData('application/x-widget'),
                    ),
                    i,
                  )
              }}
            >
              {editing && (
                <div className="note-tools">
                  <strong>{label}</strong>
                  <select
                    aria-label={label + ' Größe'}
                    value={c.size}
                    onChange={(e) =>
                      patch({ size: e.target.value as Card['size'] })
                    }
                  >
                    {!['timer', 'radar', 'tasks'].includes(c.id) && (
                      <option>Klein</option>
                    )}
                    <option>Mittel</option>
                    <option>Groß</option>
                  </select>
                  <button
                    aria-label={label + ' anheften'}
                    aria-pressed={c.pinned}
                    onClick={() => patch({ pinned: !c.pinned })}
                  >
                    <Pin size={16} />
                  </button>
                  {[-1, 1].map((n) => (
                    <button
                      key={n}
                      disabled={visible[i + n]?.pinned !== c.pinned}
                      aria-label={
                        label + (n < 0 ? ' nach oben' : ' nach unten')
                      }
                      onClick={() => reorder(i, i + n)}
                    >
                      {n < 0 ? <ArrowUp size={16} /> : <ArrowDown size={16} />}
                    </button>
                  ))}
                  <button
                    aria-label={label + ' entfernen'}
                    onClick={() => save(layout.filter((v) => v !== c))}
                  >
                    <X size={16} />
                  </button>
                </div>
              )}
              {cards?.[c.id]}
            </div>
          )
        })}
      </div>
    </>
  )
}
