import { useState, type FormEvent } from 'react'
import { useSpace } from '../hooks/useSpace'
import { ModalLayer } from './ModalLayer'
import { IconPicker } from './HabitIcon'
import { getTodayKey } from '../lib/date'
import { sleepMinutes, withMeasurement, targetAt } from '../lib/metrics'
import {
  sourceDefaults,
  sources,
  definition,
  methods,
  kinds,
  goals,
  periods,
  type Tracker,
  type Measurement,
  type Goal,
} from '../lib/trackerModel'

export function Choices({ items }: { items: Record<string, string> }) {
  return Object.entries(items).map(([v, label]) => (
    <option key={v} value={v}>
      {label}
    </option>
  ))
}
type Props = { t: Tracker; close: () => void }
export function Configure({ t, close }: Props) {
  const { data, space, update } = useSpace()
  const exists = space.trackers?.some((v) => v.id === t.id)
  const [v, set] = useState(t)
  const [error, warn] = useState('')
  const today = getTodayKey()
  const old = targetAt(t, today)
  const [goal, change] = useState<Goal>({
    type:
      t.special === 'screen' ? 'max' : t.special === 'sleep' ? 'min' : 'none',
    period: 'day',
    value: t.special === 'screen' ? 180 : t.special === 'sleep' ? 480 : 1,
    upper: 10,
    ...old,
    from: exists ? today : '0001-01-01',
  })
  const patch = (p: Partial<Tracker>) => set({ ...v, ...p })
  const auto = v.source !== 'manual',
    fixed = !!t.entries.length || v.special !== 'normal'
  const list = ['sport', 'workouts'].includes(v.source)
    ? data.sportCategories
    : ['study', 'lessons'].includes(v.source)
      ? data.school.subjects
      : null
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const values = new FormData(e.currentTarget)
    const next = {
      ...goal,
      value: Number(values.get('goal') ?? goal.value),
      upper: Number(values.get('upper') ?? goal.upper),
    }
    const changed =
      !old ||
      old.type !== next.type ||
      old.value !== next.value ||
      old.period !== next.period ||
      old.upper !== next.upper
    const result = definition.safeParse({
      ...v,
      targets: changed
        ? [...v.targets.filter((g) => g.from !== next.from), next]
        : v.targets,
    })
    if (!result.success)
      return warn('Bitte Namen, Einheit, Skala und Zielgrenzen prüfen.')
    if (
      update((s) => ({
        ...s,
        trackers: exists
          ? s.trackers?.map((item) => (item.id === t.id ? result.data : item))
          : [...(s.trackers ?? []), result.data],
      }))
    )
      close()
  }
  return (
    <ModalLayer title="Tracker konfigurieren" close={close}>
      <form className="modal track-form" onSubmit={save}>
        <h2>{exists ? 'Tracker bearbeiten' : 'Tracker erstellen'}</h2>
        <label>
          Name
          <input
            required
            maxLength={100}
            value={v.name}
            onChange={(e) => patch({ name: e.target.value })}
          />
        </label>
        <label>
          Beschreibung
          <input
            value={v.description}
            onChange={(e) => patch({ description: e.target.value })}
          />
        </label>
        <div className="track-pair">
          <IconPicker
            value={v.icon}
            color={v.color}
            onChange={(icon) => patch({ icon })}
          />
          <label>
            Farbe
            <input
              type="color"
              value={v.color}
              onChange={(e) => patch({ color: e.target.value })}
            />
          </label>
        </div>
        <label>
          Datenquelle
          <select
            value={v.source}
            disabled={fixed}
            onChange={(e) =>
              patch(sourceDefaults(e.target.value as Tracker['source']))
            }
          >
            <Choices items={sources} />
          </select>
        </label>
        {list && (
          <label>
            Auswahl
            <select
              value={v.filter}
              onChange={(e) => patch({ filter: e.target.value })}
            >
              <option value="">Alle</option>
              {list.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="track-pair">
          <label>
            Datentyp
            <select
              disabled={fixed || auto}
              value={v.kind}
              onChange={(e) => {
                const kind = e.target.value as Tracker['kind']
                patch({
                  kind,
                  unit:
                    kind === 'duration'
                      ? 'Minuten'
                      : kind === 'boolean'
                        ? 'Ja/Nein'
                        : 'Anzahl',
                  method: kind === 'boolean' ? 'last' : v.method,
                })
              }}
            >
              <Choices items={kinds} />
            </select>
          </label>
          <label>
            Einheit
            <input
              list="units"
              required
              disabled={
                auto || fixed || v.kind === 'duration' || v.kind === 'boolean'
              }
              value={v.unit}
              onChange={(e) => patch({ unit: e.target.value })}
            />
          </label>
        </div>
        <datalist id="units">
          {[
            'Stunden',
            'Minuten',
            'Schritte',
            'Liter',
            'Milliliter',
            'Seiten',
            'Kilometer',
            'Kilogramm',
            'Anzahl',
            '%',
          ].map((u) => (
            <option key={u}>{u}</option>
          ))}
        </datalist>
        {v.kind === 'scale' && (
          <div className="track-pair">
            {(['low', 'high'] as const).map((k) => (
              <label key={k}>
                {k === 'low' ? 'Minimum' : 'Maximum'}
                <input
                  type="number"
                  required
                  value={v[k]}
                  onChange={(e) => patch({ [k]: Number(e.target.value) })}
                />
              </label>
            ))}
          </div>
        )}
        <div className="track-pair">
          <label>
            Erfassung je
            <select
              value={v.frequency}
              onChange={(e) =>
                patch({ frequency: e.target.value as Tracker['frequency'] })
              }
            >
              <Choices items={periods} />
            </select>
          </label>
          <label>
            Aggregation
            <select
              disabled={v.special !== 'normal' || v.kind === 'boolean'}
              value={v.method}
              onChange={(e) =>
                patch({ method: e.target.value as Tracker['method'] })
              }
            >
              <Choices items={methods} />
            </select>
          </label>
        </div>
        <div className="track-pair">
          <label>
            Ziel
            <select
              value={goal.type}
              onChange={(e) =>
                change({ ...goal, type: e.target.value as Goal['type'] })
              }
            >
              <Choices items={goals} />
            </select>
          </label>
          {goal.type !== 'none' && (
            <label>
              Ziel je
              <select
                value={goal.period}
                onChange={(e) =>
                  change({ ...goal, period: e.target.value as Goal['period'] })
                }
              >
                <Choices items={periods} />
              </select>
            </label>
          )}
        </div>
        {goal.type !== 'none' && (
          <div className="track-pair">
            <label>
              Zielwert ({v.unit})
              <input
                name="goal"
                type="number"
                step="any"
                required
                defaultValue={goal.value}
              />
            </label>
            {goal.type === 'range' && (
              <label>
                Obergrenze
                <input
                  name="upper"
                  type="number"
                  step="any"
                  required
                  defaultValue={goal.upper}
                />
              </label>
            )}
          </div>
        )}
        <label>
          <input
            type="checkbox"
            checked={v.visible}
            onChange={() => patch({ visible: !v.visible })}
          />{' '}
          Sichtbar
        </label>
        <label>
          <input
            type="checkbox"
            checked={v.recap}
            onChange={() => patch({ recap: !v.recap })}
          />{' '}
          Im Weekly Recap
        </label>
        {error && <p role="alert">{error}</p>}
        <footer>
          <button type="button" className="button secondary" onClick={close}>
            Abbrechen
          </button>
          <button className="button primary">Speichern</button>
        </footer>
      </form>
    </ModalLayer>
  )
}
export function Measure({
  t,
  close,
  initial,
  day,
}: { initial?: Measurement; day?: string } & Props) {
  const { update } = useSpace()
  const [error, warn] = useState('')
  const [times, toggle] = useState(!!initial?.bed)
  const today = getTodayKey()
  const [date, select] = useState(initial?.date ?? day ?? today)
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const str = (name: string) => String(fd.get(name) ?? '')
    try {
      const value = times
        ? sleepMinutes(date, str('bed'), str('wake'))
        : t.kind === 'duration'
          ? Number(str('hours')) * 60 + Number(str('minutes'))
          : Number(str('value'))
      const now = new Date().toISOString()
      const entry = {
        id: initial?.id ?? crypto.randomUUID(),
        date,
        value,
        quality: Number(str('quality')) || undefined,
        note: str('note'),
        bed: str('bed') || undefined,
        wake: str('wake') || undefined,
        created: initial?.created ?? now,
        changed: now,
        zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }
      const next = withMeasurement(t, entry)
      if (
        update((s) => ({
          ...s,
          trackers: s.trackers?.map((row) => (row.id === t.id ? next : row)),
        }))
      )
        close()
    } catch (err) {
      warn(
        err instanceof Error && err.name === 'Error'
          ? err.message
          : 'Bitte Wert und Datum prüfen.',
      )
    }
  }
  return (
    <ModalLayer title="Messwert" close={close}>
      <form className="modal track-form" onSubmit={save}>
        <h2>{t.name}</h2>
        <label>
          {t.special === 'sleep' ? 'Aufwachdatum' : 'Datum'}
          <input
            type="date"
            required
            max={today}
            value={date}
            onChange={(e) => select(e.target.value)}
          />
        </label>
        {t.special === 'sleep' && (
          <label>
            <input
              type="checkbox"
              checked={times}
              onChange={() => toggle(!times)}
            />{' '}
            Schlafzeiten verwenden
          </label>
        )}
        {times ? (
          <div className="track-pair">
            <label>
              Einschlafzeit
              <input
                name="bed"
                type="time"
                required
                defaultValue={initial?.bed}
              />
            </label>
            <label>
              Aufwachzeit
              <input
                name="wake"
                type="time"
                required
                defaultValue={initial?.wake}
              />
            </label>
          </div>
        ) : t.kind === 'duration' ? (
          <div className="track-pair">
            <label>
              Stunden
              <input
                type="number"
                name="hours"
                required
                min={0}
                defaultValue={Math.floor((initial?.value ?? 0) / 60)}
              />
            </label>
            <label>
              Minuten
              <input
                type="number"
                name="minutes"
                required
                min={0}
                max={59}
                defaultValue={(initial?.value ?? 0) % 60}
              />
            </label>
          </div>
        ) : t.kind === 'boolean' ? (
          <label>
            Wert
            <select name="value" defaultValue={initial?.value ?? 1}>
              <option value="1">Ja</option>
              <option value="0">Nein</option>
            </select>
          </label>
        ) : (
          <label>
            Wert ({t.unit})
            <input
              required
              type="number"
              step={t.kind === 'integer' ? 1 : 'any'}
              name="value"
              min={t.kind === 'scale' ? t.low : undefined}
              max={t.kind === 'scale' ? t.high : undefined}
              defaultValue={initial?.value}
            />
          </label>
        )}
        {t.special === 'sleep' && (
          <label>
            Schlafqualität (1–5)
            <input
              type="number"
              min={1}
              max={5}
              name="quality"
              defaultValue={initial?.quality}
            />
          </label>
        )}
        <label>
          Notiz
          <textarea name="note" defaultValue={initial?.note} />
        </label>
        {error && <p role="alert">{error}</p>}
        <footer>
          <button className="button secondary" type="button" onClick={close}>
            Abbrechen
          </button>
          <button className="button primary">Speichern</button>
        </footer>
      </form>
    </ModalLayer>
  )
}
