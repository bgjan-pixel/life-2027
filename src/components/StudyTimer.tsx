import { useEffect, useState, useRef } from 'react'
import { Coffee, Expand, Hourglass, Clock, Timer } from 'lucide-react'
import type { Focus } from '../lib/personal'
import { FocusSummary } from './FocusSummary'
import {
  duration,
  timerState,
  completeFocus,
  pauseFocus,
} from '../lib/focusTimer'
import { useSpace } from '../hooks/useSpace'
const modes = [
  ['pomodoro', 'Pomodoro 25/5', Coffee],
  ['deep', 'Deep Focus 50/10', Hourglass],
  ['stopwatch', 'Stoppuhr', Clock],
  ['custom', 'Individuell', Timer],
] as const
export function FocusDialog({ close }: { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className="card note-editor focus-dialog"
      aria-label="Fokusmodus"
      onCancel={close}
    >
      <StudyTimer full close={close} />
    </dialog>
  )
}
export function StudyTimer({
  full = false,
  close,
  school = false,
}: {
  full?: boolean
  close?: () => void
  school?: boolean
}) {
  const { data, space, owner, commit, update, openFocus, error } = useSpace()
  const [now, tick] = useState(Date.now)
  const [id] = useState(() => crypto.randomUUID())
  const [done, check] = useState(false)
  const legacy = owner === 'guest' ? data.school.timer : null
  const subjects = space.hidden.includes('school')
    ? []
    : data.school.subjects.filter(
        (s) =>
          !s.isArchived ||
          s.id === space.focus?.subjectId ||
          s.id === legacy?.subjectId,
      )
  const timer: Focus = space.focus ?? {
    subjectId: school ? (subjects[0]?.id ?? '') : '',
    running: false,
    accumulatedSeconds: 0,
    ...legacy,
    id,
    mode: legacy?.mode ?? 'stopwatch',
  }
  const task = data.tasks.find(
    (v) =>
      v.id === timer.taskId &&
      !space.hidden.includes(v.source === 'school' ? 'school' : 'tasks'),
  )
  const state = timerState(timer, now)
  const phase = timer.ending
    ? 'Beendet'
    : state.finished
      ? 'Zyklus beendet'
      : state.onBreak
        ? 'Pause'
        : 'Fokus'
  const locked =
    timer.running || !!timer.startedAt || timer.accumulatedSeconds > 0
  useEffect(() => {
    if (!timer.running || state.finished) return
    function sync() {
      tick(Date.now())
    }
    const interval = setInterval(sync, 500)
    document.addEventListener('visibilitychange', sync)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [timer.running, state.finished])
  function patch(fields: Partial<Focus>) {
    const focus = { ...timer, ...fields }
    if (legacy && !space.focus)
      return commit((s) => ({
        space: { ...s.space, focus },
        data: { ...s.data, school: { ...s.data.school, timer: null } },
      }))
    return update((s) => ({ ...s, focus }))
  }
  function toggle() {
    const time = Date.now()
    tick(time)
    patch(
      timer.running
        ? pauseFocus(timer, time)
        : {
            running: true,
            startedAt: new Date(time).toISOString(),
            ending: false,
            endedAt: undefined,
          },
    )
  }
  function stop() {
    const time = Date.now()
    tick(time)
    patch(pauseFocus(timer, time, true))
  }
  function finish(repeat = false) {
    const time = Date.now()
    if (
      commit((s) =>
        completeFocus(
          s,
          timer.id,
          time,
          done,
          repeat ? crypto.randomUUID() : undefined,
        ),
      )
    ) {
      tick(time)
      check(false)
      if (!repeat) close?.()
    }
  }
  return (
    <div className="studio study">
      <div className="note-tools">
        {full ? (
          <button onClick={close}>Fokus schließen</button>
        ) : (
          <button
            type="button"
            onClick={() => {
              if (!space.focus) patch({})
              openFocus()
            }}
          >
            <Expand />
            Fokusmodus
          </button>
        )}
        <strong>{task?.title || timer.topic || 'Freier Fokus'}</strong>
      </div>
      {error && <p role="alert">{error}</p>}
      {(!locked || !full) && !timer.ending && (
        <>
          <div className="modes">
            {modes.map(([id, label, Icon]) => (
              <button
                key={id}
                disabled={locked}
                aria-pressed={id === (timer.mode ?? 'stopwatch')}
                onClick={() => patch({ mode: id })}
              >
                <Icon />
                {label}
              </button>
            ))}
          </div>
          {subjects.length > 0 && (
            <label>
              Fach
              <select
                value={timer.subjectId}
                disabled={locked}
                onChange={(e) => patch({ subjectId: e.target.value })}
              >
                <option value="">Allgemeiner Fokus</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <input
            aria-label="Tätigkeit"
            placeholder="Tätigkeit (optional)"
            value={timer.topic ?? ''}
            onChange={(e) => patch({ topic: e.target.value })}
          />
          {timer.mode === 'custom' && (
            <div className="form-grid">
              {(['focusMinutes', 'breakMinutes'] as const).map((k) => (
                <label key={k}>
                  {k === 'focusMinutes' ? 'Fokusminuten' : 'Pausenminuten'}
                  <input
                    type="number"
                    disabled={locked}
                    min={k === 'focusMinutes' ? 1 : 0}
                    max={1440}
                    value={timer[k] ?? (k === 'focusMinutes' ? 25 : 0)}
                    onChange={(e) =>
                      patch({
                        [k]: Math.min(
                          1440,
                          Math.max(
                            k === 'focusMinutes' ? 1 : 0,
                            Math.round(Number(e.target.value)),
                          ),
                        ),
                      })
                    }
                  />
                </label>
              ))}
            </div>
          )}
        </>
      )}
      <div className="clock-face">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="54" stroke="var(--grid)" />
          <circle
            cx="60"
            cy="60"
            r="54"
            stroke="var(--accent)"
            pathLength="100"
            strokeDasharray={state.progress * 100 + ' 100'}
          />
        </svg>
        <div>
          <span aria-live="polite">
            {phase}
            {!timer.ending && !timer.running && locked ? ' · angehalten' : ''}
          </span>
          <strong>{duration(state.remaining)}</strong>
          <small>Fokus · {duration(state.studied)}</small>
        </div>
      </div>

      <div className="choices">
        {!timer.ending && !state.finished && (
          <button type="button" onClick={toggle}>
            {timer.running ? 'Anhalten' : locked ? 'Fortsetzen' : 'Start'}
          </button>
        )}
        {timer.ending ? (
          <>
            <label>
              Notiz
              <textarea
                value={timer.note ?? ''}
                onChange={(e) => patch({ note: e.target.value })}
              />
            </label>
            <p>
              {subjects.find((s) => s.id === timer.subjectId)?.name ??
                'Allgemeiner Fokus'}{' '}
              · Pause {duration(state.elapsed - state.studied)}
            </p>
            {task &&
              timer.occurrence &&
              !task.completionHistory.some(
                (c) => c.occurrenceDate === timer.occurrence,
              ) && (
                <label>
                  <input
                    type="checkbox"
                    checked={done}
                    onChange={() => check(!done)}
                  />{' '}
                  Aufgabe erledigen
                </label>
              )}
            <button type="button" onClick={() => finish()}>
              Sitzung speichern
            </button>
            {state.finished && (
              <button onClick={() => finish(true)}>
                Speichern und nächster Zyklus
              </button>
            )}
            <button
              onClick={() => patch({ ending: false, endedAt: undefined })}
            >
              Zurück
            </button>
          </>
        ) : (
          <button disabled={!state.studied} onClick={stop}>
            Beenden
          </button>
        )}
        <button
          onClick={() => {
            if (locked && !confirm('Ungespeicherte Zeit zurücksetzen?')) return
            if (legacy && !space.focus)
              commit((s) => ({
                ...s,
                data: { ...s.data, school: { ...s.data.school, timer: null } },
              }))
            else update((s) => ({ ...s, focus: undefined }))
            check(false)
          }}
        >
          Zurücksetzen
        </button>
      </div>
      {!locked && (
        <details>
          <summary>
            Gespeicherte Sitzungen ({space.sessions?.length ?? 0})
          </summary>
          <FocusSummary />
          {(space.sessions ?? [])
            .slice()
            .reverse()
            .map((v) => (
              <p key={v.id}>
                {new Date(v.finishedAt).toLocaleDateString('de-DE')} ·{' '}
                {v.topic || 'Fokus'} · {duration(v.seconds)} {v.note}
              </p>
            ))}
        </details>
      )}
    </div>
  )
}
