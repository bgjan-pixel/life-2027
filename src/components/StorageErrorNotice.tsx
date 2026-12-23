import { useSyncExternalStore } from 'react'
import {
  getStorageIssues,
  subscribeStorageIssues,
} from '../lib/storage'

export function StorageErrorNotice() {
  const issues = useSyncExternalStore(
    subscribeStorageIssues,
    getStorageIssues,
    getStorageIssues,
  )

  if (issues.length === 0) return null

  return (
    <section className="storage-error-banner" role="alert" aria-live="assertive">
      <strong>Lokale Daten konnten nicht verarbeitet werden.</strong>
      <p>{issues[0].message}</p>
      {issues.length > 1 && (
        <p>Weitere Speicherprobleme sind aufgetreten.</p>
      )}
    </section>
  )
}
