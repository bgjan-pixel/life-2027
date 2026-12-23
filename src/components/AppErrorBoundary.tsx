import { Component, type ErrorInfo, type ReactNode } from 'react'

interface AppErrorBoundaryProps {
  children: ReactNode
}

interface AppErrorBoundaryState {
  hasError: boolean
}

export class AppErrorBoundary extends Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  state: AppErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('Die Anwendung ist unerwartet beendet worden.', error, errorInfo)
  }

  render() {
    if (!this.state.hasError) return this.props.children

    return (
      <main className="app-error">
        <section className="card app-error-card" role="alert">
          <p className="eyebrow">Unerwarteter Fehler</p>
          <h1>Die App konnte nicht geladen werden.</h1>
          <p>
            Deine vorhandenen lokalen Daten wurden nicht absichtlich verändert.
            Bitte lade die Anwendung erneut.
          </p>
          <button
            type="button"
            className="button primary"
            onClick={() => window.location.reload()}
          >
            App erneut laden
          </button>
        </section>
      </main>
    )
  }
}
