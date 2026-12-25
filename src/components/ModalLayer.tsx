import { useLayoutEffect, useRef, type ReactNode } from 'react'

export function ModalLayer({
  title,
  children,
  close,
  mobile = false,
}: {
  title: string
  children: ReactNode
  close: () => void
  mobile?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      className="quick-dialog"
      aria-label={title}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
    >
      <div
        className={mobile ? 'mobile-menu-backdrop' : 'modal-backdrop'}
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) close()
        }}
      >
        {children}
      </div>
    </dialog>
  )
}
