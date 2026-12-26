import { useState } from 'react'
import { useSpace } from '../hooks/useSpace'
import { standard, widget } from '../lib/personal'
import {
  palette,
  analysis,
  catalog,
  overview,
  resolve,
  charts,
  initial,
  valid,
  presets,
  type Analysis,
  type Rule,
} from '../lib/analytics'
import type { DateRange } from '../lib/statistics'
import { AnalysisView } from './AnalysisView'
import { Batch } from './Batch'

export function Options({
  a,
  change,
}: {
  a: Analysis
  change: (p: Partial<Analysis>) => void
}) {
  const { space } = useSpace()
  const items = catalog(space)
  const progress = a.lines.every((l) => {
    const t = items.find((i) => i.key === l.key)
    return t?.unit === '%' || t?.t.targets.some((g) => g.type !== 'none')
  })
  function lines(next: Analysis['lines']) {
    change({
      lines: next,
      chart: ['ring', 'progress'].includes(a.chart) ? 'line' : a.chart,
      stat: a.stat === 'rate' ? 'auto' : a.stat,
    })
  }
  return (
    <div className="la">
      {a.lines.map((l, i) => {
        const patch = (p: Partial<typeof l>) =>
          change({ lines: a.lines.map((x) => (x === l ? { ...l, ...p } : x)) })
        return (
          <div key={l.key} className="la-row">
            <input
              aria-label={'Reihe ' + (i + 1) + ' anzeigen'}
              type="checkbox"
              checked={l.show}
              onChange={() => patch({ show: !l.show })}
            />
            <select
              aria-label={'Datenquelle ' + (i + 1)}
              value={l.key}
              onChange={(e) =>
                lines(
                  a.lines.map((x) =>
                    x === l ? { ...l, key: e.target.value } : x,
                  ),
                )
              }
            >
              {!items.some((x) => x.key === l.key) && (
                <option value={l.key}>Nicht verfügbar</option>
              )}
              {items
                .filter(
                  (x) =>
                    x.key === l.key || !a.lines.some((v) => v.key === x.key),
                )
                .map((x) => (
                  <option key={x.key} value={x.key}>
                    {x.name}
                  </option>
                ))}
            </select>
            <input
              aria-label={'Farbe ' + (i + 1)}
              type="color"
              value={l.color}
              onChange={(e) => patch({ color: e.target.value })}
            />
            {i > 0 && (
              <button
                aria-label={'Reihe ' + (i + 1) + ' nach oben'}
                onClick={() => {
                  const copy = [...a.lines]
                  copy.splice(i, 1)
                  copy.splice(i - 1, 0, l)
                  change({ lines: copy })
                }}
              >
                ↑
              </button>
            )}
            {a.lines.length > 1 && (
              <button
                aria-label={'Reihe ' + (i + 1) + ' entfernen'}
                onClick={() => lines(a.lines.filter((v) => v !== l))}
              >
                ×
              </button>
            )}
          </div>
        )
      })}
      <div className="la-row">
        {a.lines.length < 5 && items.length > a.lines.length && (
          <button
            onClick={() => {
              const next = items.find(
                (t) => !a.lines.some((l) => l.key === t.key),
              )!
              lines([
                ...a.lines,
                { show: true, color: palette[a.lines.length], key: next.key },
              ])
            }}
          >
            + Datenreihe
          </button>
        )}
        <label>
          Darstellung
          <select
            aria-label="Darstellung"
            value={a.chart}
            onChange={(e) =>
              change({ chart: e.target.value as Analysis['chart'] })
            }
          >
            {Object.entries(charts)
              .filter(([k]) => progress || !['progress', 'ring'].includes(k))
              .map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
          </select>
        </label>
        <label>
          Kennzahl
          <select
            aria-label="Kennzahl"
            value={a.stat}
            onChange={(e) =>
              change({ stat: e.target.value as Analysis['stat'] })
            }
          >
            <option value="auto">Summe oder Mittel</option>
            <option value="mean">Durchschnitt</option>
            <option value="min">Minimum</option>
            <option value="max">Maximum</option>
            {a.lines.every((l) =>
              items
                .find((x) => x.key === l.key)
                ?.t.targets.some((g) => g.type !== 'none'),
            ) && <option value="rate">Zielquote</option>}
          </select>
        </label>
      </div>
      <div className="la-row">
        {(['mean', 'target', 'labels', 'compare'] as const).map(
          (k, i) =>
            (k === 'compare' || ['line', 'area', 'bar'].includes(a.chart)) && (
              <label key={k}>
                <input
                  type="checkbox"
                  checked={a[k]}
                  onChange={() => change({ [k]: !a[k] })}
                />
                {['Mittelwert', 'Tagesziele', 'Werte', 'Vergleich'][i]}
              </label>
            ),
        )}
      </div>
      {a.compare && (
        <div className="la-row">
          <label>
            <input
              type="checkbox"
              checked={!!a.against}
              onChange={() =>
                change({
                  against: a.against
                    ? undefined
                    : resolve(a.rule, undefined, a.fixed, -1),
                })
              }
            />
            Eigener Vergleichszeitraum
          </label>
          {a.against &&
            (['start', 'end'] as const).map((k) => (
              <label key={k}>
                {k === 'start' ? 'B von' : 'B bis'}
                <input
                  type="date"
                  value={a.against![k]}
                  onChange={(e) =>
                    change({ against: { ...a.against!, [k]: e.target.value } })
                  }
                />
              </label>
            ))}
        </div>
      )}
    </div>
  )
}

export function Analytics({
  rule,
  range,
  apply,
  tab,
  choose,
}: {
  rule: Rule
  range: DateRange
  apply: (rule: Rule, fixed?: DateRange) => void
  tab: string
  choose: (tab: string) => void
}) {
  const { space, update } = useSpace()
  const config = space.analytics ?? { saved: [] }
  const items = catalog(space),
    cards = overview(space)
  const [draft, set] = useState(() =>
    initial(
      items.filter((x) => ['score', 'study'].includes(x.key)).map((x) => x.key),
    ),
  )
  const [notice, tell] = useState('')
  const a = { ...draft, rule, fixed: rule === 'custom' ? range : undefined }
  const selected = config.saved.some((x) => x.id === a.id)
  const save = (saved: Analysis[]) =>
    update((s) => ({ ...s, analytics: { ...s.analytics, saved } }))
  function open(v: Analysis) {
    set(v)
    apply(v.rule, v.fixed)
    choose('Vergleiche')
    tell('')
  }
  function store() {
    const parsed = analysis.safeParse(a)
    if (!parsed.success) {
      tell('Name und Zeiträume prüfen.')
      return
    }
    if (
      save(
        selected
          ? config.saved.map((x) => (x.id === a.id ? parsed.data : x))
          : [...config.saved, parsed.data],
      )
    )
      tell('Gespeichert')
  }
  const tabs = [
    'Übersicht',
    'Daily Score',
    ...(!space.hidden.includes('habits') || !space.hidden.includes('tasks')
      ? ['Habits und Aufgaben']
      : []),
    ...(['tracker', 'sport', 'school', 'reading'] as const).flatMap((key, i) =>
      space.hidden.includes(key)
        ? []
        : [['Tracker', 'Sport', 'Schule und Lernen', 'Lesen'][i]],
    ),
    'Vergleiche',
  ]
  const list =
    tab === 'Übersicht'
      ? cards
      : tab === 'Tracker'
        ? items
            .filter((x) => x.key.startsWith('t:') && !x.archived)
            .map((x) => x.key)
        : ((
            {
              'Daily Score': ['score'],
              'Habits und Aufgaben': [
                'habitsRate',
                'tasks',
                'habits',
                'tasksRate',
              ],
              Sport: ['sport', 'workouts'],
              'Schule und Lernen': ['study', 'lessons', 'focus'],
              Lesen: ['pages', 'books'],
            } as Record<string, string[]>
          )[tab] ?? [])
  return (
    <div className="la">
      <div className="la-row">
        <label>
          Bereich
          <select
            aria-label="Bereich"
            value={tab}
            onChange={(e) => choose(e.target.value)}
          >
            {tabs.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        {tab !== 'Vergleiche' && (
          <button onClick={() => choose('Vergleiche')}>Vergleiche</button>
        )}
      </div>
      {tab === 'Übersicht' && (
        <details>
          <summary>Karten auswählen</summary>
          <div className="la-row">
            {items.map((x) => (
              <label key={x.key}>
                <input
                  type="checkbox"
                  checked={cards.includes(x.key)}
                  onChange={() =>
                    update((s) => ({
                      ...s,
                      analytics: {
                        ...config,
                        cards: cards.includes(x.key)
                          ? cards.filter((k) => k !== x.key)
                          : [...cards, x.key],
                      },
                    }))
                  }
                />
                {x.name}
              </label>
            ))}
          </div>
        </details>
      )}
      {tab !== 'Vergleiche' ? (
        <div className="la-grid">
          <Batch
            rows={list.filter((k) => items.some((i) => i.key === k))}
            step={12}
          >
            {(k) => (
              <article key={k} className="card">
                <AnalysisView
                  mini
                  a={{ ...initial([k], k), rule, fixed: range }}
                />
                <button
                  onClick={() => open({ ...initial([k]), rule, fixed: range })}
                >
                  Analysieren
                </button>
              </article>
            )}
          </Batch>
          {!list.length && <p>Noch keine Karten ausgewählt</p>}
        </div>
      ) : (
        <>
          <section className="card">
            <div className="la-row">
              <input
                aria-label="Analysename"
                placeholder="Analysename"
                maxLength={80}
                value={a.name}
                onChange={(e) => {
                  set({ ...a, name: e.target.value })
                  tell('')
                }}
              />
              <button onClick={store}>
                {selected ? 'Änderungen speichern' : 'Analyse speichern'}
              </button>
              <button onClick={() => set(initial(['score']))}>Neu</button>
            </div>
            <span role="status">{notice}</span>
            <Options
              a={a}
              change={(p) => {
                set({ ...a, ...p })
                tell('')
              }}
            />
            {a.against && !valid(a.against) ? (
              <p role="alert">Vergleichszeitraum prüfen</p>
            ) : (
              <AnalysisView a={a} />
            )}
          </section>
          <h2>Gespeicherte Analysen</h2>
          <Batch rows={config.saved}>
            {(v) => (
              <article key={v.id} className="card">
                <h3>
                  {v.name} · {presets[v.rule]}
                </h3>
                <div className="la-row">
                  <button onClick={() => open(v)}>Öffnen</button>
                  {config.saved.indexOf(v) > 0 && (
                    <button
                      onClick={() => {
                        const next = [...config.saved],
                          i = next.indexOf(v)
                        next.splice(i, 1)
                        next.splice(i - 1, 0, v)
                        save(next)
                      }}
                    >
                      Nach oben
                    </button>
                  )}
                  <button
                    onClick={() => {
                      const copy = {
                        ...v,
                        id: crypto.randomUUID(),
                        name: v.name.slice(0, 70) + ' · Kopie',
                      }
                      if (save([...config.saved, copy])) open(copy)
                    }}
                  >
                    Duplizieren
                  </button>
                  {[true, false].map((link) => (
                    <button
                      key={String(link)}
                      onClick={() => {
                        if (
                          update((s) => ({
                            ...s,
                            layout: [
                              ...(s.layout ?? standard),
                              {
                                ...widget('analysis'),
                                instance: crypto.randomUUID(),
                                ...(link ? { linked: v.id } : { snapshot: v }),
                              },
                            ],
                          }))
                        )
                          tell('Hinzugefügt · ' + v.name)
                      }}
                    >
                      {link
                        ? 'Zum Dashboard hinzufügen · verknüpft'
                        : 'Unabhängige Kopie hinzufügen'}
                    </button>
                  ))}
                  <button
                    onClick={() => {
                      if (
                        confirm(
                          'Analyse und verknüpfte Widgets löschen? Unabhängige Kopien bleiben erhalten.',
                        ) &&
                        update((s) => ({
                          ...s,
                          analytics: {
                            ...config,
                            saved: config.saved.filter((x) => x.id !== v.id),
                          },
                          layout: s.layout?.filter((c) => c.linked !== v.id),
                        })) &&
                        a.id === v.id
                      )
                        set(initial(['score']))
                    }}
                  >
                    Löschen
                  </button>
                </div>
              </article>
            )}
          </Batch>
        </>
      )}
    </div>
  )
}
