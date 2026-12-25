import { pageFromHash } from '../lib/auth/authCallback'
import { useEffect, useState, type ReactNode } from 'react'
import {
  BarChart3,
  BookOpen,
  CalendarCheck2,
  Dumbbell,
  GraduationCap,
  LayoutDashboard,
  Menu,
  Settings,
  Sparkles,
  Target,
  X,
} from 'lucide-react'
import { StorageErrorNotice } from './StorageErrorNotice'
import {
  authPages,
  type AuthPageName,
} from '../lib/auth/pages'

export type AppPage =
  | 'dashboard'
  | 'school'
  | 'sport'
  | 'habits'
  | 'goals'
  | 'reading'
  | 'tasks'
  | 'statistics'
  | 'settings'
  | AuthPageName

const navigationItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'school', label: 'Schule', icon: GraduationCap },
  { id: 'sport', label: 'Sport', icon: Dumbbell },
  { id: 'habits', label: 'Habits', icon: Sparkles },
  { id: 'goals', label: 'Persönliche Ziele', icon: Target },
  { id: 'reading', label: 'Lesen', icon: BookOpen },
  { id: 'tasks', label: 'Aufgaben', icon: CalendarCheck2 },
  { id: 'statistics', label: 'Statistiken', icon: BarChart3 },
  { id: 'settings', label: 'Einstellungen', icon: Settings },
] as const

function readPage(): AppPage {
  const hash = pageFromHash(window.location.hash)
  return navigationItems.some((item) => item.id === hash) ||
    authPages.includes(hash as AuthPageName)
    ? (hash as AppPage)
    : 'dashboard'
}

export function AppLayout({
  children,
  page,
  onNavigate,
}: {
  children: ReactNode
  page: AppPage
  onNavigate: (page: AppPage) => void
}) {
  const [moreOpen, setMoreOpen] = useState(false)

  useEffect(() => {
    const handleHash = () => onNavigate(readPage())
    window.addEventListener('hashchange', handleHash)
    return () => window.removeEventListener('hashchange', handleHash)
  }, [onNavigate])

  function navigate(nextPage: AppPage) {
    window.location.hash = `/${nextPage}`
    onNavigate(nextPage)
    setMoreOpen(false)
  }

  const mobileItems = navigationItems.filter((item) =>
    ['dashboard', 'habits', 'tasks'].includes(item.id),
  )

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <button
          type="button"
          className="brand"
          onClick={() => navigate('dashboard')}
        >
          <span>life.</span>2027
        </button>
        <nav aria-label="Hauptnavigation">
          {navigationItems.map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                type="button"
                className={page === item.id ? 'active' : ''}
                onClick={() => navigate(item.id)}
              >
                <Icon size={19} />
                {item.label}
              </button>
            )
          })}
        </nav>
        <p className="sidebar-note">Deine Daten bleiben auf diesem Gerät.</p>
      </aside>

      <main className="main-content">
        <StorageErrorNotice />
        {children}
      </main>

      <nav className="bottom-nav" aria-label="Mobile Navigation">
        {mobileItems.map((item) => {
          const Icon = item.icon
          return (
            <button
              key={item.id}
              type="button"
              className={page === item.id ? 'active' : ''}
              onClick={() => navigate(item.id)}
            >
              <Icon size={20} />
              <span>{item.label}</span>
            </button>
          )
        })}
        <button
          type="button"
          className={moreOpen ? 'active' : ''}
          onClick={() => setMoreOpen(true)}
        >
          <Menu size={20} />
          <span>Mehr</span>
        </button>
      </nav>

      {moreOpen && (
        <div className="mobile-menu-backdrop" onClick={() => setMoreOpen(false)}>
          <section
            className="mobile-menu"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-heading">
              <h2>Weitere Bereiche</h2>
              <button
                type="button"
                className="icon-button"
                onClick={() => setMoreOpen(false)}
              >
                <X size={20} />
              </button>
            </div>
            {navigationItems
              .filter((item) => !mobileItems.includes(item))
              .map((item) => {
                const Icon = item.icon
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                  >
                    <Icon size={20} />
                    {item.label}
                  </button>
                )
              })}
          </section>
        </div>
      )}
    </div>
  )
}
