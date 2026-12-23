import type { SportCategory } from '../types/sport'

export const defaultSportCategories: SportCategory[] = [
  {
    id: 'tennis',
    name: 'Tennis',
    color: '#CDE8D0',
    icon: 'CircleDot',
    isStandard: true,
  },
  {
    id: 'volleyball',
    name: 'Volleyball',
    color: '#CDE4F5',
    icon: 'Circle',
    isStandard: true,
  },
  {
    id: 'beachvolleyball',
    name: 'Beachvolleyball',
    color: '#EADCC5',
    icon: 'Sun',
    isStandard: true,
  },
  {
    id: 'gym',
    name: 'Gym',
    color: '#D4C5E2',
    icon: 'Dumbbell',
    isStandard: true,
  },
  {
    id: 'cardio',
    name: 'Cardio',
    color: '#E8CAD7',
    icon: 'HeartPulse',
    isStandard: true,
  },
  {
    id: 'other',
    name: 'Sonstiges',
    color: '#DADADA',
    icon: 'Sparkles',
    isStandard: true,
  },
]
