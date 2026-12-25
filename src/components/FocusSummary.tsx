import { useMemo } from 'react'
import { Timer } from 'lucide-react'
import { useSpace } from '../hooks/useSpace'
import { duration, focusTotals } from '../lib/focusTimer'
import type { DateRange } from '../lib/statistics'

export function FocusSummary({ range }: { range?: DateRange }) {
  const { space } = useSpace()
  const totals = useMemo(
    () => focusTotals(space.sessions, range),
    [space.sessions, range],
  )
  const content = (
    <section className="focus-summary" aria-label="Fokusstatistik">
      {totals.count ? (
        <dl>
          {[
            ['Fokuszeit', duration(totals.seconds)],
            ['Sitzungen', totals.count],
            ['Ø Fokuszeit', duration(totals.average)],
            ['Automatische Pausen', duration(totals.rest)],
            ['Mit Aufgabe', duration(totals.linked)],
            ['Aktive Tage', totals.days],
          ].map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p>Keine gespeicherten Sitzungen im Zeitraum.</p>
      )}
      <small>
        Gezählt wird die bestätigte Zeit am lokalen Abschlusstag. Manuelle
        Unterbrechungen bleiben unberücksichtigt.
      </small>
    </section>
  )
  return range ? (
    <details className="insight card">
      <summary>
        <Timer size={20} /> Fokuszeit<span>{duration(totals.seconds)}</span>
      </summary>
      {content}
    </details>
  ) : (
    content
  )
}
