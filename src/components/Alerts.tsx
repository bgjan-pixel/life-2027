import { useMemo, useEffect, useRef, useState } from 'react'
import { Bell, Check, Trash2, Timer } from 'lucide-react'
import { useSpace } from '../hooks/useSpace'
import { modules } from '../lib/modules'
import { initialPrefs, kinds, toggle, type Prefs } from '../lib/personal'
import { mark, pending, quiet, schedule, type Alert } from '../lib/alerts'
import type { Entry } from '../lib/planner'
import { addDays } from '../lib/date'

let audio: AudioContext | undefined
function prepare() {
  try {
    audio ??= new AudioContext()
    void audio.resume().catch(() => {})
  } catch {
    /* Audio ist optional. */
  }
}
function signal(p: Prefs, count: number) {
  if (
    p.browser &&
    typeof Notification !== 'undefined' &&
    Notification.permission === 'granted'
  ) {
    try {
      new Notification('life.2027', {
        body:
          count === 1
            ? 'Eine Erinnerung ist fällig.'
            : count + ' Erinnerungen sind fällig.',
        tag: 'life-reminders',
        silent: true,
      })
    } catch {
      /* Der Eintrag bleibt in der App. */
    }
  }
  if (p.sound && audio?.state === 'running') {
    const tone = audio.createOscillator(),
      gain = audio.createGain()
    gain.gain.value = 0.04
    tone.connect(gain).connect(audio.destination)
    tone.start()
    tone.stop(audio.currentTime + 0.18)
  }
}
export function AlertSettings() {
  const { space, update } = useSpace()
  const p = space.alerts ?? initialPrefs
  const [message, set] = useState('')
  function patch(changes: Partial<Prefs>) {
    update((s) => ({
      ...s,
      alerts: { ...(s.alerts ?? initialPrefs), ...changes },
    }))
  }
  return (
    <details className="card studio reminder">
      <summary>
        <Bell size={18} /> Benachrichtigungen
      </summary>
      <p>
        Die Glocke holt verpasste Erinnerungen beim Öffnen nach. Bei
        geschlossenem Browser, Gerätesperre oder gedrosselten Tabs sind
        pünktliche Signale nicht garantiert. Ton kann nach dem Neuladen eine
        Interaktion erfordern.
      </p>
      <h3>Bereiche</h3>
      {(['tasks', 'school', 'habits', 'sport', 'calendar'] as const).map(
        (id) => (
          <label key={id}>
            <input
              type="checkbox"
              checked={!p.muted.includes(id)}
              onChange={() => patch({ muted: toggle(p.muted, id) })}
            />
            {modules[id].label}
          </label>
        ),
      )}
      <h3>Arten</h3>
      {kinds.map((kind, i) => (
        <label key={kind}>
          <input
            type="checkbox"
            checked={!p.blocked.includes(kind)}
            onChange={() => patch({ blocked: toggle(p.blocked, kind) })}
          />
          {
            [
              'Aufgaben und Hausaufgaben',
              'Habits',
              'Prüfungen',
              'Termine und geplantes Training',
              'Fokusphasen',
            ][i]
          }
        </label>
      ))}
      <label>
        <input
          type="checkbox"
          checked={p.pause}
          onChange={() => patch({ pause: !p.pause })}
        />
        Hinweise ausgeblendeter Bereiche vollständig ausblenden
      </label>
      <small>
        Sonst bleiben bereits zugestellte Hinweise sichtbar. Neue Signale
        pausieren in beiden Fällen.
      </small>
      <label>
        <input
          type="checkbox"
          checked={p.sound}
          onChange={() => {
            if (!p.sound) prepare()
            patch({ sound: !p.sound })
          }}
        />
        Signalton
      </label>
      <label>
        <input
          type="checkbox"
          checked={p.browser}
          onChange={async () => {
            if (p.browser) {
              patch({ browser: false })
              return
            }
            try {
              if (
                typeof Notification !== 'undefined' &&
                (await Notification.requestPermission()) === 'granted'
              ) {
                patch({ browser: true })
                set('')
                return
              }
            } catch {
              /* Keine Berechtigung. */
            }
            set('Browserhinweise sind nicht verfügbar oder wurden abgelehnt.')
          }}
        />
        Browserhinweise
      </label>
      {message && <p role="status">{message}</p>}
      <h3>Ruhezeit</h3>
      <div className="note-tools">
        {(['from', 'until'] as const).map((k) => (
          <label key={k}>
            {k === 'from' ? 'Von' : 'Bis'}
            <input
              type="time"
              value={p[k] ?? ''}
              onChange={(e) => patch({ [k]: e.target.value || undefined })}
            />
          </label>
        ))}
      </div>
    </details>
  )
}
const display = (n: number) =>
  new Date(n).toLocaleString('de-DE', {
    dateStyle: 'short',
    timeStyle: 'short',
  })
