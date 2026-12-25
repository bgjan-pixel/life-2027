import { useRef, type ReactNode } from 'react'
import { Settings2, X } from 'lucide-react'
export function ManagerDialog({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  return (
    <div className="manage">
      <button
        type="button"
        className="button secondary"
        title={title}
        aria-label={title}
        onClick={() => ref.current?.showModal()}
      >
        <Settings2 size={19} />
      </button>
      <dialog aria-label={title} ref={ref}>
        <div className="studio">
          <div className="modal-heading">
            <h2>{title}</h2>
            <button
              type="button"
              aria-label="Schließen"
              onClick={() => ref.current?.close()}
            >
              <X size={18} />
            </button>
          </div>
          {children}
        </div>
      </dialog>
    </div>
  )
}
