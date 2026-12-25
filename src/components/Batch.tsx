import { useState, type ReactNode } from 'react'
export function Batch<T>({
  rows,
  children,
  step = 40,
}: {
  rows: T[]
  children: (v: T) => ReactNode
  step?: number
}) {
  const [limit, more] = useState(step)
  return (
    <>
      {rows.slice(0, limit).map(children)}
      {rows.length > limit && (
        <button
          type="button"
          className="button secondary"
          onClick={() => more(limit + step)}
        >
          Weitere anzeigen ({rows.length - limit})
        </button>
      )}
    </>
  )
}
