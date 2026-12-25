import { createContext, useContext, useRef, useState } from 'react'
import { defaults, type Space } from '../lib/personal'
import { appStorage } from '../lib/storage'
export function usePersonalSpace(owner: string) {
  const [space, set] = useState(
    () => appStorage.loadData(owner)?.spaces?.[owner] ?? defaults(),
  )
  const current = useRef(space)
  const [error, warn] = useState('')
  function update(change: (s: Space) => Space) {
    const next = {
      ...change(current.current),
      revision: current.current.revision + 1,
    }
    try {
      appStorage.saveSpace(owner, next)
      current.current = next
      set(next)
      warn('')
      return true
    } catch {
      warn(
        'Speichern fehlgeschlagen. Text vor dem Neuladen sichern und andere Tabs prüfen.',
      )
      return false
    }
  }
  return { space, update, owner, error }
}
export const PersonalContext = createContext<ReturnType<
  typeof usePersonalSpace
> | null>(null)
export function useSpace() {
  const context = useContext(PersonalContext)
  if (!context) throw Error('Profil fehlt')
  return context
}
