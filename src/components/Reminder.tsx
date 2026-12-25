import { useState } from 'react'
import { Bell } from 'lucide-react'
import { useSpace } from '../hooks/useSpace'
import type { Rule } from '../lib/personal'
import { offsets } from '../lib/alerts'
import { toggle } from '../lib/personal'
const names = [
  'Zum Termin',
  '5 Minuten vorher',
  '10 Minuten vorher',
  '15 Minuten vorher',
  '30 Minuten vorher',
  '1 Stunde vorher',
  '1 Tag vorher',
  '1 Woche vorher',
]
export function useReminder(kind: Rule['kind'], id?: string) {
  const { space, saveWith } = useSpace()
  const existing = space.rules?.find((v) => v.kind === kind && v.id === id)
  const [draft, set] = useState<Rule>(
    () =>
      space.rules?.find((v) => v.kind === kind && v.id === id) ?? {
        kind,
        id: id ?? crypto.randomUUID(),
        since: 0,
        clock: '09:00',
        offsets: [],
      },
  )
  function save(action: () => void) {
    if (!draft.offsets.length && !draft.custom && !existing) {
      action()
      return
    }
    saveWith({ ...draft, since: draft.since || Date.now() }, action)
  }
  const count = draft.offsets.length + Number(!!draft.custom)
  const control = (
    <details className="reminder">
      <summary>
        <Bell size={16} /> Erinnerungen · {count || 'Keine'}
      </summary>
      <p>
        {kind === 'habit'
          ? 'Für tägliche Habits und feste Wochentage. Bei flexibler Häufigkeit einen Einzelzeitpunkt wählen.'
          : 'Ohne Terminzeit gilt die gewählte Uhrzeit.'}
      </p>
      <label>
        Uhrzeit ohne Zeitangabe
        <input
          type="time"
          value={draft.clock}
          onChange={(e) => set({ ...draft, clock: e.target.value || '09:00' })}
        />
      </label>
      {offsets.map((v, i) => (
        <label key={v}>
          <input
            type="checkbox"
            checked={draft.offsets.includes(v)}
            onChange={() =>
              set({ ...draft, offsets: toggle(draft.offsets, v) })
            }
          />
          {names[i]}
        </label>
      ))}
      <label>
        Einmaliger Zeitpunkt
        <input
          type="datetime-local"
          value={draft.custom ?? ''}
          onChange={(e) =>
            set({ ...draft, custom: e.target.value || undefined })
          }
        />
      </label>
      <button
        type="button"
        onClick={() => set({ ...draft, offsets: [], custom: undefined })}
      >
        Keine Erinnerung
      </button>
    </details>
  )
  return { id: draft.id, save, control }
}
