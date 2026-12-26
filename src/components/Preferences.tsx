import { ArrowUp, ArrowDown, Star } from 'lucide-react'
import { useSpace } from '../hooks/useSpace'
import {
  actionIds,
  defaultOrder,
  defaults,
  move,
  toggle,
  ordered,
} from '../lib/personal'
import { modules, actions, visibleActions } from '../lib/modules'
function Shift({
  name,
  index,
  total,
  shift,
}: {
  name: string
  index: number
  total: number
  shift: (n: number) => void
}) {
  return (
    <>
      <button
        aria-label={name + ' nach oben'}
        disabled={!index}
        onClick={() => shift(-1)}
      >
        <ArrowUp size={16} />
      </button>
      <button
        aria-label={name + ' nach unten'}
        disabled={index === total - 1}
        onClick={() => shift(1)}
      >
        <ArrowDown size={16} />
      </button>
    </>
  )
}
export function Preferences({
  compact,
  children,
}: {
  compact?: boolean
  children?: React.ReactNode
}) {
  const { space: s, update } = useSpace()
  const ids = ordered(s)
  const active = visibleActions(s)
  return (
    <section className="card studio preferences">
      <p className="eyebrow">Personalisierung</p>
      {!compact && (
        <>
          <details name={compact?undefined:"settings"}>
            <summary>Meine Lebensbereiche · Navigation</summary>
            <p>
              Favoriten stehen zuerst. Ausblenden erhält deine Daten.
              Hausaufgaben bleiben in Schule verfügbar.
            </p>
            {ids.map((id, i) => {
              const { icon: Icon, label, description } = modules[id]
              const favorite = s.favorites.includes(id)
              const group = ids.filter(
                (k) => s.favorites.includes(k) === favorite,
              )
              return (
                <div
                  key={id}
                  className="pref-row"
                  draggable
                  onDragStart={(e) =>
                    e.dataTransfer.setData('application/x-life-area', id)
                  }
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault()
                    const from = ids.findIndex(
                      (key) =>
                        key ===
                        e.dataTransfer.getData('application/x-life-area'),
                    )
                    if (from >= 0 && from !== i && group.includes(ids[from]))
                      update((v) => ({
                        ...v,
                        order: move(ids, from, i - from),
                      }))
                  }}
                >
                  <label>
                    <input
                      type="checkbox"
                      checked={!s.hidden.includes(id)}
                      onChange={() =>
                        update((v) => ({ ...v, hidden: toggle(v.hidden, id) }))
                      }
                    />
                    <Icon size={18} />
                    {label}
                  </label>
                  <button
                    aria-pressed={favorite}
                    aria-label={label + ' favorisieren'}
                    onClick={() =>
                      update((v) => ({
                        ...v,
                        favorites: toggle(v.favorites, id),
                      }))
                    }
                  >
                    <Star size={16} fill={favorite ? 'currentColor' : 'none'} />
                  </button>
                  <Shift
                    name={label}
                    index={group.indexOf(id)}
                    total={group.length}
                    shift={(n) =>
                      update((v) => ({ ...v, order: move(ids, i, n) }))
                    }
                  />
                  <small>{description}</small>
                </div>
              )
            })}
            <button
              onClick={() =>
                update((v) => ({ ...v, order: [...defaultOrder], favorites: [],hidden:[] }))
              }
            >
              Standardnavigation wiederherstellen
            </button>
          </details>
        </>
      )}
      <details name={compact?undefined:"settings"}>
        <summary>Schnellaktionen · {s.actions.length}/4</summary>
        <p>
          Vorschau ·{' '}
          {active.map((a) => actions[a][0]).join(' · ') ||
            'Keine aktive Aktion'}
        </p>
        {[...s.actions, ...actionIds.filter((a) => !s.actions.includes(a))].map(
          (id) => {
            const [label, Icon] = actions[id]
            const i = s.actions.indexOf(id)
            return (
              <div key={id} className="pref-row">
                <label>
                  <input
                    type="checkbox"
                    disabled={i < 0 && s.actions.length >= 4}
                    checked={i >= 0}
                    onChange={() =>
                      update((v) => ({ ...v, actions: toggle(v.actions, id) }))
                    }
                  />
                  <Icon size={18} />
                  {label}
                </label>
                {i >= 0 && (
                  <Shift
                    index={i}
                    name={label}
                    total={s.actions.length}
                    shift={(n) =>
                      update((v) => ({ ...v, actions: move(v.actions, i, n) }))
                    }
                  />
                )}
              </div>
            )
          },
        )}
        <button
          onClick={() => update((v) => ({ ...v, actions: defaults().actions }))}
        >
          Standardaktionen
        </button>
      </details>
      {children}
    </section>
  )
}
