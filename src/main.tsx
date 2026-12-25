import './lib/auth/browserCallback'
import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { AppErrorBoundary } from './components/AppErrorBoundary'

// oxlint-disable-next-line react/only-export-components
const AuthProvider = lazy(() =>
  import('./lib/auth/AuthContext').then((module) => ({
    default: module.AuthProvider,
  })),
)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppErrorBoundary>
      <Suspense fallback={<div className="app-loading">Anmeldung wird geladen...</div>}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </Suspense>
    </AppErrorBoundary>
  </StrictMode>,
)
