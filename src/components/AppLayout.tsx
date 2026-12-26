import { ModalLayer } from '../components/ModalLayer'

import { Fragment, useState, type ReactNode } from 'react'
import { Menu, X, PanelLeft } from 'lucide-react'
import { StorageErrorNotice } from './StorageErrorNotice'
import { navigation, type AppPage } from '../lib/modules'
import { useSpace } from '../hooks/useSpace'
export type { AppPage }
export function AppLayout({
  children,
  page,
  onNavigate,
}: {
  children: ReactNode
  page: AppPage
  onNavigate: (page: AppPage) => void
}) {
  const { space, update } = useSpace()
  const navigationItems = navigation(space)
  const [moreOpen, setMoreOpen] = useState(false)

  function navigate(nextPage: AppPage) {
    onNavigate(nextPage)
    setMoreOpen(false)
  }

  function group(id?: string) {
    if (space.favorites.some((f) => f === id)) return 'Favoriten'
    if (['tasks', 'calendar', 'notes'].includes(id ?? '')) return 'Organisation'
    if (['habits', 'school', 'sport', 'reading','tracker'].includes(id ?? ''))
      return 'Mein Leben'
    return id === 'statistics' ? 'Analyse' : ''
  }
  const mobileItems = navigationItems.slice(0, 3)

  return (
    <div className="app-shell" data-compact={!!space.collapsed}>
      <aside className="sidebar">
        <button
          type="button"
          className="brand"
          onClick={() => navigate('dashboard')}
        >
          <span>life.</span>
          {!space.collapsed && 2027}
        </button>
        <button
          className="rail-toggle"
          aria-label={
            space.collapsed ? 'Sidebar ausklappen' : 'Sidebar einklappen'
          }
          aria-expanded={!space.collapsed}
          onClick={() => update((s) => ({ ...s, collapsed: !s.collapsed }))}
        >
          <PanelLeft size={18} />
        </button>
        <nav aria-label="Hauptnavigation">
          {navigationItems.map((item, i) => {
            const heading = group(item.id)
            const Icon = item.icon
            return (
              <Fragment key={item.id}>
                {!space.collapsed &&
                  heading &&
                  heading !== group(navigationItems[i - 1]?.id) && (
                    <span className="rail-group">{heading}</span>
                  )}
                <button
                  title={item.label}
                  aria-label={item.label}
                  type="button"
                  aria-current={page === item.id ? 'page' : undefined}
                  className={page === item.id ? 'active' : ''}
                  onClick={() => navigate(item.id)}
                >
                  <Icon size={19} />
                  {item.label}
                </button>
              </Fragment>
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
              aria-current={page === item.id ? 'page' : undefined}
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
          aria-expanded={moreOpen}
          aria-haspopup="dialog"
          className={moreOpen ? 'active' : ''}
          onClick={() => setMoreOpen(true)}
        >
          <Menu size={20} />
          <span>Mehr</span>
        </button>
      </nav>

      {moreOpen && (
        <ModalLayer
          title="Weitere Bereiche"
          mobile
          close={() => setMoreOpen(false)}
        >
          <section
            className="mobile-menu"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-heading">
              <h2>Weitere Bereiche</h2>
              <button
                type="button"
                className="icon-button"
                aria-label="Menü schließen"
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
        </ModalLayer>
      )}
    </div>
  )
}
