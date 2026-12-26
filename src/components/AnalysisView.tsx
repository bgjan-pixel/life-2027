import { useState, type CSSProperties } from 'react'
import { useSpace } from '../hooks/useSpace'
import { useClock } from '../hooks/useClock'
import { fromDateKey, toDateKey } from '../lib/date'
import {
  comparisonRange,
  fmt,
  catalog,
  resolve,
  report,
  delta,
  measure,
  stateOf,
  type Analysis,
  type Item,
} from '../lib/analytics'
import { Trends } from './Trends'
import { Ring } from './MetricViews'
import { Batch } from './Batch'
import { ModalLayer } from './ModalLayer'
import type { Points } from '../lib/metrics'
import { dailyScore } from '../lib/score'
import { Activity } from 'lucide-react'
import './analytics.css'

export function Heat({
  rows,
  item,
  color,
  today,
}: {
  rows: Points
  item: Item
  color: string
  today: string
}) {
  const { data, space } = useSpace()
  const [selected, select] = useState('')
  const day = rows.find((p) => p.date === selected)
  const scale =
    rows.reduce((m, p) => Math.max(m, Math.abs(p.value ?? 0)), 0) || 1
  const months = [...new Set(rows.map((p) => p.date.slice(0, 7)))]
  return (
    <>
      <small>Gestrichelt · fehlt / Kreis · Null / Eckig · Zukunft</small>
      <div className="la-months">
        <Batch rows={months} step={6}>
          {(m) => {
            const group = rows.filter((p) => p.date.startsWith(m))
            return (
              <section key={m}>
                <strong>
                  {fromDateKey(m + '-01').toLocaleDateString('de-DE', {
                    month: 'long',
                    year: 'numeric',
                  })}
                </strong>
                <div className="la-week">
                  {['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((d) => (
                    <span key={d}>{d}</span>
                  ))}
                  {group.map(({ date, value }, i) => {
                    const state = stateOf(date, value, today)
                    const title =
                      date +
                      ' · ' +
                      (state === 'future'
                        ? 'Zukunft'
                        : value === null
                          ? 'Keine Daten'
                          : fmt(value) + ' ' + item.unit)
                    return (
                      <button
                        key={date}
                        title={title}
                        aria-label={title}
                        data-day={state}
                        style={{
                          gridColumn: i
                            ? undefined
                            : 1 + ((fromDateKey(date).getDay() + 6) % 7),
                          backgroundColor: value
                            ? 'color-mix(in srgb, ' +
                              (value < 0 ? '#cc7955' : color) +
                              ' ' +
                              (18 + (50 * Math.abs(value)) / scale) +
                              '%, var(--surface))'
                            : undefined,
                        }}
                        onClick={() => select(date)}
                      >
                        {Number(date.slice(8))}
                      </button>
                    )
                  })}
                </div>
              </section>
            )
          }}
        </Batch>
      </div>
      {day && (
        <ModalLayer title={item.name} close={() => select('')}>
          <section className="modal">
            <h2>
              {item.name} · {day.date}
            </h2>
            <p>
              {day.date > today
                ? 'Zukunft'
                : day.value === null
                  ? 'Keine Daten'
                  : fmt(day.value) + ' ' + item.unit}
            </p>
            {day.target !== null && (
              <p>
                Tagesziel {fmt(day.target)}
                {day.upper !== null ? ' bis ' + fmt(day.upper) : ''}
              </p>
            )}
            {day.date <= today &&
              item.key === 'score' &&
              dailyScore(data, space, day.date, today).items.map((x) => (
                <p key={x.id}>
                  {x.done ? '✓' : '○'} {x.title}
                </p>
              ))}
            {item.t.entries
              .filter((e) => e.date === day.date)
              .map((e) => (
                <p key={e.id}>
                  {fmt(e.value)} {e.note}
                </p>
              ))}
            <button className="button secondary" onClick={() => select('')}>
              Schließen
            </button>
          </section>
        </ModalLayer>
      )}
    </>
  )
}
function signed(n: number | null) {
  return n !== null && n > 0 ? '+' + fmt(n) : fmt(n)
}
export function AnalysisView({
  a,
  mini = false,
}: {
  a: Analysis
  mini?: boolean
}) {
  const { data, space } = useSpace()
  const today = toDateKey(useClock())
  const r = resolve(a.rule, today, a.fixed),
    b = a.against ?? comparisonRange(a.rule, today, r)
  const items = catalog(space)
  const sets = a.lines
    .filter((l) => l.show)
    .flatMap((l) => {
      const item = items.find((t) => t.key === l.key)
      if (!item) return []
      const current = report(item, data, space, r, today)
      const prev = a.compare ? report(item, data, space, b, today) : null
      const value = measure(item, current, a.stat),
        before = prev ? measure(item, prev, a.stat) : null
      const normalized =
        !!prev &&
        item.t.method === 'sum' &&
        a.stat === 'auto' &&
        current.rows.filter((row) => row.date <= today).length !==
          prev.rows.filter((row) => row.date <= today).length
      const d = normalized
        ? delta(current.mean, prev.mean)
        : delta(value, before)
      return [
        {
          ...l,
          normalized,
          item,
          current,
          prev,
          value,
          before,
          d,
          name: item.name,
          rows: current.rows,
          average: a.mean ? current.mean : null,
        },
      ]
    })
  const units = [...new Set(sets.map((v) => v.item.unit))]
  return (
    <div className="la">
      {!sets.length && <p>Keine sichtbare Datenreihe</p>}
      {!mini && (
        <small>
          {r.start} – {r.end}
          {a.compare ? ' gegenüber ' + b.start + ' – ' + b.end : ''}
        </small>
      )}
      {sets.map(
        ({
          name,
          normalized,
          item,
          current,
          prev,
          value,
          before,
          d,
          color,
          rows,
        }) => {
          const percent = a.stat === 'rate' || item.unit === '%'
          const unit = a.stat === 'rate' ? '%' : item.unit
          const progress = percent ? value : current.rate
          const label =
            a.stat === 'auto'
              ? item.t.method === 'sum'
                ? 'Σ'
                : 'Ø'
              : { rate: 'Zielquote', mean: 'Ø', min: 'Min', max: 'Max' }[a.stat]
          const left = normalized ? current.mean : value,
            right = normalized ? prev!.mean : before
          const max = Math.max(Math.abs(left ?? 0), Math.abs(right ?? 0), 1)
          return (
            <section
              key={item.key}
              style={{ '--chart': color } as CSSProperties}
            >
              <h3>
                <Activity size={18} color={color} /> {name}
              </h3>
              <strong className="la-value">
                {label} {fmt(value)} {unit}
              </strong>
              {prev && (
                <div className="la-change">
                  <span>
                    {mini ? 'Vorperiode' : 'B'} {fmt(before)} {unit} ·{' '}
                    {normalized ? 'Δ Ø je Messtag' : 'Δ'} {signed(d.change)}{' '}
                    {d.percent !== null ? '(' + signed(d.percent) + ' %)' : ''}
                  </span>
                  {!mini &&
                    left !== null &&
                    right !== null &&
                    left >= 0 &&
                    right >= 0 && (
                      <>
                        <progress
                          max={max}
                          value={left}
                          aria-label="Aktueller Wert"
                        />
                        <progress
                          max={max}
                          value={right}
                          aria-label="Vergleichswert"
                        />
                      </>
                    )}
                </div>
              )}
              {item.t.method === 'sum' && a.stat === 'auto' && (
                <small>
                  Ø je erfasstem Tag {fmt(current.mean)} {unit}
                  {prev ? ' / ' + fmt(prev.mean) + ' ' + unit : ''}
                </small>
              )}
              {current.rate !== null && a.stat !== 'rate' && (
                <small> Zielquote {fmt(current.rate)} %</small>
              )}
              {a.chart === 'ring' && (
                <Ring value={progress} text={fmt(progress) + ' %'} />
              )}
              {a.chart === 'progress' &&
                (progress === null ? (
                  <p>Keine Zielwerte</p>
                ) : (
                  <progress max={100} value={progress} aria-label={name} />
                ))}
              {a.chart === 'heat' && <Heat {...{ rows, item, color, today }} />}
              {!mini && (
                <details>
                  <summary>Tageswerte · {current.days}</summary>
                  <Batch rows={rows}>
                    {(p) => (
                      <p key={p.date}>
                        {p.date} · {fmt(p.value)} {item.unit}
                      </p>
                    )}
                  </Batch>
                </details>
              )}
            </section>
          )
        },
      )}
      {['line', 'area', 'bar'].includes(a.chart) &&
        units.map((unit) => (
          <div key={unit} style={{ minWidth: 0 }}>
            {!mini && (
              <small>
                {sets
                  .filter((v) => v.item.unit === unit)
                  .map((v) => v.name)
                  .join(' · ')}{' '}
                ({unit})
              </small>
            )}
            <Trends
              lines={sets.filter((v) => v.item.unit === unit)}
              unit={unit}
              chart={a.chart}
              labels={a.labels}
              target={a.target}
            />
          </div>
        ))}
    </div>
  )
}
