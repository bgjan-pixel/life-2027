import {
  useCallback,
  createContext,
  useContext,
  useRef,
  useEffect,
  useState,
  type SetStateAction,
} from 'react'
import {preservePlan} from '../lib/score'
import { withRule } from '../lib/alerts'
import { defaults, type Rule, type Space } from '../lib/personal'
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
  const staged = useRef<Rule | undefined>(undefined)
  function saveWith(rule: Rule, save: () => void) {
    staged.current = rule
    try {
      save()
    } finally {
      staged.current = undefined
    }
  }
  const [focused, showFocus] = useState(false)
  function openFocus(taskId?: string, occurrence?: string) {
    const { space, data } = current.current
    if (taskId) {
      const busy =
        space.focus?.startedAt ||
        space.focus?.accumulatedSeconds ||
        (owner === 'guest' && data.school.timer)
      if (busy && space.focus?.taskId !== taskId) {
        if (!confirm('Es gibt bereits eine Sitzung. Diese zuerst öffnen?'))
          return
      } else if (!busy) {
        const task = data.tasks.find((v) => v.id === taskId)
        if (
          !task ||
          !update((s) => ({
            ...s,
            focus: {
              mode: 'stopwatch',
              subjectId: '',
              ...s.focus,
              id: crypto.randomUUID(),
              running: false,
              accumulatedSeconds: 0,
              taskId,
              occurrence,
              topic: task.title,
            },
          }))
        )
          return
      }
    }
    showFocus(true)
  }
  const [error, warn] = useState('')
  const [history, show] = useState<Toast[]>([])
  const refreshNotices = useCallback(() => {
    try {
      const space = appStorage.refreshNotices(owner)
      if (space) {
        current.current = { ...current.current, space }
        set(current.current)
      }
    } catch {
      warn('Lokaler Speicher ist nicht verfügbar.')
    }
  }, [owner])
  useEffect(() => {
    window.addEventListener('storage', refreshNotices)
    return () => window.removeEventListener('storage', refreshNotices)
  }, [refreshNotices])
  const counter = useRef(0)
  function dismiss(id: number) {
    show((list) => list.filter((t) => t.id !== id))
  }
  function commit(change: (s: State) => State, log = true) {
    const before = current.current
    try {
      const result = change(before)
      if (
        !staged.current &&
        result.data === before.data &&
        result.space === before.space
      )
        return true
      const rule = staged.current
      staged.current = undefined
      if (rule) result.space = withRule(result.space, rule)
      const next = {
        data: result.data,
        space: { ...preservePlan(before.data,result.data,result.space), revision: before.space.revision + 1 },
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
    saveWith,
    commit,
    refreshNotices,
    openFocus,
    focused,
    showFocus,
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