export function Alerts({
  open,
  focus,
}: {
  open: (e: Entry) => void
  focus: () => void
}) {
  const { data, space, update, owner, error } = useSpace()
  const ref = useRef<HTMLDialogElement>(null)
  const [now, tick] = useState(Date.now)
  const [view, choose] = useState('Ungelesen')
  const [limit, more] = useState(30)
  const prefs = space.alerts ?? initialPrefs
  useEffect(() => {
    function sync() {
      tick(Date.now())
    }
    function sound() {
      if (prefs.sound) prepare()
    }
    const timer = setInterval(sync, 5000)
    document.addEventListener('visibilitychange', sync)
    window.addEventListener('focus', sync)
    window.addEventListener('pageshow', sync)
    window.addEventListener('pointerdown', sound, { once: true })
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', sync)
      window.removeEventListener('focus', sync)
      window.removeEventListener('pageshow', sync)
      window.removeEventListener('pointerdown', sound)
    }
  }, [prefs.sound])
  const rows = useMemo(() => schedule(data, space, now), [data, space, now])
  const due = rows.filter((v) => v.at <= now).reverse()
  const unread = due.filter((v) => !v.status.read)
  const next = rows.filter((v) => v.at > now)
  const list = view === 'Alle' ? due : view === 'Anstehend' ? next : unread
  useEffect(() => {
    const fresh = pending(rows, now)
    if (!fresh.length || error) return
    let cancelled = false
    function dispatch() {
      if (cancelled) return
      const sent = Date.now()
      let count=0
 const ok=update(s=>{
 const keys=fresh.filter(v=>{const state=s.notices?.[v.key];return !state?.sent&&!state?.read&&!state?.removed&&(!state?.snooze||state.snooze<=sent)}).map(v=>v.key)
 count=keys.length
 return count?mark(s,keys,{sent}):s
 })
 if(ok&&count&&!quiet(prefs,new Date(sent)))signal(prefs,count)
    }
    if (navigator.locks)
      void navigator.locks.request('life-reminders-' + owner, dispatch)
    else dispatch()
    return () => {
      cancelled = true
    }
  }, [rows, error, now, owner, prefs, update])
  function snooze(v: Alert, at: number) {
    if (at > Date.now())
      update((s) =>
        mark(s, [v.key], { snooze: at, read: false, sent: undefined }),
      )
  }
  return (
    <>
      <button
        className="button secondary"
        aria-label={'Benachrichtigungen (' + unread.length + ')'}
        onClick={() => {
          tick(Date.now())
          ref.current?.showModal()
        }}
      >
        <Bell size={18} />
        {unread.length || null}
      </button>
      <dialog
        ref={ref}
        className="card note-editor inbox"
        aria-label="Benachrichtigungen"
      >
        <div className="note-tools">
          <h2>Benachrichtigungen</h2>
          <button onClick={() => ref.current?.close()}>Schließen</button>
        </div>
        <div className="note-tools">
          {['Ungelesen', 'Alle', 'Anstehend'].map((t) => (
            <button
              key={t}
              aria-pressed={view === t}
              onClick={() => {
                choose(t)
                more(30)
              }}
            >
              {t}
            </button>
          ))}
        </div>
        {unread.length > 0 && (
          <button
            onClick={() =>
              update((s) =>
                mark(
                  s,
                  unread.map((v) => v.key),
                  { read: true },
                ),
              )
            }
          >
            Alle als gelesen markieren
          </button>
        )}
        {error && <p role="alert">{error}</p>}
        {!list.length && <p>Keine Hinweise in dieser Ansicht.</p>}
        {list.slice(0, limit).map((v) => {
          const e = v.entry,
            isFocus = v.key.startsWith('["focus"'),
            Icon = isFocus ? Timer : modules[e.area].icon
          const locked =
            !isFocus &&
            (space.hidden.includes(e.area) ||
              (e.kind === 'event' && space.hidden.includes('calendar')))
          return (
            <article key={v.key}>
              <small>
                {isFocus ? 'Fokus' : modules[e.area].label} · {display(v.at)} ·{' '}
                {v.at > now
                  ? 'Geplant'
                  : v.status.read
                    ? 'Gelesen'
                    : 'Ungelesen'}
              </small>
              <button
                className="note-tools"
                disabled={locked}
                onClick={() => {
                  ref.current?.close()
                  if (isFocus) focus()
                  else open(e)
                }}
              >
                <Icon size={17} />
                <strong>{e.title}</strong>
              </button>
              <p>
                {isFocus
                  ? 'Timerphase wechseln'
                  : 'Termin am ' + display(v.due)}
              </p>
              <div className="note-tools">
                {!v.status.read && v.at <= now && (
                  <button
                    onClick={() =>
                      update((s) => mark(s, [v.key], { read: true }))
                    }
                  >
                    <Check size={16} />
                    Gelesen
                  </button>
                )}
                <button
                  aria-label="Hinweis entfernen"
                  onClick={() =>
                    update((s) => mark(s, [v.key], { removed: true }))
                  }
                >
                  <Trash2 size={16} />
                </button>
              </div>
              {v.at <= now && (
                <details>
                  <summary>Verschieben</summary>
                  <div className="note-tools">
                    {[5, 15, 30, 60].map((n) => (
                      <button
                        key={n}
                        onClick={() => snooze(v, Date.now() + 60000 * n)}
                      >
                        {n} min
                      </button>
                    ))}
                    <button onClick={() => snooze(v, +addDays(new Date(), 1))}>
                      Morgen
                    </button>
                  </div>
                  <form
                    onSubmit={(ev) => {
                      ev.preventDefault()
                      const d = ev.currentTarget.elements.namedItem(
                        'at',
                      ) as HTMLInputElement
                      const at = +new Date(d.value)
                      if (at <= Date.now()) {
                        d.setCustomValidity('Zeitpunkt in der Zukunft wählen.')
                        d.reportValidity()
                      } else snooze(v, at)
                    }}
                  >
                    <input
                      aria-label="Verschieben auf"
                      type="datetime-local"
                      required
                      name="at"
                      onInput={(ev) => ev.currentTarget.setCustomValidity('')}
                    />
                    <button>Übernehmen</button>
                  </form>
                </details>
              )}
            </article>
          )
        })}
        {list.length > limit && (
          <button onClick={() => more(limit + 30)}>Mehr anzeigen</button>
        )}
      </dialog>
    </>
  )
}
