import {ModalLayer} from '../components/ModalLayer'
import { pageFromHash } from '../lib/auth/authCallback'
import { useEffect, useState, type ReactNode } from 'react'
import { Menu, X } from 'lucide-react'
import { StorageErrorNotice } from './StorageErrorNotice'
import { navigation, resolvePage, type AppPage } from '../lib/modules'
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
  const { space } = useSpace()
  const navigationItems = navigation(space)
  const [moreOpen, setMoreOpen] = useState(false)

  useEffect(() => {
    const handleHash = () =>
      onNavigate(resolvePage(pageFromHash(window.location.hash), space))
    window.addEventListener('hashchange', handleHash)
    return () => window.removeEventListener('hashchange', handleHash)
  }, [onNavigate, space])

  function navigate(nextPage: AppPage) {
    window.location.hash = `/${nextPage}`
    onNavigate(nextPage)
    setMoreOpen(false)
  }

  const mobileItems = navigationItems.slice(0, 3)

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
                aria-current={page===item.id?'page':undefined} className={page === item.id ? 'active' : ''}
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
              aria-current={page===item.id?'page':undefined} className={page === item.id ? 'active' : ''}
              onClick={() => navigate(item.id)}
            >
              <Icon size={20} />
              <span>{item.label}</span>
            </button>
          )
        })}
        <button
          type="button"
          aria-expanded={moreOpen} aria-haspopup="dialog" className={moreOpen ? 'active' : ''}
          onClick={() => setMoreOpen(true)}
        >
          <Menu size={20} />
          <span>Mehr</span>
        </button>
      </nav>

      {moreOpen && (
        <ModalLayer title="Weitere Bereiche" mobile close={()=>setMoreOpen(false)}>
          <section
            className="mobile-menu"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-heading">
              <h2>Weitere Bereiche</h2>
              <button
                type="button"
                className="icon-button" aria-label="Menü schließen"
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
