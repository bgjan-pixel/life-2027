import { PageHeader } from '../components/PageHeader'
import type { AppPage } from '../components/AppLayout'

const pageContent: Record<
  Exclude<
    AppPage|'goals',
    | 'calendar' | 'notes' | 'tracker'
    | 'dashboard'
    | 'habits'
    | 'tasks'
    | 'sport'
    | 'reading'
    | 'settings'
    | 'auth-login'
    | 'auth-register'
    | 'auth-confirm'
    | 'auth-forgot'
    | 'auth-reset'
  >,
  { title: string; description: string; features: string[] }
> = {
  school: {
    title: 'Schule',
    description: 'Fächer, Noten, Prüfungen und Lernzeiten.',
    features: ['Schulfächer', 'Gewichtete Noten', 'Prüfungen', 'Hausaufgaben'],
  },
  goals: {
    title: 'Persönliche Ziele',
    description: 'Jahres-, Monats- und individuelle Ziele.',
    features: ['Teilziele', 'Meilensteine', 'Fortschrittsbalken', 'Zieldatum'],
  },
  statistics: {
    title: 'Statistiken',
    description: 'Ein späterer zentraler Überblick über alle Bereiche.',
    features: ['Jahresansicht', 'Trends', 'Vergleiche', 'Export'],
  },
}

export function PlaceholderPage({ page }: { page: AppPage }) {
  if (
    page==='tracker'||page === 'calendar'||page === 'notes'||page === 'dashboard' ||
    page === 'habits' ||
    page === 'tasks' ||
    page === 'sport'
    || page === 'reading'
    || page === 'settings'
    || page === 'auth-login'
    || page === 'auth-register'
    || page === 'auth-confirm'
    || page === 'auth-forgot'
    || page === 'auth-reset'
  )
    return null
  const content = pageContent[page]

  return (
    <div className="page">
      <PageHeader>
        <div>
          <p className="eyebrow">Phase 1 · Platzhalter</p>
          <h1>{content.title}</h1>
          <p className="page-subtitle">{content.description}</p>
        </div>
      </PageHeader>
      <section className="card placeholder-card">
        <span className="example-badge">Noch nicht implementiert</span>
        <h2>Diese Funktion entsteht in einer späteren Phase.</h2>
        <p>
          Die Navigation ist bereits vorbereitet. Deine Daten bleiben weiterhin
          lokal gespeichert.
        </p>
        <div className="feature-pills">
          {content.features.map((feature) => (
            <span key={feature}>{feature}</span>
          ))}
        </div>
      </section>
    </div>
  )
}
