import { useState, type FormEvent } from 'react'
import { useAuth } from '../lib/auth/useAuth'
import { validatePassword } from '../lib/auth/authValidation'
import type { AppPage } from './AppLayout'

interface AccountSettingsProps {
  onNavigate: (page: AppPage) => void
}

function connectionLabel(
  status:
    | 'configuration-error'
    | 'configured'
    | 'checking'
    | 'connected'
    | 'offline',
): string {
  if (status === 'connected') return 'Verbindung geprüft'
  if (status === 'checking') return 'Verbindung wird geprüft'
  if (status === 'offline') return 'Nicht erreichbar'
  if (status === 'configuration-error') return 'Konfiguration fehlt'
  return 'Konfiguriert'
}

export function AccountSettings({
  onNavigate,
}: AccountSettingsProps) {
  const auth = useAuth()
  return <AccountForm key={auth.user?.id ?? 'guest'} onNavigate={onNavigate} />
}

function AccountForm({ onNavigate }: AccountSettingsProps) {
  const auth = useAuth()
  const [displayNameDraft, setDisplayNameDraft] = useState<
    string | null
  >(null)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [busy, setBusy] = useState(false)

  const displayName =
    displayNameDraft ??
    auth.profile?.display_name ??
    ''

  async function saveDisplayName(event: FormEvent) {
    event.preventDefault()
    setError('')
    setSuccess('')
    if (displayName.trim().length < 2) {
      setError('Der Anzeigename muss mindestens 2 Zeichen lang sein.')
      return
    }
    setBusy(true)
    const result = await auth.updateDisplayName(displayName.trim())
    setBusy(false)
    setDisplayNameDraft(null)
    if (result.error) setError(result.error)
    else {
      setSuccess('Der Anzeigename wurde aktualisiert.')
    }
  }

  async function savePassword(event: FormEvent) {
    event.preventDefault()
    setError('')
    setSuccess('')
    const validation = validatePassword(password)
    if (!validation.valid) {
      setError(validation.message ?? 'Ungültiges Passwort.')
      return
    }
    if (password !== confirmPassword) {
      setError('Die beiden Passwortfelder stimmen nicht überein.')
      return
    }
    setBusy(true)
    const result = await auth.updatePassword(password)
    setBusy(false)
    if (result.error) setError(result.error)
    else {
      setPassword('')
      setConfirmPassword('')
      setSuccess('Dein Passwort wurde geändert.')
    }
  }

  async function signOut() {
    setError('')
    setSuccess('')
    setBusy(true)
    const result = await auth.signOut()
    setBusy(false)
    if (result.error) setError(result.error)
    else setSuccess('Du wurdest abgemeldet.')
  }

  if (auth.status === 'loading') {
    return (
      <section className="card settings-card">
        <p>Benutzerstatus wird geladen...</p>
      </section>
    )
  }

  return (
    <section className="card settings-card account-settings">
      <div>
        <p className="eyebrow">Mein Konto</p>
        <h2>Supabase-Anmeldung</h2>
      </div>

      {auth.configurationError && (
        <p className="settings-error" role="alert">
          {auth.configurationError}
        </p>
      )}

      <div className="settings-status-grid account-status-grid">
        <div>
          <span>Anmeldestatus</span>
          <strong>
            {auth.status === 'signed-in'
              ? auth.connectionStatus === 'offline' ? 'Lokale Sitzung vorhanden' : 'Angemeldet'
              : auth.status === 'error' ? 'Sitzung nicht bestätigt' : 'Nicht angemeldet'}
          </strong>
        </div>
        <div>
          <span>Supabase-Verbindung</span>
          <strong>{connectionLabel(auth.connectionStatus)}</strong>
        </div>
        <div>
          <span>Cloud-Synchronisierung</span>
          <strong>Noch nicht aktiviert</strong>
        </div>
      </div>

      {auth.profileError && <p className="settings-error" role="alert">{auth.profileError}</p>}
      {!auth.configurationError && (
        <button type="button" className="button secondary"
          disabled={busy || auth.connectionStatus === 'checking'}
          onClick={() => {
            setDisplayNameDraft(null)
            setError('')
            setSuccess('')
            void auth.refreshConnection()
          }}>
          Verbindung und Profil erneut prüfen
        </button>
      )}

      {auth.status === 'signed-in' && auth.user ? (
        <>
          <div className="account-details">
            <div>
              <span>E-Mail-Adresse</span>
              <strong>{auth.user.email ?? 'Nicht verfügbar'}</strong>
            </div>
            <div>
              <span>E-Mail-Verifizierung</span>
              <strong>
                {auth.user.email_confirmed_at
                  ? 'Bestätigt'
                  : 'Noch nicht bestätigt'}
              </strong>
            </div>
          </div>

          <form onSubmit={saveDisplayName}>
            <label>
              Anzeigename
              <input
                disabled={busy || !auth.profile || auth.connectionStatus !== 'connected'}
                value={displayName}
                onChange={(event) =>
                  setDisplayNameDraft(event.target.value)
                }
                autoComplete="name"
                required
              />
            </label>
            <button
              type="submit"
              className="button secondary"
              disabled={busy || !auth.profile || auth.connectionStatus !== 'connected'}
            >
              Anzeigename speichern
            </button>
          </form>

          <form onSubmit={savePassword}>
            <label>
              Neues Passwort
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="new-password"
                required
              />
            </label>
            <label>
              Passwort bestätigen
              <input
                type="password"
                value={confirmPassword}
                onChange={(event) =>
                  setConfirmPassword(event.target.value)
                }
                autoComplete="new-password"
                required
              />
            </label>
            <p className="auth-help">
              Mindestens 8 Zeichen mit Großbuchstaben, Kleinbuchstaben und
              einer Zahl.
            </p>
            <button
              type="submit"
              className="button secondary"
              disabled={busy}
            >
              Passwort ändern
            </button>
          </form>

          <button
            type="button"
            className="button danger"
            disabled={busy}
            onClick={() => void signOut()}
          >
            Abmelden
          </button>
        </>
      ) : (
        <div className="settings-actions">
          <button
            type="button"
            className="button primary"
            onClick={() => onNavigate('auth-login')}
          >
            Anmelden
          </button>
          <button
            type="button"
            className="button secondary"
            onClick={() => onNavigate('auth-register')}
          >
            Konto erstellen
          </button>
        </div>
      )}

      {error && (
        <p className="settings-error" role="alert">
          {error}
        </p>
      )}
      {success && (
        <p className="settings-success" role="status">
          {success}
        </p>
      )}
    </section>
  )
}
