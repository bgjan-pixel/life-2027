import { useEffect, useRef, useState } from 'react'
import { Coffee, Expand, Hourglass, Minimize, Clock, Timer } from 'lucide-react'
import type { LearningTimer, SchoolData } from '../types/school'
import { timerState, saveFocus } from '../lib/focusTimer'

const modes = [
  ['pomodoro', 'Pomodoro 25/5', Coffee],
  ['deep', 'Deep Focus 50/10', Hourglass],
  ['stopwatch', 'Stoppuhr', Clock],
  ['custom', 'Individuell', Timer],
] as const
function duration(seconds: number) {
  return [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
    .map((n) => String(n).padStart(2, '0'))
    .join(':')
}
export function StudyTimer({
  data,
  setData,
}: {
  data: SchoolData
  setData: React.Dispatch<React.SetStateAction<SchoolData>>
}) {
  const [now, tick] = useState(Date.now)
  const [full, expand] = useState(false)
  const [notify, enable] = useState(false)
  const [sound, setSound] = useState(false)
  const audio = useRef<AudioContext | null>(null)
  const subjects = data.subjects.filter(
    (s) => !s.isArchived || data.timer?.subjectId === s.id,
  )
  const timer: LearningTimer = data.timer ?? {
    subjectId: subjects[0]?.id ?? '',
    running: false,
    accumulatedSeconds: 0,
    mode: 'stopwatch',
  }
  const state = timerState(timer, now)
  const phase = state.finished
    ? 'Zyklus beendet'
    : state.onBreak
      ? 'Pause'
      : 'Lernzeit'
  const previous = useRef(phase)
  const locked =
    timer.running || !!timer.startedAt || timer.accumulatedSeconds > 0
  useEffect(() => {
    if (!timer.running || state.finished) return
    const interval = setInterval(() => tick(Date.now()), 500)
    return () => clearInterval(interval)
  }, [timer.running, state.finished])
  useEffect(
    () => () => {
      void audio.current?.close()
    },
    [],
  )
  useEffect(() => {
    if (previous.current !== phase && timer.running && phase !== 'Lernzeit') {
      if (notify && Notification.permission === 'granted') {
        try {
          new Notification(phase)
        } catch {
          /* Browser unterstützt keine lokalen Mitteilungen. */
        }
      }
      if (sound && audio.current) {
        const ctx = audio.current
        const signal = ctx.createOscillator(),
          volume = ctx.createGain()
        volume.gain.value = 0.05
        signal.connect(volume).connect(ctx.destination)
        signal.start()
        signal.stop(ctx.currentTime + 0.2)
      }
    }
    previous.current = phase
  }, [phase, timer.running, notify, sound])
  function patch(fields: Partial<LearningTimer>) {
    if (!timer.subjectId) return
    setData((current) => ({ ...current, timer: { ...timer, ...fields } }))
  }
  function toggle() {
    const time = Date.now()
    tick(time)
    patch(
      timer.running
        ? {
            running: false,
            accumulatedSeconds: timerState(timer, time).elapsed,
          }
        : { running: true, startedAt: new Date(time).toISOString() },
    )
  }
  function finish(repeat = false) {
    const time = Date.now(),
      id = crypto.randomUUID()
    setData((current) => saveFocus(current, time, id, repeat))
    tick(time)
    if (!repeat) expand(false)
  }
  if (!subjects.length)
    return <p>Lege zum Speichern der Lernzeit zuerst ein Fach an.</p>
  return (
    <div
      className={'studio study' + (full ? ' fullscreen' : '')}
      onKeyDown={(e) => {
        if (e.key === 'Escape') expand(false)
      }}
    >
      <button type="button" onClick={() => expand(!full)}>
        {full ? <Minimize /> : <Expand />}
        {full ? 'Fokus schließen' : 'Fokusmodus'}
      </button>
      {!full && (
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
          <label>
            Fach
            <select
              value={timer.subjectId}
              disabled={locked}
              onChange={(e) => patch({ subjectId: e.target.value })}
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <input
            placeholder="Lernthema (optional)"
            value={timer.topic ?? ''}
            onChange={(e) => patch({ topic: e.target.value })}
          />
          {timer.mode === 'custom' && (
            <div className="form-grid">
              {(['focusMinutes', 'breakMinutes'] as const).map((k) => (
                <label key={k}>
                  {k === 'focusMinutes' ? 'Lernminuten' : 'Pausenminuten'}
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
          <circle cx="60" cy="60" r="54" stroke="#d4c5e2" />
          <circle
            cx="60"
            cy="60"
            r="54"
            stroke="#78668e"
            pathLength="100"
            strokeDasharray={state.progress * 100 + ' 100'}
          />
        </svg>
        <div>
          <span aria-live="polite">
            {phase}
            {!timer.running && locked ? ' · angehalten' : ''}
          </span>
          <strong>{duration(state.remaining)}</strong>
          <small>Gelernt · {duration(state.studied)}</small>
        </div>
      </div>
      <div className="choices">
        {!state.finished && (
          <button type="button" onClick={toggle}>
            {timer.running ? 'Anhalten' : locked ? 'Fortsetzen' : 'Start'}
          </button>
        )}
        {state.finished && (
          <button onClick={() => finish(true)}>
            Speichern und nächster Zyklus
          </button>
        )}
        <button disabled={!state.studied} onClick={() => finish()}>
          Stopp & speichern
        </button>
        <button
          onClick={() => {
            if (!locked || confirm('Ungespeicherte Zeit zurücksetzen?'))
              patch({
                running: false,
                accumulatedSeconds: 0,
                startedAt: undefined,
              })
          }}
        >
          Zurücksetzen
        </button>
      </div>
      {!full && (
        <details>
          <summary>Hinweise und Signale</summary>
          <p>
            Gespeichert werden gerundete Lernminuten ohne Pause. Der nächste
            Zyklus startet manuell. Signale funktionieren nur bei geöffneter
            Timeransicht und können im Hintergrund ausbleiben.
          </p>
          {typeof AudioContext !== 'undefined' && (
            <button
              aria-pressed={sound}
              onClick={() => {
                audio.current ??= new AudioContext()
                void audio.current.resume()
                setSound(!sound)
              }}
            >
              Signalton {sound ? 'aus' : 'an'}
            </button>
          )}
          {typeof Notification !== 'undefined' && (
            <button
              aria-pressed={notify}
              onClick={async () => {
                if (notify) enable(false)
                else if ((await Notification.requestPermission()) === 'granted')
                  enable(true)
                else alert('Mitteilungen nicht erlaubt.')
              }}
            >
              Browserhinweise {notify ? 'aus' : 'an'}
            </button>
          )}
        </details>
      )}
    </div>
  )
}
