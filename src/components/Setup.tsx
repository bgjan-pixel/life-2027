import { useLayoutEffect, useState } from 'react'
import { useSpace } from '../hooks/useSpace'
import { themes, toggle, areaIds } from '../lib/personal'
import { modules, visibleActions } from '../lib/modules'
import { subjects, sports, genres } from '../data/templates'
import { Preferences } from './Preferences'
import { HabitForm } from './HabitForm'
import type { Habit } from '../types/habit'
import type { SchoolData } from '../types/school'
import type { ReadingData } from '../types/reading'
import type { SportCategory } from '../types/sport'

import { Check } from 'lucide-react'
export function Theme() {
  const {
    space: { theme = themes[0], density = 'Standard', mode = 'System' },
  } = useSpace()
  useLayoutEffect(() => {
    const root = document.documentElement
    const query = matchMedia('(prefers-color-scheme: dark)')
    function apply() {
      const dark = mode === 'System' ? query.matches : mode === 'Dunkel'
      root.dataset.mode = dark ? 'dark' : 'light'
      root.style.colorScheme = root.dataset.mode
      root.dataset.theme = theme
      root.dataset.density = density
    }
    apply()
    query.addEventListener('change', apply)
    return () => query.removeEventListener('change', apply)
  }, [theme, mode, density])
  return null
}
export function Design() {
  const { space, update } = useSpace()
  return (
    <div className="studio">
      <div className="note-tools">
        {(['System', 'Hell', 'Dunkel'] as const).map((mode) => (
          <button
            key={mode}
            aria-pressed={(space.mode ?? 'System') === mode}
            onClick={() => update((s) => ({ ...s, mode }))}
          >
            {mode}
          </button>
        ))}
      </div>
      <div className="previews">
        {themes.map((theme) => {
          const selected = (space.theme ?? themes[0]) === theme
          return (
            <button
              key={theme}
              aria-pressed={selected}
              onClick={() => update((s) => ({ ...s, theme }))}
            >
              <span className="mini" data-theme={theme} aria-hidden="true">
                <i />
                <b />
                <b />
                {selected && <Check size={18} />}
              </span>
              {theme}
            </button>
          )
        })}
      </div>
      <h3>Darstellungsdichte</h3>
      <div className="note-tools">
        {(['Kompakt', 'Standard', 'Großzügig'] as const).map((density) => (
          <button
            key={density}
            aria-pressed={(space.density ?? 'Standard') === density}
            onClick={() => update((s) => ({ ...s, density }))}
          >
            {density}
          </button>
        ))}
      </div>
      <label>
        <input
          type="checkbox"
          checked={!!space.collapsed}
          onChange={() => update((s) => ({ ...s, collapsed: !s.collapsed }))}
        />{' '}
        Desktop-Sidebar einklappen
      </label>
    </div>
  )
}
export function Setup({
  finish,
  saveHabit,
  sport,
  school,
  reading,
  categories,
  setSchool,
  setReading,
}: {
  finish: () => void
  saveHabit: (h: Habit) => void
  sport: (name: string, color: string, icon: string) => void
  school: SchoolData
  reading: ReadingData
  categories: SportCategory[]
  setSchool: React.Dispatch<React.SetStateAction<SchoolData>>
  setReading: React.Dispatch<React.SetStateAction<ReadingData>>
}) {
  const { space, update, error } = useSpace()
  const [step, go] = useState(0)
  const [form, open] = useState(false)
  const active = areaIds.filter((id) => !space.hidden.includes(id))
  function done() {
    if (update((s) => ({ ...s, onboarded: true }))) finish()
  }
  return (
    <main className="setup card">
      <p className="eyebrow">life.2027 · {step + 1} / 5</p>
      <h1>
        {
          [
            'Willkommen',
            'Deine Lebensbereiche',
            'Dein Start',
            'Dein Design',
            'Alles bereit',
          ][step]
        }
      </h1>
      {step === 0 && (
        <p>
          Plane deine Woche, halte Erinnerungen fest und verfolge deine
          Fortschritte. Du entscheidest, welche Bereiche du siehst. Deine
          Auswahl wird lokal gespeichert.
        </p>
      )}
      {step === 1 && (
        <div className="setup-grid">
          {areaIds.map((id) => {
            const { icon: Icon, label, description } = modules[id]
            return (
              <button
                key={id}
                aria-pressed={active.includes(id)}
                onClick={() =>
                  update((s) => ({ ...s, hidden: toggle(s.hidden, id) }))
                }
              >
                <Icon />
                {label}
                <small>{description}</small>
              </button>
            )
          })}
        </div>
      )}
      {step === 2 && (
        <>
          <p>Optional · Deine Auswahl wird sofort angelegt.</p>
          {active.includes('school') && (
            <details>
              <summary>Schulfächer</summary>
              <div className="note-tools">
                {subjects.map((t) => (
                  <button
                    key={t.name}
                    disabled={school.subjects.some((v) => v.name === t.name)}
                    onClick={() => {
                      const now = new Date(),
                        id = crypto.randomUUID()
                      setSchool((d) => ({
                        ...d,
                        subjects: [
                          ...d.subjects,
                          {
                            ...t,
                            id,
                            shortName: t.name.slice(0, 3),
                            gradingSystem: 'grades',
                            schoolYear: String(now.getFullYear()),
                            term: '1',
                            weightingMode: 'equal',
                            isArchived: false,
                            createdAt: now.toISOString(),
                            updatedAt: now.toISOString(),
                          },
                        ],
                      }))
                    }}
                  >
                    {t.name}
                  </button>
                ))}
              </div>
            </details>
          )}
          {active.includes('sport') && (
            <details>
              <summary>Sportarten</summary>
              <div className="note-tools">
                {sports.map((t) => (
                  <button
                    key={t.name}
                    disabled={categories.some((v) => v.name === t.name)}
                    onClick={() => sport(t.name, t.color, t.icon)}
                  >
                    {t.name}
                  </button>
                ))}
              </div>
            </details>
          )}
          {active.includes('reading') && (
            <details>
              <summary>Lieblingsgenres</summary>
              <div className="note-tools">
                {genres.map((g) => (
                  <button
                    key={g}
                    aria-pressed={
                      reading.preferences?.genres?.includes(g) ?? false
                    }
                    onClick={() =>
                      setReading((d) => ({
                        ...d,
                        preferences: {
                          ...d.preferences,
                          genres: toggle(d.preferences?.genres ?? [], g),
                        },
                      }))
                    }
                  >
                    {g}
                  </button>
                ))}
              </div>
            </details>
          )}
          {active.includes('habits') && (
            <button className="button secondary" onClick={() => open(true)}>
              Habit erstellen
            </button>
          )}
          {form && (
            <HabitForm
              onClose={() => open(false)}
              onSave={(h) => {
                saveHabit(h)
                open(false)
              }}
            />
          )}
          <Preferences compact />
        </>
      )}
      {step === 3 && <Design />}
      {step === 4 && (
        <p>
          {active.length} Bereiche · {visibleActions(space).length}{' '}
          Schnellaktionen · {space.theme ?? themes[0]} ·{' '}
          {space.mode ?? 'System'}. Du kannst alles unter Einstellungen ändern.
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="note-tools">
        {step > 0 && <button onClick={() => go(step - 1)}>Zurück</button>}
        <button
          className="button primary"
          onClick={() => (step === 4 ? done() : go(step + 1))}
        >
          {step === 4 ? 'Zum Dashboard' : 'Weiter'}
        </button>
        {step < 4 && <button onClick={done}>Überspringen</button>}
      </div>
    </main>
  )
}
