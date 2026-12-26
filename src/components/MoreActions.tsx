import { useId, type ReactNode } from 'react'
import { Ellipsis } from 'lucide-react'

export function MoreActions({
  name,
  children,
}: {
  name: string
  children: ReactNode
}) {
  const id = useId()
  return (
    <>
      <button
        type="button"
        aria-label={'Weitere Aktionen für ' + name}
        popoverTarget={id}
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect()
          const menu = document.getElementById(id)!
          menu.style.left =
            Math.max(8, Math.min(innerWidth - 200, rect.right - 188)) + 'px'
          menu.style.top =
            Math.max(
              8,
              rect.bottom + 164 > innerHeight
                ? rect.top - 164
                : rect.bottom + 4,
            ) + 'px'
        }}
      >
        <Ellipsis size={20} />
      </button>
      <div
        popover="auto"
        id={id}
        className="more-actions"
        onClick={(e) => {
          if ((e.target as Element).closest('button'))
            e.currentTarget.hidePopover()
        }}
      >
        {children}
      </div>
    </>
  )
}
