import {
  Bike,
  BookOpen,
  Brain,
  Dumbbell,
  Droplets,
  HeartPulse,
  Moon,
  Sparkles,
  Sun,
} from 'lucide-react'

const icons = {
  Bike,
  BookOpen,
  Brain,
  Dumbbell,
  Droplets,
  HeartPulse,
  Moon,
  Sparkles,
  Sun,
}

export function HabitIcon({
  name,
  size = 20,
}: {
  name: string
  size?: number
}) {
  const Icon = icons[name as keyof typeof icons] ?? Sparkles
  return <Icon size={size} aria-hidden="true" />
}
