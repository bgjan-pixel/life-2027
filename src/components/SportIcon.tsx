import {
  Activity,
  Bike,
  Circle,
  CircleDot,
  Dumbbell,
  HeartPulse,
  Sparkles,
  Sun,
  Trophy,
  Waves,
} from 'lucide-react'

const icons = {
  Activity,
  Bike,
  Circle,
  CircleDot,
  Dumbbell,
  HeartPulse,
  Sparkles,
  Sun,
  Trophy,
  Waves,
}

export function SportIcon({
  name,
  size = 20,
}: {
  name: string
  size?: number
}) {
  const Icon = icons[name as keyof typeof icons] ?? Sparkles
  return <Icon size={size} aria-hidden="true" />
}
