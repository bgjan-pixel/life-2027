import { useSyncExternalStore } from 'react'
import {
  appStorage,
  getStorageStatus,
  subscribeStorageStatus,
} from '../lib/storage'

export function StorageErrorNotice() {
  const status = useSyncExternalStore(
    subscribeStorageStatus,
    getStorageStatus,
    getStorageStatus,
  )

  if (!appStorage.isBlocked() || !status.issue) return null

  return (
    <section className="storage-error-banner" role="alert" aria-live="assertive">
      <strong>Lokale Daten konnten nicht verarbeitet werden.</strong>
      <p>{status.issue.message}</p>
    </section>
  )
}
