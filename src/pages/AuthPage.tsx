import { useState, type FormEvent } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../lib/auth/useAuth'
import {
  validateEmail,
  validateLogin,
  validatePassword,
  validateRegistration,
} from '../lib/auth/authValidation'
import type { AppPage } from '../components/AppLayout'

export type AuthPageMode =
  | 'login'
  | 'register'
  | 'confirm'
  | 'forgot'
  | 'reset'

interface AuthPageProps {
  mode: AuthPageMode
  onNavigate: (page: AppPage) => void
}

function PasswordInput({
  value,
  onChange,
  label,
}: {
  value: string
  onChange: (value: string) => void
  label: string
}) {
  const [visible, setVisible] = useState(false)
  return (
    <label>
      {label}
      <span className="password-input">
        <input
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete={
            label === 'Passwort'
              ? 'current-password'
              : 'new-password'
          }
          required
        />
        <button
          type="button"
          aria-label={visible ? 'Passwort verbergen' : 'Passwort anzeigen'}
          onClick={() => setVisible((current) => !current)}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </span>
    </label>
  )
}

export function AuthPage({ mode, onNavigate }: AuthPageProps) {
  const auth = useAuth()
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (mode === 'login') {
      const validation = validateLogin(email, password)
      if (!validation.valid) {
        setError(validation.message ?? 'Ungültige Eingabe.')
        return
      }
      setBusy(true)
      const result = await auth.signIn(email.trim(), password)
      setBusy(false)
      if (result.error) setError(result.error)
      else onNavigate('settings')
      return
    }

    if (mode === 'register') {
      const validation = validateRegistration(
        displayName,
        email,
        password,
        confirmPassword,
      )
      if (!validation.valid) {
        setError(validation.message ?? 'Ungültige Eingabe.')
        return
      }
      setBusy(true)
      const result = await auth.signUp(
        displayName.trim(),
        email.trim(),
        password,
      )
      setBusy(false)
      if (result.error) setError(result.error)
      else {
        setSuccess('Bitte bestätige deine E-Mail-Adresse.')
        onNavigate('auth-confirm')
      }
      return
    }

    if (mode === 'forgot') {
      const validation = validateEmail(email)
      if (!validation.valid) {
        setError(validation.message ?? 'Ungültige E-Mail-Adresse.')
        return
      }
      setBusy(true)
      const result = await auth.resetPassword(email.trim())
      setBusy(false)
      if (result.error) setError(result.error)
      else {
        setSuccess(
          'Wenn ein Konto existiert, wurde eine E-Mail zum Zurücksetzen gesendet.',
        )
      }
      return
    }

    if (mode === 'reset' && auth.callbackMode === 'reset' && !auth.callbackError) {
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
        auth.clearCallback()
        setPassword('')
        setConfirmPassword('')
        setSuccess('Dein Passwort wurde erfolgreich geändert.')
      }
    }
  }

  async function resendConfirmation() {
    setError('')
    setSuccess('')
    const validation = validateEmail(email)
    if (!validation.valid) {
      setError(validation.message ?? 'Ungültige E-Mail-Adresse.')
      return
    }
    setBusy(true)
    const result = await auth.resendConfirmation(email.trim())
    setBusy(false)
    if (result.error) setError(result.error)
    else {
      auth.clearCallback()
      setSuccess('Die Bestätigungs-Mail wurde erneut gesendet.')
    }
  }

  const title =
    mode === 'login'
      ? 'Anmelden'
      : mode === 'register'
        ? 'Konto erstellen'
        : mode === 'forgot'
          ? 'Passwort vergessen'
          : mode === 'reset'
            ? 'Neues Passwort festlegen'
            : 'E-Mail-Bestätigung'

  return (
    <div className="page auth-page">
      <section className="card auth-card">
        <p className="eyebrow">Mein Konto</p>
        <h1>{title}</h1>

        {auth.callbackPending ? (
          <p role="status">Link wird geprüft …</p>
        ) : mode === 'reset' && (auth.callbackMode !== 'reset' || auth.callbackError) ? (
          success ? <p className="settings-success" role="status">{success}</p> : (
            <>
              <p className="settings-error" role="alert">
                {auth.callbackError ?? 'Zum Zurücksetzen benötigst du einen gültigen Link.'}
              </p>
              <button type="button" className="button secondary" onClick={() => onNavigate('auth-forgot')}>
                Neuen Link anfordern
              </button>
            </>
          )
        ) : mode === 'confirm' ? (
          <div className="auth-confirm">
            {auth.callbackError ? (
              <p className="settings-error" role="alert">
                {auth.callbackError}
              </p>
            ) : auth.callbackMode === 'confirm' ? (
              <p className="settings-success" role="status">
                Deine E-Mail-Adresse wurde bestätigt.
              </p>
            ) : (
              <p>
                Bitte bestätige deine E-Mail-Adresse über den Link in der
                Bestätigungs-Mail.
              </p>
            )}
            <label>
              E-Mail-Adresse
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
              />
            </label>
            <button
              type="button"
              className="button secondary"
              disabled={busy}
              onClick={() => void resendConfirmation()}
            >
              Bestätigungsmail erneut senden
            </button>
            {error && <p className="settings-error" role="alert">{error}</p>}
            {success && <p className="settings-success" role="status">{success}</p>}
            <button type="button" className="auth-text-button" onClick={() => onNavigate('auth-login')}>
              Zur Anmeldung
            </button>
          </div>
        ) : (
          <form onSubmit={submit}>
            {auth.callbackError && (
              <p className="settings-error" role="alert">
                {auth.callbackError}
              </p>
            )}
            {mode === 'register' && (
              <label>
                Anzeigename
                <input
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  autoComplete="name"
                  required
                />
              </label>
            )}

            {(mode === 'login' ||
              mode === 'register' ||
              mode === 'forgot') && (
              <label>
                E-Mail-Adresse
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  required
                />
              </label>
            )}

            {(mode === 'login' || mode === 'register') && (
              <PasswordInput
                value={password}
                onChange={setPassword}
                label="Passwort"
              />
            )}

            {(mode === 'register' || mode === 'reset') && (
              <PasswordInput
                value={confirmPassword}
                onChange={setConfirmPassword}
                label="Passwort bestätigen"
              />
            )}

            {mode === 'reset' && (
              <PasswordInput
                value={password}
                onChange={setPassword}
                label="Neues Passwort"
              />
            )}

            {mode === 'register' && (
              <p className="auth-help">
                Mindestens 8 Zeichen mit Großbuchstaben, Kleinbuchstaben und
                einer Zahl.
              </p>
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

            <button
              type="submit"
              className="button primary"
              disabled={busy}
            >
              {mode === 'login'
                ? 'Anmelden'
                : mode === 'register'
                  ? 'Konto erstellen'
                  : mode === 'forgot'
                    ? 'E-Mail senden'
                    : 'Passwort ändern'}
            </button>
          </form>
        )}

        {mode === 'login' && (
          <div className="auth-links">
            <button
              type="button"
              onClick={() => onNavigate('auth-forgot')}
            >
              Passwort vergessen?
            </button>
            <button
              type="button"
              onClick={() => onNavigate('auth-register')}
            >
              Noch kein Konto? Registrieren
            </button>
          </div>
        )}
        {mode === 'register' && (
          <button
            type="button"
            className="auth-text-button"
            onClick={() => onNavigate('auth-login')}
          >
            Bereits ein Konto? Anmelden
          </button>
        )}
        {mode === 'forgot' && (
          <button
            type="button"
            className="auth-text-button"
            onClick={() => onNavigate('auth-login')}
          >
            Zur Anmeldung
          </button>
        )}
      </section>
    </div>
  )
}
