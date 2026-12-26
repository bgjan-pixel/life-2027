import { useState, useMemo } from 'react'
import {
  Line,
  Bar,
  ComposedChart,
  ResponsiveContainer,
  Tooltip,
  CartesianGrid,
  XAxis,
  YAxis,
  ReferenceLine,
} from 'recharts'
import { ChevronLeft, ChevronRight, Plus, X } from 'lucide-react'
import { useSpace } from '../hooks/useSpace'
import { useClock } from '../hooks/useClock'
import { getPeriodRange, shiftPeriod } from '../lib/statistics'
import { dailyScore } from '../lib/score'
import { toDateKey, fromDateKey } from '../lib/date'
import {
  series,
  summarize,
  previous,
  metric,
  targetAt,
  meets,
  type Points,
} from '../lib/metrics'
import { type Tracker, periods } from '../lib/trackerModel'
import type { Card } from '../lib/personal'
import { ModalLayer } from './ModalLayer'
import { Measure, Choices } from './TrackerForms'
import { Batch } from './Batch'
import './metrics.css'

type Period = 'week' | 'month' | 'year' | 'custom'
const filters = {
  week: 'Woche',
  month: 'Monat',
  year: 'Jahr',
  custom: 'Eigener Zeitraum',
}
const number = (n: number) =>
  n.toLocaleString('de-DE', { maximumFractionDigits: 2 })
