import { Children, type ReactNode } from 'react'

export function PageHeader({ children }: { children: ReactNode }) {
  const [title, ...actions] = Children.toArray(children)
  return (
    <header className="page-header">
      {title}
      {actions.length > 0 && <div className="page-actions">{actions}</div>}
    </header>
  )
}
