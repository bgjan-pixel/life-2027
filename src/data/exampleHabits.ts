import type { Habit } from '../types/habit'

const today = new Date()
const startDate = new Date(2027, 0, 1)
if (today < startDate) {
  startDate.setFullYear(today.getFullYear())
}

function dateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export const exampleHabits: Habit[] = [
  {
    id: 'example-wasser',
    name: 'Wasser trinken',
    icon: 'Droplets',
    color: '#AA96C1',
    startDate: dateKey(startDate),
    isMain: true,
    isArchived: false,
    isExample: true,
    entries: [],
    frequencyHistory: [
      { fromDate: dateKey(startDate), frequency: { type: 'daily' } },
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'example-bewegung',
    name: 'Bewegung',
    icon: 'Dumbbell',
    color: '#78668E',
    startDate: dateKey(startDate),
    isMain: true,
    isArchived: false,
    isExample: true,
    entries: [],
    frequencyHistory: [
      {
        fromDate: dateKey(startDate),
        frequency: { type: 'weekly', count: 4 },
      },
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'example-lesung',
    name: 'Lesen',
    icon: 'BookOpen',
    color: '#D4C5E2',
    startDate: dateKey(startDate),
    isMain: true,
    isArchived: false,
    isExample: true,
    entries: [],
    frequencyHistory: [
      {
        fromDate: dateKey(startDate),
        frequency: { type: 'weekdays', weekdays: [1, 3, 5] },
      },
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
]