function format(n: number | null, t?: Tracker) {
  if (n === null) return '–'
  if (!t) return Math.round(n) + ' / 100'
  if (t.kind === 'duration')
    return (
      Math.floor(Math.round(n) / 60) + ' h ' + (Math.round(n) % 60) + ' min'
    )
  if (t.kind === 'boolean')
    return n === 1 ? 'Ja' : n === 0 ? 'Nein' : number(n * 100) + ' %'
  return number(n) + ' ' + t.unit
}
function Plot({
  rows,
  unit,
  average,
  target,
  labels,
  bar,
  color,
}: {
  rows: Points
  unit: string
  average?: number | null
  target?: boolean
  labels?: boolean
  bar?: boolean
  color?: string
}) {
  const ink = color ?? 'var(--chart)'
  return (
    <div className="metric-plot" role="group" aria-label={'Verlauf in ' + unit}>
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <ComposedChart
          data={rows}
          margin={{ top: 22, right: 14, left: 0, bottom: 0 }}
        >
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis
            dataKey="date"
            minTickGap={24}
            tickFormatter={(d) => d.slice(8) + '.' + d.slice(5, 7) + '.'}
            stroke="var(--ink)"
          />
          <YAxis
            width={47}
            stroke="var(--ink)"
            domain={unit === 'Punkte / 100' ? [0, 100] : ['auto', 'auto']}
          />
          <Tooltip
            labelFormatter={(d) => String(d).split('-').reverse().join('.')}
            contentStyle={{
              background: 'var(--surface)',
              borderRadius: 12,
              borderColor: 'var(--line)',
            }}
            formatter={(v) => number(Number(v)) + ' ' + unit}
          />
          {average != null && (
            <ReferenceLine
              y={average}
              stroke="var(--ink)"
              strokeDasharray="5 5"
            />
          )}
          {target &&
            ['target', 'upper'].map((key) => (
              <Line
                key={key}
                type="stepAfter"
                dataKey={key}
                name={key === 'target' ? 'Ziel' : 'Obergrenze'}
                stroke="var(--accent)"
                strokeDasharray="4 4"
                dot={false}
                isAnimationActive={false}
              />
            ))}
          {bar ? (
            <Bar
              dataKey="value"
              name="Wert"
              fill={ink}
              radius={[5, 5, 0, 0]}
              isAnimationActive={false}
            />
          ) : (
            <Line
              dataKey="value"
              name="Wert"
              stroke={ink}
              strokeWidth={3}
              dot={{ r: rows.length > 40 ? 1.5 : 3 }}
              connectNulls={false}
              label={labels ? { position: 'top', fill: 'var(--ink)' } : false}
              isAnimationActive={false}
            />
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
function Ring({ value, text }: { value: number | null; text: string }) {
  return (
    <span
      className="metric-ring"
      style={{
        background:
          'conic-gradient(var(--chart) ' +
          Math.max(0, Math.min(100, value ?? 0)) +
          '%, var(--soft) 0)',
      }}
    >
      <strong>{text}</strong>
    </span>
  )
}
function Score({ day }: { day: string }) {
  const { data, space } = useSpace()
  const result = dailyScore(data, space, day)
  return (
    <>
      <div className="score-body">
        <Ring
          value={result.value}
          text={result.value === null ? '–' : String(Math.round(result.value))}
        />
        <span>
          <b>Daily Score</b>
          <br />
          {result.task.done} / {result.task.planned} Aufgaben
          <br />
          {result.habit.done} / {result.habit.planned} Habits
        </span>
      </div>
    </>
  )
}
export function Report({ t, close }: { t?: Tracker; close: () => void }) {
  const { space, data, update } = useSpace()
  const now = useClock(),
    today = toDateKey(now)
  const [period, choose] = useState<Period>('month')
  const [anchor, setAnchor] = useState(now)
  const [custom, setCustom] = useState(getPeriodRange('month', now))
  const [day, select] = useState(today)
  const [mean, showMean] = useState(true),
    [goal, showGoal] = useState(true),
    [labels, showLabels] = useState(false)
  const [edit, setEdit] = useState<string>()
  const range = useMemo(
    () => (period === 'custom' ? custom : getPeriodRange(period, anchor)),
    [period, custom, anchor],
  )
  const valid =
    !!range.start &&
    !!range.end &&
    range.start <= range.end &&
    +fromDateKey(range.end) - +fromDateKey(range.start) < 3660 * 86400000
  const def = useMemo(() => t ?? metric('score'), [t])
  const rows = useMemo(
    () => (valid ? series(def, data, space, range, today) : []),
    [valid, def, data, space, range, today],
  )
  const summary = summarize(rows, def)
  const prior = valid ? previous(range, period) : null
  const last = prior
    ? summarize(series(def, data, space, prior, today), def)
    : null
  const title = t?.name ?? 'Daily Score'
  const value = rows.find((v) => v.date === day)?.value ?? null
  const details = !t ? dailyScore(data, space, day, today) : null
  const entries =
    t?.entries
      .slice()
      .sort(
        (a, b) =>
          b.date.localeCompare(a.date) || b.created.localeCompare(a.created),
      ) ?? []
  function changeRange(p: Period, d: Date) {
    choose(p)
    setAnchor(d)
    const r = p === 'custom' ? custom : getPeriodRange(p, d)
    select(r.start <= today && r.end >= today ? today : r.start)
  }
  const offset = valid ? (fromDateKey(range.start).getDay() + 6) % 7 : 0
  const selectedGoal = t && targetAt(t, day)
  const groups =
    t && ['sport', 'workouts'].includes(t.source)
      ? data.sportCategories
      : t && ['study', 'lessons'].includes(t.source)
        ? data.school.subjects
        : []
  const split =
    t && valid
      ? groups
          .filter((g) => !t.filter || t.filter === g.id)
          .map((g) => {
            const group = { ...t, filter: g.id, method: 'sum' as const }
            const count = {
              ...group,
              source:
                t.source === 'sport' || t.source === 'workouts'
                  ? ('workouts' as const)
                  : ('lessons' as const),
            }
            const duration = {
              ...group,
              source:
                count.source === 'workouts'
                  ? ('sport' as const)
                  : ('study' as const),
            }
            return {
              id: g.id,
              name: g.name,
              count: summarize(series(count, data, space, range, today), count)
                .sum,
              minutes: summarize(
                series(duration, data, space, range, today),
                duration,
              ).sum,
            }
          })
          .filter((g) => g.count !== null)
      : []
  return (
    <ModalLayer title={title} close={close}>
      <section className="modal metric-report">
        <header>
          <h2>{title}</h2>
          <button
            className="icon-button"
            aria-label="Schließen"
            onClick={close}
          >
            <X />
          </button>
        </header>
        <div className="metric-tools">
          <select
            aria-label="Zeitraum"
            value={period}
            onChange={(e) => changeRange(e.target.value as Period, now)}
          >
            <Choices items={filters} />
          </select>
          {period !== 'custom' && (
            <>
              <button
                className="icon-button"
                aria-label="Vorheriger Zeitraum"
                onClick={() =>
                  changeRange(period, shiftPeriod(period, anchor, -1))
                }
              >
                <ChevronLeft />
              </button>
              <button
                className="icon-button"
                aria-label="Nächster Zeitraum"
                disabled={range.end >= today}
                onClick={() =>
                  changeRange(period, shiftPeriod(period, anchor, 1))
                }
              >
                <ChevronRight />
              </button>
            </>
          )}
        </div>
        {period === 'custom' ? (
          <div className="track-pair">
            {(['start', 'end'] as const).map((k) => (
              <label key={k}>
                {k === 'start' ? 'Von' : 'Bis'}
                <input
                  type="date"
                  value={custom[k]}
                  onChange={(e) => {
                    setCustom({ ...custom, [k]: e.target.value })
                    select(e.target.value)
                  }}
                />
              </label>
            ))}
          </div>
        ) : (
          <strong>
            {range.start.split('-').reverse().join('.')} –{' '}
            {range.end.split('-').reverse().join('.')}
          </strong>
        )}
        {!valid ? (
          <p>Zeitraum prüfen (maximal zehn Jahre pro Ansicht)</p>
        ) : (
          <>
            <div className="metric-kpis">
              {[
                ['Tagesmittel', format(summary.mean, t)],
                ['Vorperiode · Ø', format(last?.mean ?? null, t)],
                ['Erfasste Tage', summary.days],
                ...(t
                  ? [
                      [
                        'Gesamt',
                        t.kind === 'scale' ||
                        t.kind === 'boolean' ||
                        t.unit === '%'
                          ? '–'
                          : format(summary.sum, t),
                      ],
                      ['Minimum', format(summary.min, t)],
                      ['Maximum', format(summary.max, t)],
                      [
                        'Zielquote',
                        summary.rate === null
                          ? '–'
                          : number(summary.rate) + ' %',
                      ],
                    ]
                  : []),
              ].map(([label, n]) => (
                <div key={label}>
                  <span>{label}</span>
                  <strong>{n}</strong>
                </div>
              ))}
            </div>
            {split.map((g) => (
              <div key={g.id}>
                {g.name} · {g.count} Einheiten ·{' '}
                {g.minutes === null
                  ? 'Keine Dauer'
                  : number(g.minutes) + ' min'}
              </div>
            ))}
            <strong>{t?.unit ?? 'Punkte / 100'}</strong>
            <Plot
              rows={rows}
              unit={t?.unit ?? 'Punkte / 100'}
              color={t?.color}
              labels={labels}
              average={mean ? summary.mean : null}
              target={goal}
            />
            <div className="metric-tools">
              <label>
                <input
                  type="checkbox"
                  checked={mean}
                  onChange={() => showMean(!mean)}
                />{' '}
                Durchschnitt
              </label>
              {t && (
                <label>
                  <input
                    type="checkbox"
                    checked={goal}
                    onChange={() => showGoal(!goal)}
                  />{' '}
                  Ziellinie
                </label>
              )}
              <label>
                <input
                  type="checkbox"
                  checked={labels}
                  onChange={() => showLabels(!labels)}
                />{' '}
                Werte
              </label>
            </div>
            <h3>Kalender</h3>
            <div className="metric-calendar">
              {['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((d) => (
                <b key={d}>{d}</b>
              ))}
              {rows.map((row, i) => (
                <button
                  key={row.date}
                  style={i === 0 ? { gridColumnStart: offset + 1 } : undefined}
                  className={row.value !== null ? 'measured' : ''}
                  disabled={row.date > today}
                  aria-pressed={day === row.date}
                  aria-label={row.date + ' · ' + format(row.value, t)}
                  onClick={() => select(row.date)}
                >
                  {period === 'month'
                    ? Number(row.date.slice(8))
                    : row.date.slice(8) + '.' + row.date.slice(5, 7)}
                  <span>
                    {row.value === null ? '–' : number(Math.round(row.value))}
                  </span>
                </button>
              ))}
            </div>
            <h3>
              {day.split('-').reverse().join('.')} · {format(value, t)}
            </h3>
            {selectedGoal && selectedGoal.type !== 'none' && (
              <p>
                Ziel je {periods[selectedGoal.period]} ·{' '}
                {format(selectedGoal.value, t)}
                {value !== null && selectedGoal.period === 'day'
                  ? meets(selectedGoal, value)
                    ? ' · Erreicht'
                    : ' · Nicht erreicht'
                  : ''}
              </p>
            )}
            {details && (
              <>
                {!details.items.length && <p>Keine geplanten Aktivitäten</p>}
                {details.items.map((item) => (
                  <div key={item.kind + item.id}>
                    {item.done ? '✓ Erledigt' : '○ Offen'} · {item.title}
                  </div>
                ))}
              </>
            )}
            {t?.source === 'manual' && (
              <>
                <button
                  className="button primary"
                  disabled={!day || day > today}
                  onClick={() =>
                    setEdit(
                      t.special === 'normal'
                        ? ''
                        : (entries.find((e) => e.date === day)?.id ?? ''),
                    )
                  }
                >
                  Wert eintragen
                </button>
                <h3>Einträge</h3>
                <Batch rows={entries}>
                  {(e) => (
                    <article key={e.id} className="metric-log">
                      <div>
                        <strong>
                          {e.date} · {format(e.value, t)}
                        </strong>
                        {e.bed && (
                          <p>
                            {e.bed} – {e.wake}
                          </p>
                        )}
                        {e.quality && <p>Qualität {e.quality}/5</p>}
                        <p>{e.note}</p>
                      </div>
                      <div className="metric-tools">
                        <button
                          className="button secondary"
                          onClick={() => setEdit(e.id)}
                        >
                          Bearbeiten
                        </button>
                        <button
                          className="button secondary"
                          onClick={() => {
                            if (confirm('Diesen Messwert löschen?'))
                              update((s) => ({
                                ...s,
                                trackers: s.trackers?.map((x) =>
                                  x.id === t.id
                                    ? {
                                        ...x,
                                        entries: x.entries.filter(
                                          (v) => v.id !== e.id,
                                        ),
                                      }
                                    : x,
                                ),
                              }))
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
          </>
        )}
        {t && edit !== undefined && (
          <Measure
            t={t}
            initial={entries.find((e) => e.id === edit)}
            day={day}
            close={() => setEdit(undefined)}
          />
        )}
      </section>
    </ModalLayer>
  )
}
export function Quick({ t, day }: { t: Tracker; day: string }) {
  const [open, set] = useState(false)
  return (
    <>
      <button className="button secondary" onClick={() => set(true)}>
        <Plus size={16} />
        Eintragen
      </button>
      {open && (
        <Measure
          t={t}
          initial={
            t.special === 'normal'
              ? undefined
              : t.entries.find((e) => e.date === day)
          }
          day={day}
          close={() => set(false)}
        />
      )}
    </>
  )
}
export function MetricTile({
  t,
  settings,
}: {
  t?: Tracker
  settings?: Card['settings']
}) {
  const { data, space } = useSpace()
  const now = useClock(),
    today = toDateKey(now)
  const [open, set] = useState(false)
  const period = settings?.period ?? 'today'
  const range = useMemo(
    () =>
      getPeriodRange(
        period,
        fromDateKey(today),
        settings?.start,
        settings?.end,
      ),
    [period, today, settings?.start, settings?.end],
  )
  const rows = useMemo(
    () => (t ? series(t, data, space, range, today) : []),
    [t, data, space, range, today],
  )
  const stats = t ? summarize(rows, t) : null
  const form = settings?.form ?? 'value'
  const value =
    period === 'today'
      ? (stats?.mean ?? null)
      : settings?.total
        ? (stats?.sum ?? null)
        : (stats?.mean ?? null)
  const goal = t && targetAt(t, today)
  const progress =
    value === null
      ? null
      : goal && goal.type !== 'none' && goal.value
        ? (100 * value) / goal.value
        : t?.unit === '%'
          ? value
          : null
  return (
    <section className="card metric-tile">
      <button className="metric-open" onClick={() => set(true)}>
        {!t ? (
          <Score day={today} />
        ) : (
          <>
            <b>
              {t.name} · {period === 'today' ? 'Heute' : filters[period]}
            </b>
            {form === 'ring' ? (
              <Ring
                value={progress}
                text={progress === null ? '–' : Math.round(progress) + '%'}
              />
            ) : null}
            <strong>{format(value, t)}</strong>
            {form === 'progress' &&
              (progress === null ? (
                <span>Ziel festlegen</span>
              ) : (
                <progress max={100} value={progress} />
              ))}
          </>
        )}
      </button>
      {t && stats && (
        <>
          {(form === 'line' || form === 'bar') && (
            <Plot
              rows={rows}
              bar={form === 'bar'}
              unit={t.unit}
              color={t.color}
              target={settings?.target}
              average={settings?.average ? stats.mean : null}
            />
          )}
          {settings?.average && <span>Ø {format(stats.mean, t)}</span>}
          {settings?.total && <span>Gesamt {format(stats.sum, t)}</span>}
          {settings?.daily && (
            <span>
              Heute{' '}
              {format(
                series(t, data, space, { start: today, end: today })[0]
                  ?.value ?? null,
                t,
              )}
            </span>
          )}
          {settings?.quick && t.source === 'manual' && (
            <Quick t={t} day={today} />
          )}
        </>
      )}
      {open && <Report t={t} close={() => set(false)} />}
    </section>
  )
}
