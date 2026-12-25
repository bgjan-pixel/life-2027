import { Plus, X } from 'lucide-react'
import { Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { useSpace } from '../hooks/useSpace'
import { actions, visibleActions } from '../lib/modules'
import type { Action } from '../lib/personal'

export function QuickActions({
  children,
}: {
  children: (id: Action, close: () => void) => ReactNode
}) {
  const active = visibleActions(useSpace().space)
  const [open, toggle] = useState(false)
  const [picked, pick] = useState<Action>()
  const trigger = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const overlay = useRef<HTMLDialogElement>(null)
  function close() {
    pick(undefined)
  }
  useEffect(() => {
    if (!picked) return
    const button = trigger.current
    return () => {
      requestAnimationFrame(() => button?.focus())
    }
  }, [picked])
  useEffect(() => {
    if (picked) {
      overlay.current?.showModal()
      return
    }
    if (!open) return
    menu.current?.querySelector('button')?.focus()
    function outside(e: Event) {
      if (!menu.current?.contains(e.target as Node)) toggle(false)
    }
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        toggle(false)
        trigger.current?.focus()
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
      document.removeEventListener('keydown', key)
    }
  }, [open, picked])
  if (!active.length) return null
  return (
    <>
      <div className="quick" ref={menu}>
        {open &&
          active.map((id) => {
            const [label, Icon] = actions[id]
            return (
              <button
                key={id}
                onClick={() => {
                  toggle(false)
                  pick(id)
                }}
              >
                <Icon size={18} />
                {label}
              </button>
            )
          })}
        <button
          ref={trigger}
          className="quick-toggle"
          aria-expanded={open}
          aria-label="Schnellaktionen"
          onClick={() => toggle(!open)}
        >
          {open ? <X /> : <Plus />}
        </button>
      </div>
      {(picked === 'note' || picked === 'timer') && children(picked, close)}
      {picked && picked !== 'note' && picked !== 'timer' && (
        <dialog
          className="quick-dialog"
          aria-label={actions[picked][0]}
          ref={overlay}
          onCancel={(e) => {
            e.preventDefault()
            close()
          }}
        >
          <Suspense fallback={<p>Lädt …</p>}>
            {children(picked, close)}
          </Suspense>
        </dialog>
      )}
    </>
  )
}
