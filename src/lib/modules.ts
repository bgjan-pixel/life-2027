import {
  Activity,CalendarDays,
  BarChart3,
  BookOpen,
  CalendarCheck2,
  Dumbbell,
  GraduationCap,
  LayoutDashboard,
  Settings,
  Sparkles,
  NotebookPen,
  ClipboardList,
  Timer,
  Clock,
  School,
  Star,
  type LucideIcon,
} from 'lucide-react'
import { authPages, type AuthPageName } from './auth/pages.ts'
import { ordered, type Action, type Area, type Space } from './personal.ts'

export type AppPage = Area | 'dashboard' | 'settings' | AuthPageName
type Info = {
  label: string
  icon: LucideIcon
  description: string
  widgets: string[]
  actions: Action[]
  search: boolean
  statistics: boolean
  dependencies: Area[]
}
export const modules: Record<Area, Info> = {
  tracker:{label:'Tracker',icon:Activity,description:'Messwerte, Ziele und Verlauf',widgets:['metric'],actions:[],search:false,statistics:false,dependencies:[]},
  school: {
    label: 'Schule',
    icon: GraduationCap,
    description: 'Stundenplan, Hausaufgaben und Lernzeit',
    widgets: ['school', 'exams', 'homework', 'plan', 'timer', 'learning'],
    actions: ['exam', 'homework', 'grade', 'learning', 'timer'],
    search: true,
    statistics: true,
    dependencies: ['tasks'],
  },
  sport: {
    label: 'Sport',
    icon: Dumbbell,
    description: 'Trainingskalender und Aktivitäten',
    widgets: ['sport', 'training'],
    actions: ['training'],
    search: true,
    statistics: true,
    dependencies: [],
  },
  habits: {
    label: 'Habits',
    icon: Sparkles,
    description: 'Routinen und Radar',
    widgets: ['today', 'radar', 'streak'],
    actions: ['habit'],
    search: true,
    statistics: true,
    dependencies: [],
  },
  reading: {
    label: 'Lesen',
    icon: BookOpen,
    description: 'Bibliothek und Jahresziel',
    widgets: ['reading', 'books'],
    actions: ['book'],
    search: true,
    statistics: true,
    dependencies: [],
  },
  tasks: {
    label: 'Aufgaben',
    icon: CalendarCheck2,
    description: 'Aufgaben und Wiederholungen',
    widgets: ['tasks', 'due', 'soon', 'late'],
    actions: ['task'],
    search: true,
    statistics: true,
    dependencies: [],
  },
  notes: {
    label: 'Notizen',
    icon: NotebookPen,
    description: 'Texte und Checklisten',
    widgets: ['pins'],
    actions: ['note'],
    search: true,
    statistics: false,
    dependencies: [],
  },
  calendar: {
    label: 'Kalender',
    icon: CalendarDays,
    description: 'Termine, Wochenplanung und Rückblick',
    widgets: ['calendar', 'week'],
    actions: ['event'],
    search: true,
    statistics: false,
    dependencies: [],
  },
  statistics: {
    label: 'Life Analytics',
    icon: BarChart3,
    description: 'Entwicklung und Vergleiche',
    widgets: ['analysis'],
    actions: [],
    search: false,
    statistics: false,
    dependencies: [],
  },
}
export const actions: Record<Action, [string, LucideIcon]> = {
  task: ['Aufgabe', CalendarCheck2],
  training: ['Training', Dumbbell],
  note: ['Notiz', NotebookPen],
  book: ['Buch', BookOpen],
  habit: ['Habit', Sparkles],
  exam: ['Prüfung', ClipboardList],
  homework: ['Hausaufgabe', School],
  grade: ['Note', Star],
  learning: ['Lernzeit', Clock],
  timer: ['Fokus', Timer],
  event: ['Kalendertermin', CalendarDays],
}
export function registered(s: Space) {
  return ordered(s).map((id) => ({
    id,
    route: id,
    active: !s.hidden.includes(id),
    ...modules[id],
  }))
}
export function navigation(s: Space) {
  return [
    { id: 'dashboard' as const, label: 'Dashboard', icon: LayoutDashboard },
    ...registered(s).filter((entry) => entry.active),
    { id: 'settings' as const, label: 'Einstellungen', icon: Settings },
  ]
}
export function resolvePage(route: string, s: Space): AppPage {
  if (statisticsArea(route, s)) return 'statistics'
  return authPages.includes(route as AuthPageName)
    ? (route as AuthPageName)
    : (navigation(s).find((i) => i.id === route)?.id ?? 'dashboard')
}
export function visibleActions(s: Space) {
  const allowed = registered(s)
    .filter((entry) => entry.active)
    .flatMap((entry) => entry.actions)
  return s.actions.filter((id) => id==='timer'||allowed.includes(id))
}

export function statisticsArea(route: string, space: Space) {
  if (!route.startsWith('statistics/')) return undefined
  return registered(space).find(
    (entry) => entry.active && entry.statistics && route === 'statistics/' + entry.id,
  )?.id
}
