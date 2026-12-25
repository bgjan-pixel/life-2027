import {
  createContext,
  useContext,
  useRef,
  useState,
  type SetStateAction,
} from 'react'
import { defaults, type Space } from '../lib/personal'
import { appStorage } from '../lib/storage'
import { emptyAppData } from '../lib/storage/persistence'
import { capture, changes, recover, type State } from '../lib/recovery'
import type { Source } from '../lib/planner'
type Toast = ReturnType<typeof changes>[number] & { id: number }
export function usePersonalSpace(owner: string) {
  const [state, set] = useState<State>(() => {
    const { spaces, ...data } = appStorage.loadData(owner) ?? emptyAppData()
    return { data, space: spaces?.[owner] ?? defaults() }
  })
  const current = useRef(state)
  const [error, warn] = useState('')
  const [history, show] = useState<Toast[]>([])
  const counter = useRef(0)
  function dismiss(id: number) {
    show((list) => list.filter((t) => t.id !== id))
  }
  function commit(change: (s: State) => State, log = true) {
    const before = current.current
    try {
      const result = change(before)
      const next = {
        data: result.data,
        space: { ...result.space, revision: before.space.revision + 1 },
      }
      const actions = log ? changes(before, next) : []
      appStorage.commitProfile(owner, {
        ...next.data,
        spaces: { [owner]: next.space },
      })
      current.current = next
      set(next)
      warn('')
      for (const action of actions) {
        const id = ++counter.current
        show((list) => [{ ...action, id }, ...list].slice(0, 8))
        window.setTimeout(() => dismiss(id), 15000)
      }
      return true
    } catch (e) {
      const message = e instanceof Error ? e.message : ''
      warn(
        ['ID bereits', 'Neuerer Stand', 'Diese ID', 'Eintrag wurde'].some(
          (prefix) => message.startsWith(prefix),
        )
          ? message
          : 'Speichern fehlgeschlagen. Text vor dem Neuladen sichern und andere Tabs prüfen.',
      )
      return false
    }
  }
  function update(change: (s: Space) => Space) {
    return commit((s) => ({ ...s, space: change(s.space) }))
  }
  function field<K extends keyof Source>(key: K) {
    function write(action: SetStateAction<Source[K]>) {
      commit((s) => {
        const value =
          typeof action === 'function'
            ? (action as (v: Source[K]) => Source[K])(s.data[key])
            : action
        const data = { ...s.data, [key]: value }
        return {
          data,
          space: capture(s.data, data, s.space, new Date().toISOString()),
        }
      })
    }
    return [state.data[key], write] as const
  }
  function manage(keys: string[], purge = false) {
    const ok = commit(
      (s) => recover(s, keys, purge, new Date().toISOString()),
      false,
    )
    if (ok) show((list) => list.filter((v) => !keys.includes(v.key)))
    return ok
  }
  function undo(item: Toast) {
    if (commit(item.apply, false)) dismiss(item.id)
  }
  return {
    ...state,
    update,
    field,
    owner,
    error,
    history,
    undo,
    dismiss,
    manage,
  }
}
export const PersonalContext = createContext<ReturnType<
  typeof usePersonalSpace
> | null>(null)
export function useSpace() {
  const context = useContext(PersonalContext)
  if (!context) throw Error('Profil fehlt')
  return context
}
