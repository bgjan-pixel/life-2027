import { Board } from '../components/Board'
import { PageHeader } from '../components/PageHeader'
import { AlertSettings } from '../components/Alerts'
import { Trash } from '../components/Recovery'
import { Design } from '../components/Setup'
import { Preferences } from '../components/Preferences'
import { useSpace } from '../hooks/useSpace'
import { useRef, useState, useSyncExternalStore } from 'react'
import {
  appStorage,
  getStorageStatus,
  subscribeStorageStatus,
  CURRENT_SCHEMA_VERSION,
  type BackupPreview,
  type StorageStatus,
} from '../lib/storage'
import { AccountSettings } from '../components/AccountSettings'
import type { AppPage } from '../components/AppLayout'

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function formatDate(value?: string): string {
  if (!value) return 'Noch keine Sicherung'
  return new Intl.DateTimeFormat('de-DE', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function statusLabel(status: StorageStatus): string {
  if (status.state === 'ready') return 'Bereit'
  if (status.state === 'missing') return 'Noch keine lokalen Daten'
  if (status.state === 'unknown-version') return 'Unbekannte Schema-Version'
  if (status.state === 'invalid') return 'Ungültige lokale Daten'
  if (status.state === 'blocked') return 'Speicher gesperrt'
  return 'Migration erforderlich'
}

function downloadName(): string {
  const now = new Date()
  const date = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-')
  return `life-2027-backup-${date}.json`
}

function previewRows(preview: BackupPreview): [string, number][] {
  const profiles = Object.values(preview.data.spaces ?? {})
  return [
    [
      'Wochenziele',
      profiles.reduce(
        (sum, s) =>
          sum +
          Object.values(s.weeks ?? {}).reduce(
            (n, w) => n + (w.goals?.length ?? 0),
            0,
          ),
        0,
      ),
    ],
    [
      'Erinnerungsregeln',
      profiles.reduce((sum, s) => sum + (s.rules?.length ?? 0), 0),
    ],
    [
      'Fokussitzungen',
      profiles.reduce((sum, s) => sum + (s.sessions?.length ?? 0), 0),
    ],
    [
      'Offene Timer',
      profiles.filter((s) => s.focus).length +
        Number(!!preview.data.school.timer),
    ],
    [
      'Notizen',
      Object.values(preview.data.spaces ?? {}).reduce(
        (sum, s) => sum + s.notes.filter((n) => !n.deletedAt).length,
        0,
      ),
    ],
    [
      'Kalendertermine',
      Object.values(preview.data.spaces ?? {}).reduce(
        (sum, s) => sum + (s.events ?? []).filter((n) => !n.deletedAt).length,
        0,
      ),
    ],
    [
      'Papierkorb',
      Object.values(preview.data.spaces ?? {}).reduce(
        (sum, s) =>
          sum +
          (s.removed?.length ?? 0) +
          s.notes.filter((n) => n.deletedAt).length +
          (s.events ?? []).filter((n) => n.deletedAt).length,
        0,
      ),
    ],
    ['Habits', preview.counts.habits],
    ['Aufgaben', preview.counts.tasks],
    ['Aufgabenkategorien', preview.counts.taskCategories],
    ['Sportarten', preview.counts.sportCategories],
    ['Sporteinheiten', preview.counts.sportActivities],
    ['Schulfächer', preview.counts.schoolSubjects],
    ['Schulnoten', preview.counts.schoolGrades],
    ['Prüfungen', preview.counts.schoolExams],
    ['Lernzeiten', preview.counts.learningSessions],
    ['Stundenplan-Einträge', preview.counts.timetableEntries],
    ['Ferien', preview.counts.holidays],
    ['Bücher', preview.counts.books],
    ['Leseziele', preview.counts.readingGoals],
  ]
}

export function SettingsPage({
  onNavigate,
}: {
  onNavigate: (page: AppPage) => void
}) {
  const { owner, space, update } = useSpace()
  const status = useSyncExternalStore(
    subscribeStorageStatus,
    getStorageStatus,
    getStorageStatus,
  )
  const [preview, setPreview] = useState<BackupPreview>()
  const [importText, setImportText] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)

  function exportData(savedOnly = false) {
    setError('')
    setSuccess('')
    try {
      const text = savedOnly
        ? appStorage.exportSavedCopy(owner)
        : appStorage.exportData(owner)
      const blob = new Blob([text], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = downloadName()
      link.click()
      URL.revokeObjectURL(url)
      setSuccess(
        savedOnly
          ? 'Datei aus dem letzten Speicherstand erstellt. Ungespeicherte Eingaben sind nicht enthalten.'
          : 'Der Datenexport wurde erstellt.',
      )
    } catch (exportError) {
      if (savedOnly) {
        setError(
          'Kein gültiger Speicherstand für den Download verfügbar. Die lokalen Daten bleiben unverändert.',
        )
        return
      }
      setError(
        exportError instanceof Error
          ? exportError.message
          : 'Der Datenexport ist fehlgeschlagen.',
      )
    }
  }

  async function selectImportFile(file?: File) {
    if (!file) return
    setError('')
    setSuccess('')
    setPreview(undefined)
    setImportText('')

    try {
      const text = await file.text()
      const nextPreview = appStorage.previewImport(text, owner)
      setImportText(text)
      setPreview(nextPreview)
    } catch (importError) {
      setError(
        importError instanceof Error
          ? importError.message
          : 'Die Backup-Datei konnte nicht gelesen werden.',
      )
    }
  }

  function importData() {
    if (!preview || !importText) return
    setError('')
    setSuccess('')

    if (
      !window.confirm(
        'Bestehende lokale Daten werden durch diese Backup-Datei ersetzt. Möchtest du fortfahren?',
      )
    ) {
      return
    }

    try {
      appStorage.importData(importText, owner)
      setSuccess('Der Import war erfolgreich. Die App wird neu geladen.')
      window.location.reload()
    } catch (importError) {
      setError(
        importError instanceof Error
          ? importError.message
          : 'Der Import ist fehlgeschlagen.',
      )
    }
  }

  function resetData() {
    setError('')
    setSuccess('')

    if (
      !window.confirm(
        'Gemeinsame lokale Tracker und die Notizen und Einstellungen dieses Profils werden zurückgesetzt. Hast du vorher einen Datenexport erstellt?',
      )
    ) {
      return
    }

    if (
      !window.confirm(
        'Gemeinsame Tracker und aktuelles Profil wirklich lokal zurücksetzen?',
      )
    ) {
      return
    }

    try {
      appStorage.resetData(owner)
      setSuccess('Die lokalen Daten wurden zurückgesetzt.')
      window.location.reload()
    } catch (resetError) {
      setError(
        resetError instanceof Error
          ? resetError.message
          : 'Das Zurücksetzen ist fehlgeschlagen.',
      )
    }
  }

  return (
    <div className="page settings-page">
      <PageHeader>
        <div>
          <h1>Einstellungen</h1>
          <p className="page-subtitle">
            Gestalte deinen Alltag und verwalte deine Daten.
          </p>
        </div>
      </PageHeader>
      <div className="settings-layout">
        <nav aria-label="Einstellungsbereiche">
          {[
            'Allgemein',
            'Meine Lebensbereiche',
            'Schnellaktionen',
            'Erscheinungsbild',
            'Dashboard',
            'Benachrichtigungen',
            'Mein Konto',
            'Daten und Speicher',
            'Papierkorb',
          ].map((name, i) => (
            <button
              key={name}
              aria-label={'Einstellungsbereich ' + name}
              onClick={(e) => {
                const panel = e.currentTarget
                  .closest('.settings-layout')!
                  .querySelectorAll<HTMLDetailsElement>(
                    'details[name=settings]',
                  )[i]
                panel.open = true
                panel.querySelector('summary')?.focus()
                panel.scrollIntoView({ block: 'start' })
              }}
            >
              {name}
            </button>
          ))}
        </nav>
        <div className="settings-sections">
          <button
            className="settings-back button secondary"
            onClick={(e) => {
              const active =
                e.currentTarget.parentElement?.querySelector<HTMLDetailsElement>(
                  'details[name=settings][open]',
                )
              if (active) {
                active.open = false
                active.querySelector('summary')?.focus()
              }
            }}
          >
            Zurück zur Übersicht
          </button>
          <details name="settings" className="card studio">
            <summary>Allgemein</summary>
            <p>Die Tracker sind lokal in diesem Browser gespeichert.</p>
            {!space.hidden.includes('calendar') && (
              <label>
                Startansicht im Kalender
                <select
                  value={space.calendarView ?? ''}
                  onChange={(e) => {
                    const calendarView = (e.target.value ||
                      undefined) as typeof space.calendarView
                    update((s) => ({ ...s, calendarView }))
                  }}
                >
                  <option value="">Automatisch nach Bildschirmbreite</option>
                  {['Monat', 'Woche', 'Tag', 'Agenda'].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
            )}
            <button onClick={() => onNavigate('dashboard')}>
              Zur Startseite
            </button>
          </details>
          <Preferences>
            <details name="settings">
              <summary>
                Erscheinungsbild · <span>Design</span>
              </summary>
              <Design />
            </details>
            <details name="settings">
              <summary>Dashboard</summary>
              <Board />
              <button onClick={() => onNavigate('dashboard')}>
                Zum Dashboard
              </button>
            </details>
          </Preferences>
          <AlertSettings />
          <details className="card studio" name="settings">
            <summary>Mein Konto</summary>
            <AccountSettings onNavigate={onNavigate} />
          </details>
          <details className="card studio" name="settings">
            <summary>Daten und Speicher</summary>
            <p className="page-subtitle">
              Sicherungen enthalten die gemeinsamen lokalen Tracker sowie
              Notizen, Kalender, Wochenplanung, Erinnerungen, Fokuszeiten,
              Papierkorb und Einstellungen des aktuellen Profils. Andere Profile
              behalten ihre Notizen und Einstellungen.
            </p>
            <section className="card settings-card">
              <div className="card-heading">
                <div>
                  <p className="eyebrow">Speicherstatus</p>
                  <h2>Aktuelle lokale Daten</h2>
                </div>
              </div>
              <div className="settings-status-grid">
                <div>
                  <span>Schema-Version</span>
                  <strong>{CURRENT_SCHEMA_VERSION}</strong>
                </div>
                <div>
                  <span>Status</span>
                  <strong>{statusLabel(status)}</strong>
                </div>
                <div>
                  <span>Geschätzter Verbrauch</span>
                  <strong>{formatBytes(status.estimatedBytes)}</strong>
                </div>
                <div>
                  <span>Letzte erfolgreiche Sicherung</span>
                  <strong>{formatDate(status.lastBackupAt)}</strong>
                </div>
              </div>
              <p>
                Der Speicherplatz hängt vom Browser ab. Lokale Sicherungen
                brauchen ebenfalls Platz. Exportiere regelmäßig eine Datei,
                besonders vor einem Gerätewechsel oder dem Löschen von
                Browserdaten.
              </p>
              {status.issue && (
                <p className="settings-error" role="alert">
                  {status.issue.message}
                </p>
              )}
            </section>

            <section className="card settings-card">
              <div>
                <p className="eyebrow">Sicherung</p>
                <h2>Daten exportieren</h2>
                <p>
                  Erstellt eine vollständige JSON-Datei aller lokalen
                  Anwendungsdaten inklusive Schema-Version und Exportzeitpunkt.
                </p>
              </div>
              <button
                type="button"
                className="button primary"
                onClick={() => exportData()}
              >
                Daten exportieren
              </button>
              {status.state === 'blocked' && (
                <div>
                  <p>
                    Bei vollem Speicher kannst du den zuletzt gespeicherten
                    Stand als Datei sichern. Offene Eingaben fehlen darin. Diese
                    Aktion legt keine weitere Kopie im Browser an.
                  </p>
                  <button
                    type="button"
                    className="button secondary"
                    onClick={() => exportData(true)}
                  >
                    Letzten Speicherstand herunterladen
                  </button>
                </div>
              )}
            </section>

            <section className="card settings-card">
              <div>
                <p className="eyebrow">Wiederherstellung</p>
                <h2>Daten importieren</h2>
                <p>
                  Eine zuvor exportierte JSON-Datei wird vollständig geprüft.
                  Bestehende Daten werden erst nach deiner Bestätigung ersetzt.
                </p>
              </div>
              <input
                ref={fileInput}
                type="file"
                accept=".json,application/json"
                hidden
                onChange={(event) =>
                  void selectImportFile(event.target.files?.[0])
                }
              />
              <button
                type="button"
                className="button secondary"
                onClick={() => fileInput.current?.click()}
              >
                Backup-Datei auswählen
              </button>

              {preview && (
                <div className="settings-import-preview">
                  <div>
                    <strong>Vorschau</strong>
                    <span>
                      Schema-Version {preview.schemaVersion}
                      {preview.exportedAt
                        ? ` · Export ${formatDate(preview.exportedAt)}`
                        : ''}
                    </span>
                  </div>
                  <div className="settings-preview-grid">
                    {previewRows(preview).map(([label, count]) => (
                      <span key={label}>
                        {label}: <strong>{count}</strong>
                      </span>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="button primary"
                    onClick={importData}
                  >
                    Import bestätigen
                  </button>
                </div>
              )}
            </section>

            <section className="card settings-card settings-danger-card">
              <div>
                <p className="eyebrow">Zurücksetzen</p>
                <h2>Lokale Daten zurücksetzen</h2>
                <p>
                  Exportiere zuerst deine Daten. Das Zurücksetzen verlangt zwei
                  ausdrückliche Bestätigungen und erstellt vorher eine lokale
                  Sicherung.
                </p>
              </div>
              <div className="settings-actions">
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => exportData()}
                >
                  Zuerst Daten exportieren
                </button>
                <button
                  type="button"
                  className="button danger"
                  onClick={resetData}
                >
                  Tracker und dieses Profil zurücksetzen
                </button>
              </div>
            </section>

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
          </details>
          <Trash />
        </div>
      </div>
    </div>
  )
}
