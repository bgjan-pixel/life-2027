import { useState } from 'react'
import {
  ArrowUp,
  ArrowDown,
  Plus,
  Archive,
  Settings2,
  RotateCcw,
} from 'lucide-react'
import { PageHeader } from '../components/PageHeader'
import { ModalLayer } from '../components/ModalLayer'
import { useSpace } from '../hooks/useSpace'
import { HabitIcon } from '../components/HabitIcon'
import { Configure } from '../components/TrackerForms'
import { MetricTile } from '../components/MetricViews'
import {
  createTracker,
  templates,
  periods,
  type Tracker,
} from '../lib/trackerModel'
import { move } from '../lib/personal'
import { iconInk } from '../lib/iconInk'
export default function TrackerPage() {
  const { space, update, owner } = useSpace()
  const all = space.trackers ?? []
  const [library, open] = useState(false)
  const [edit, configure] = useState<Tracker>()
  const [manage, toggle] = useState(false)
  return (
    <div className="page">
      <PageHeader>
        <div>
          <p className="eyebrow">Mein Leben</p>
          <h1>Tracker</h1>
        </div>
        <div className="metric-tools">
          {!!all.length && (
            <button
              className="button secondary"
              onClick={() => toggle(!manage)}
            >
              {manage ? 'Fertig' : 'Verwalten'}
            </button>
          )}
          <button className="button primary" onClick={() => open(true)}>
            <Plus size={18} />
            Tracker hinzufügen
          </button>
        </div>
      </PageHeader>
      {owner !== 'guest' && (
        <p className="muted">
          Lokales Kontoprofil · Frühere gemeinsame Daten bleiben im Gastbereich.
        </p>
      )}
      <div className="tracker-wall">
        {!manage && <MetricTile />}
        {all.map((t, i) => {
          if (!manage && (!t.visible || t.archived)) return null
          function change(list: Tracker[]) {
            update((s) => ({ ...s, trackers: list }))
          }
          return (
            <article className="card tracker-panel" key={t.id}>
              <header>
                <span
                  className="tracker-badge"
                  style={{ background: t.color, color: iconInk(t.color) }}
                >
                  <HabitIcon name={t.icon} />
                </span>
                <strong>
                  {manage ? t.name : 'Je ' + periods[t.frequency]}
                </strong>
                <button
                  aria-label={t.name + ' bearbeiten'}
                  className="icon-button"
                  onClick={() => configure(t)}
                >
                  <Settings2 size={18} />
                </button>
              </header>
              {t.description && <p>{t.description}</p>}
              {manage ? (
                <div className="metric-tools">
                  {[-1, 1].map((n) => (
                    <button
                      key={n}
                      aria-label={n === 1 ? 'Nach unten' : 'Nach oben'}
                      disabled={!all[i + n]}
                      className="icon-button"
                      onClick={() => change(move(all, i, n))}
                    >
                      {n === 1 ? <ArrowDown /> : <ArrowUp />}
                    </button>
                  ))}
                  <button
                    className="button secondary"
                    onClick={() =>
                      change(
                        all.map((x) =>
                          x === t ? { ...t, visible: !t.visible } : x,
                        ),
                      )
                    }
                  >
                    {t.visible ? 'Ausblenden' : 'Anzeigen'}
                  </button>
                  <button
                    className="button secondary"
                    onClick={() =>
                      change(
                        all.map((x) =>
                          x === t ? { ...t, archived: !t.archived } : x,
                        ),
                      )
                    }
                  >
                    {t.archived ? (
                      <>
                        <RotateCcw size={16} />
                        Wiederherstellen
                      </>
                    ) : (
                      <>
                        <Archive size={16} />
                        Archivieren
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <MetricTile t={t} settings={{ quick: true }} />
              )}
            </article>
          )
        })}
      </div>
      {library && (
        <ModalLayer title="Tracker hinzufügen" close={() => open(false)}>
          <section className="modal track-form">
            <h2>Tracker hinzufügen</h2>
            <div className="track-pair">
              {Object.keys(templates).map((label) => (
                <button
                  className="button secondary"
                  key={label}
                  onClick={() => {
                    open(false)
                    configure(createTracker(label))
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            <button className="button secondary" onClick={() => open(false)}>
              Abbrechen
            </button>
          </section>
        </ModalLayer>
      )}
      {edit && <Configure t={edit} close={() => configure(undefined)} />}
    </div>
  )
}
