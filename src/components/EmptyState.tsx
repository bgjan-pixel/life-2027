import {
  BookOpen,
  ChartColumn,
  Dumbbell,
  ListChecks,
  Repeat2,
  Search,
} from 'lucide-react'

const icons = {
  reading: BookOpen,
  statistics: ChartColumn,
  sport: Dumbbell,
  tasks: ListChecks,
  habits: Repeat2,
  search: Search,
}
export function EmptyState({
  kind,
  title,
  hint,
  action,
}: {
  kind: keyof typeof icons
  title: string
  hint: string
  action?: [string, () => void]
}) {
  const Icon = icons[kind]
  return (
    <div className="empty-state blank">
      <Icon size={24} aria-hidden />
      <strong>{title}</strong>
      <p>{hint}</p>
      {action && (
        <button className="button secondary" onClick={action[1]}>
          {action[0]}
        </button>
      )}
    </div>
  )
}
