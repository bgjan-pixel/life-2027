import { iconInk } from '../lib/iconInk'
import { useState } from 'react'
import {
  Circle,
  CircleDot,
  Trophy,
  Waves,
  Bike,
  BookOpen,
  Brain,
  Dumbbell,
  Droplets,
  HeartPulse,
  Moon,
  Sparkles,
  Sun,
  GraduationCap,
  Briefcase,
  House,
  Apple,
  Wallet,
  Users,
  User,
  Folder,
  Calendar,
  ShoppingCart,
  Gamepad2,
  Plane,
  Tag,
  Calculator,
  Leaf,
  FlaskConical,
  Atom,
  Code,
  Globe,
  Landmark,
  Music,
  Palette,
  Pencil,
  Clock,
  Target,
  Flame,
  Star,
  Coffee,
  Laptop,
  Check,
  Book,
  Languages,
  Scale,
  Church,
  Activity,
  Bed,
  Flower2,
  Utensils,
} from 'lucide-react'

const icons = {
  Circle,
  CircleDot,
  Trophy,
  Waves,
  Bike,
  BookOpen,
  Brain,
  Dumbbell,
  Droplets,
  HeartPulse,
  Moon,
  Sparkles,
  Sun,
  GraduationCap,
  Briefcase,
  House,
  Apple,
  Wallet,
  Users,
  User,
  Folder,
  Calendar,
  ShoppingCart,
  Gamepad2,
  Plane,
  Tag,
  Calculator,
  Leaf,
  FlaskConical,
  Atom,
  Code,
  Globe,
  Landmark,
  Music,
  Palette,
  Pencil,
  Clock,
  Target,
  Flame,
  Star,
  Coffee,
  Laptop,
  Check,
  Book,
  Languages,
  Scale,
  Church,
  Activity,
  Bed,
  Flower2,
  Utensils,
}
const choices = [
  ['Circle', 'Ball', 'Sport'],
  ['CircleDot', 'Tennis', 'Sport'],
  ['Trophy', 'Pokal', 'Sport'],
  ['Waves', 'Schwimmen', 'Sport'],
  ['Bike', 'Fahrrad', 'Sport'],
  ['BookOpen', 'Lesen', 'Lernen'],
  ['Brain', 'Gehirn', 'Achtsamkeit'],
  ['Dumbbell', 'Hantel', 'Sport'],
  ['Droplets', 'Wasser', 'Gesundheit'],
  ['HeartPulse', 'Gesundheit', 'Gesundheit'],
  ['Moon', 'Schlaf', 'Schlaf'],
  ['Sparkles', 'Funkeln', 'Alltag'],
  ['Sun', 'Sonne', 'Natur'],
  ['GraduationCap', 'Bildung', 'Lernen'],
  ['Briefcase', 'Arbeit', 'Arbeit'],
  ['House', 'Haushalt', 'Alltag'],
  ['Apple', 'Ernährung', 'Ernährung'],
  ['Wallet', 'Finanzen', 'Alltag'],
  ['Users', 'Familie', 'Alltag'],
  ['User', 'Persönliches', 'Alltag'],
  ['Folder', 'Projekte', 'Arbeit'],
  ['Calendar', 'Termine', 'Arbeit'],
  ['ShoppingCart', 'Einkaufen', 'Alltag'],
  ['Gamepad2', 'Freizeit', 'Freizeit'],
  ['Plane', 'Reisen', 'Freizeit'],
  ['Tag', 'Sonstiges', 'Alltag'],
  ['Calculator', 'Mathematik', 'Lernen'],
  ['Leaf', 'Biologie', 'Lernen'],
  ['FlaskConical', 'Chemie', 'Lernen'],
  ['Atom', 'Physik', 'Lernen'],
  ['Code', 'Informatik', 'Lernen'],
  ['Globe', 'Geographie', 'Lernen'],
  ['Landmark', 'Geschichte', 'Lernen'],
  ['Music', 'Musik', 'Lernen'],
  ['Palette', 'Kunst', 'Freizeit'],
  ['Pencil', 'Stift', 'Freizeit'],
  ['Clock', 'Uhr', 'Arbeit'],
  ['Target', 'Ziel', 'Arbeit'],
  ['Flame', 'Flamme', 'Sport'],
  ['Star', 'Stern', 'Sport'],
  ['Coffee', 'Kaffee', 'Freizeit'],
  ['Laptop', 'Computer', 'Ernährung'],
  ['Check', 'Haken', 'Arbeit'],
  ['Book', 'Buch', 'Arbeit'],
  ['Languages', 'Sprachen', 'Lernen'],
  ['Scale', 'Recht', 'Lernen'],
  ['Church', 'Religion', 'Lernen'],
  ['Activity', 'Laufen', 'Achtsamkeit'],
  ['Bed', 'Bett', 'Sport'],
  ['Flower2', 'Natur', 'Schlaf'],
  ['Utensils', 'Essen', 'Natur'],
]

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

export function IconPicker({
  value,
  color,
  onChange,
}: {
  value: string
  color: string
  onChange: (name: string) => void
}) {
  const [query, search] = useState('')
  const [group, filter] = useState('')
  return (
    <details className="studio">
      <summary>
        <span
          style={{
            backgroundColor: color,
            color: iconInk(color),
            borderRadius: 10,
            padding: 5,
            display: 'inline-flex',
          }}
        >
          <HabitIcon name={value} />
        </span>{' '}
        Symbol wählen
      </summary>
      <input
        placeholder="Symbol suchen"
        aria-label="Symbol suchen"
        value={query}
        onChange={(e) => search(e.target.value)}
      />
      <select
        aria-label="Thema"
        value={group}
        onChange={(e) => filter(e.target.value)}
      >
        <option value="">Alle Themen</option>
        {[...new Set(choices.map((c) => c[2]))].map((g) => (
          <option key={g}>{g}</option>
        ))}
      </select>
      <div className="choices">
        {choices
          .filter(
            (c) =>
              (!group || group === c[2]) &&
              c.join(' ').toLowerCase().includes(query.toLowerCase()),
          )
          .map(([id, label]) => (
            <button
              type="button"
              key={id}
              title={label}
              aria-label={label}
              aria-pressed={value === id}
              style={{
                backgroundColor: color,
                color: iconInk(color),
                borderRadius: 10,
                padding: 5,
                display: 'inline-flex',
              }}
              onClick={() => onChange(id)}
            >
              <HabitIcon name={id} />
            </button>
          ))}
      </div>
    </details>
  )
}
