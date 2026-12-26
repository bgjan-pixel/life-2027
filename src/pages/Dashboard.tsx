import {eligible} from '../lib/habitDays'
import {calculateHabitStreaks} from '../lib/habitDays'
import {project,schoolWeek,alternating} from '../lib/planner'
import {endOfWeek,addDays} from '../lib/date'
import { Board } from '../components/Board'
import { StudyTimer } from '../components/StudyTimer'
import {
  labels,
  standard,
  toggle,
  widget,
  type Widget,
  type Area,
} from '../lib/personal'
import { useSpace } from '../hooks/useSpace'
import { iconInk } from '../lib/iconInk'
import { useClock } from '../hooks/useClock'
import { schoolOverview } from '../lib/schoolOverview'
import { lazy, Suspense, useState } from 'react'
import { CalendarCheck2, GraduationCap, ChevronRight } from 'lucide-react'
import type { AppPage } from '../components/AppLayout'
import { HabitIcon } from '../components/HabitIcon'
import {
  calculateHabitProgress,
  calculateYearProgress,
} from '../lib/habitCalculations'
import { formatGermanDate, getTodayKey } from '../lib/date'
import { getDashboardTaskCounts } from '../lib/taskSelectors'
import {
  getNextOccurrence,
  getOutstandingOccurrence,
} from '../lib/taskRecurrence'
import type { Habit, HabitPeriod } from '../types/habit'
import type { Task, TaskCategory } from '../types/task'
import { calculateSportStats, getPeriodRange } from '../lib/sportStats'
import type { SportActivity, SportCategory } from '../types/sport'
import type { SchoolData } from '../types/school'
import type { ReadingData } from '../types/reading'
import { calculateReadingGoal } from '../lib/readingCalculations'
import { ReadingProgressModal } from '../components/ReadingProgressModal'
import { updateReadingProgress } from '../lib/readingCalculations'
import {
  learningMinutes,
  startOfWeek,
  toDateKey,
} from '../lib/schoolCalculations'

const HabitRadar = lazy(() => import('../components/HabitRadar'))

interface DashboardProps {
  habits: Habit[]
  tasks: Task[]
  categories: TaskCategory[]
  sportActivities: SportActivity[]
  sportCategories: SportCategory[]
  schoolData: SchoolData
  goalYear: number
  readingData: ReadingData
  onToggleEntry: (habitId: string, date: string) => void
  onToggleTask: (task: Task, date: string) => void
  onSaveReading: React.Dispatch<React.SetStateAction<ReadingData>>
  onNavigate: (page: AppPage) => void
}

export function Dashboard({
  categories,
  goalYear,
  habits,
  tasks,

  sportActivities,
  sportCategories,
  schoolData,
  readingData,
  onToggleEntry,
  onToggleTask,
  onSaveReading,
  onNavigate,
}: DashboardProps) {
  const { space, update } = useSpace()
  const today = useClock()
  const [period, setPeriod] = useState<HabitPeriod>('week')
  const [progressBookId, setProgressBookId] = useState<string>()
  const todayKey = getTodayKey()
  const activeHabits = habits.filter((habit) => !habit.isArchived)
  const mainProgress = activeHabits
    .filter((habit) => habit.isMain)
    .map((habit) => calculateHabitProgress(habit, period, today))
  const yearProgress = calculateYearProgress(today)
  const taskCounts = getDashboardTaskCounts(tasks, todayKey)
  const taskOverview = [
    ...taskCounts.today.map((task) => ({
      task,
      date: todayKey,
      label: 'Heute',
    })),
    ...taskCounts.overdue.map((task) => ({
      task,
      date: getOutstandingOccurrence(task, todayKey) ?? task.dueDate,
      label: 'Überfällig',
    })),
    ...taskCounts.upcoming.slice(0, 3).map((task) => ({
      task,
      date: getNextOccurrence(task, todayKey) ?? task.dueDate,
      label: 'Anstehend',
    })),
  ].slice(0, 6)
  const weekRange = getPeriodRange('week', today)
  const monthRange = getPeriodRange('month', today)
  const yearRange = getPeriodRange('year', new Date(2027, 0, 1))
  const sportWeek = calculateSportStats(
    sportActivities,
    sportCategories,
    weekRange.start,
    weekRange.end,
  )
  const sportMonth = calculateSportStats(
    sportActivities,
    sportCategories,
    monthRange.start,
    monthRange.end,
  )
  const sportYear = calculateSportStats(
    sportActivities,
    sportCategories,
    yearRange.start,
    yearRange.end,
  )
  const {
    summary,
    exams,
    next,
    homework: openHomework,
    plan,
  } = schoolOverview(schoolData, tasks, today, alternating(space,schoolData)?schoolWeek(today,space):'weekly')
  const schoolWeekMinutes = learningMinutes(
    schoolData.learningSessions,
    toDateKey(startOfWeek(today)),
    todayKey,
  )
  const readingGoal = readingData.goals.find((goal) => goal.year === goalYear)
  const readingGoalStats = calculateReadingGoal(
    readingData.books,
    readingGoal ?? { year: goalYear, books: 12 },
  )
  const readingBooks = readingData.books.filter(
    (book) => !book.isArchived && book.status === 'reading',
  )
  const progressBook = readingData.books.find(
    (book) => book.id === progressBookId,
  )

  function list(id: Widget, rows: string[], area: Area) {
    return (
      <section className="card">
        <h2>{labels[id]}</h2>
        {rows.slice(0, 6).map((v, i) => (
          <p key={i}>{v}</p>
        ))}
        {!rows.length && <p>Keine Einträge</p>}
        <button className="button secondary" onClick={() => onNavigate(area)}>
          Öffnen
        </button>
      </section>
    )
  }
  function group(
    area: Area,
    items: { id: string; name: string }[],
  ): [string, string, Area][] {
    return space.hidden.includes(area)
      ? []
      : items.map((v) => [area + ':' + v.id, v.name, area])
  }
  const choices = [
    ...group('habits', activeHabits),
    ...group(
      'school',
      schoolData.subjects.filter((s) => !s.isArchived),
    ),
    ...group(
      'tasks',
      categories.filter((c) => !c.archived),
    ),
    ...group(
      'sport',
      sportCategories.filter((c) => !c.archived),
    ),
  ]
  const favorites = [
    ...choices.filter(([id]) => space.stars?.includes(id)),
    ...group(
      'notes',
      space.notes
        .filter((n) => n.favorite && !n.deletedAt && !n.archived)
        .map((n) => ({
          id: n.id,
          name: n.title || n.text.slice(0, 30) || 'Notiz',
        })),
    ),
  ]
const events=space.hidden.includes('calendar')||!space.layout?.some(v=>v.visible!==false&&(v.id==='calendar'||v.id==='week'))?[]:project({habits,tasks,taskCategories:categories,school:schoolData,sportCategories,sportActivities,reading:readingData},space,{start:toDateKey(startOfWeek(today)),end:toDateKey(addDays(today,7))})
const describe=(e:typeof events[number])=>e.date+' · '+e.title
  return (
    <div className="page">
      <Board
        cards={{
 calendar:list('calendar',events.filter(e=>e.date!>=todayKey).map(describe),'calendar'),
 week:list('week',events.filter(e=>e.date!<=toDateKey(endOfWeek(today))).map(describe),'calendar'),
          tasks: (
            <section className="dashboard-task-section card">
              <div className="card-heading">
                <div>
                  <p className="eyebrow">Aufgaben</p>
                  <h2>Deine Termine</h2>
                </div>
              </div>

              <div className="task-dashboard-stats">
                <div>
                  <strong>{taskCounts.today.length}</strong>
                  <span>Heute</span>
                </div>
                <div>
                  <strong>{taskCounts.overdue.length}</strong>
                  <span>Überfällig</span>
                </div>
                <div>
                  <strong>{taskCounts.upcoming.length}</strong>
                  <span>Anstehend</span>
                </div>
                <div>
                  <strong>{taskCounts.completed}</strong>
                  <span>Erledigt</span>
                </div>
              </div>

              <div className="task-progress">
                <div>
                  <span>Aufgabenfortschritt</span>
                  <strong>{taskCounts.progress}%</strong>
                </div>
                <div className="task-progress-track">
                  <span style={{ width: `${taskCounts.progress}%` }} />
                </div>
              </div>

              <div className="dashboard-task-list">
                {taskOverview.map(({ task, date, label }) => (
                  <button
                    key={`${task.id}-${date}`}
                    type="button"
                    onClick={() => onToggleTask(task, date)}
                  >
                    <span className="task-mini-check" />
                    <span>
                      <strong>{task.title}</strong>
                      <small>{label}</small>
                    </span>
                    <ChevronRight size={17} />
                  </button>
                ))}
                {taskOverview.length === 0 && (
                  <div className="empty-state">
                    Keine offenen Aufgaben. Alles erledigt!
                  </div>
                )}
              </div>
            </section>
          ),
          sport: (
            <section className="card dashboard-sport-section">
              <div className="card-heading">
                <div>
                  <p className="eyebrow">Sport</p>
                  <h2>Aktivität im Überblick</h2>
                </div>
              </div>
              <div className="dashboard-sport-stats">
                <div>
                  <strong>{sportWeek.totalActivities}</strong>
                  <span>Diese Woche</span>
                </div>
                <div>
                  <strong>{sportMonth.totalActivities}</strong>
                  <span>Dieser Monat</span>
                </div>
                <div>
                  <strong>{sportYear.totalActivities}</strong>
                  <span>Jahr 2027</span>
                </div>
              </div>
            </section>
          ),
          today: (
            <section className="card today-habits">
              <div className="card-heading">
                <div>
                  <p className="eyebrow">Heute</p>
                  <h2>Meine Habits</h2>
                </div>
              </div>
              <div className="today-list">
                {activeHabits.filter(h=>eligible(h,todayKey,todayKey)).map((habit) => {
                  const done = habit.entries.includes(todayKey)
                  return (
                    <button
                      key={habit.id}
                      type="button"
                      className={done ? 'done' : ''}
                      onClick={() => onToggleEntry(habit.id, todayKey)}
                    >
                      <span
                        className="today-icon"
                        style={{
                          backgroundColor: habit.color,
                          color: iconInk(habit.color),
                        }}
                      >
                        <HabitIcon name={habit.icon} />
                      </span>
                      <span>
                        <strong>{habit.name}</strong>
                        <small>{done ? 'Erledigt' : 'Noch offen'}</small>
                      </span>
                      <span className="today-check">{done ? '✓' : ''}</span>
                    </button>
                  )
                })}
                {activeHabits.length === 0 && (
                  <div className="empty-state">
                    Noch keine Habits. Lege deinen ersten Habit an.
                  </div>
                )}
              </div>
              <button
                type="button"
                className="button secondary"
                onClick={() => onNavigate('habits')}
              >
                Habits verwalten
                <ChevronRight size={18} />
              </button>
            </section>
          ),
          reading: (
            <section className="card dashboard-reading-card">
              <div className="card-heading">
                <div>
                  <p className="eyebrow">Lesen</p>
                  <h2>Jahresleseziel</h2>
                </div>
                <button type="button" onClick={() => onNavigate('reading')}>
                  Öffnen
                </button>
              </div>
              <strong>
                {readingGoalStats.completedBooks} / {readingGoal?.books ?? 12}{' '}
                Bücher · {goalYear}
              </strong>
              <div className="reading-progress-track">
                <i style={{ width: `${readingGoalStats.bookPercentage}%` }} />
              </div>
              <p>{readingBooks.length} aktuell am Lesen</p>
              {readingBooks.slice(0, 2).map((book) => (
                <button
                  key={book.id}
                  type="button"
                  onClick={() => setProgressBookId(book.id)}
                >
                  {book.title} · Seite {book.currentPage}
                </button>
              ))}
            </section>
          ),
          year: (
            <section className="year-progress card">
              <div>
                <p className="eyebrow">Jahresfortschritt 2027</p>
                <div className="progress-number">
                  {yearProgress.percentage} %
                </div>
                <p>
                  {yearProgress.elapsedDays} Tage vergangen ·{' '}
                  {yearProgress.remainingDays} Tage verbleibend
                </p>
              </div>
              <div
                className="progress-ring"
                style={{
                  background: `conic-gradient(var(--chart) ${yearProgress.percentage}%, var(--soft) 0)`,
                }}
              >
                <span>{yearProgress.percentage}%</span>
              </div>
            </section>
          ),
          school: (
            <SummaryCard
              icon={GraduationCap}
              title="Schule"
              value={summary}
              detail={[
                ...exams
                  .slice(0, 2)
                  .map((e) => e.name + ' in ' + e.days + ' Tagen'),
                openHomework.length +
                  ' offen (' +
                  openHomework.filter((t) => t.late).length +
                  ' überfällig)',
                ...openHomework
                  .slice(0, 2)
                  .map((t) => t.title + ' bis ' + t.due),
                schoolWeekMinutes + ' min gelernt',
                next ? (alternating(space,schoolData)?schoolWeek(today,space)+'-Woche · ':'') + next.startTime + ' Uhr' : '',
              ]
                .filter(Boolean)
                .join(' · ')}
              page="school"
              onNavigate={onNavigate}
            />
          ),
          radar: (
            <Suspense
              fallback={
                <section className="card radar-card">
                  <div className="empty-state">Diagramm wird geladen...</div>
                </section>
              }
            >
              <HabitRadar
                data={mainProgress}
                period={period}
                onPeriodChange={setPeriod}
              />
            </Suspense>
          ),
          due: list(
            'due',
            taskCounts.today.map((t) => t.title),
            'tasks',
          ),
          soon: list(
            'soon',
            taskCounts.upcoming.map((t) => t.title),
            'tasks',
          ),
          late: list(
            'late',
            taskCounts.overdue.map((t) => t.title),
            'tasks',
          ),
          training: list(
            'training',
            [sportWeek.totalHours + ' h diese Woche'],
            'sport',
          ),
          plan: list(
            'plan',
            plan
              .filter((p) => p.exception !== 'cancelled')
              .map(
                (p) =>
                  p.startTime +
                  ' · ' +
                  (schoolData.subjects.find((v) => v.id === p.subjectId)
                    ?.name ?? 'Unterricht'),
              ),
            'school',
          ),
          exams: list(
            'exams',
            exams.map((e) => e.date + ' · ' + e.name),
            'school',
          ),
          homework: list(
            'homework',
            openHomework.map((t) => t.title + ' · ' + t.due),
            'school',
          ),
          timer: (
            <section className="card">
              <StudyTimer/>
            </section>
          ),
          learning: list(
            'learning',
            [schoolWeekMinutes + ' min diese Woche'],
            'school',
          ),
          books: list(
            'books',
            readingBooks.map((b) => b.title + ' · S. ' + b.currentPage),
            'reading',
          ),
          pins: list(
            'pins',
            space.notes
              .filter((n) => n.pinned && !n.deletedAt && !n.archived)
              .map(
                (n) => n.title || n.text || n.items[0]?.text || 'Checkliste',
              ),
            'notes',
          ),
          streak: list(
            'streak',
            (space.layout?.some(c=>c.id==='streak'&&c.visible!==false)?activeHabits:[]).map((h) => {
              const {current}=calculateHabitStreaks(h,{start:h.startDate,end:todayKey},today)
              return h.name+' · Serie '+current
            }),
            'habits',
          ),
          stars: (
            <section className="card">
              <h2>Favoriten</h2>
              {favorites.map(([id, name, page]) => (
                <button
                  key={id}
                  className="button secondary"
                  onClick={() => onNavigate(page)}
                >
                  {name}
                </button>
              ))}
              {!favorites.length && <p>Noch keine Favoriten ausgewählt.</p>}
            </section>
          ),
        }}
      >
        <div>
          <p className="eyebrow">Willkommen zurück</p>
          <h1>Mein Jahr 2027</h1>
          <p className="page-subtitle">{formatGermanDate(today)}</p>
        </div>
      </Board>
      <details className="favorite-config">
        <summary>Favoriten auswählen</summary>
        <div className="note-tools">
          {choices.map(([id, name]) => (
            <button
              key={id}
              aria-pressed={space.stars?.includes(id) ?? false}
              onClick={() =>
                update((s) => ({
                  ...s,
                  stars: toggle(s.stars ?? [], id),
                  layout: (s.layout ?? standard).some((c) => c.id === 'stars')
                    ? s.layout?.map(c=>c.id==='stars'?{...c,visible:true}:c)
                    : [widget('stars'), ...(s.layout ?? standard)],
                }))
              }
            >
              {name}
            </button>
          ))}
        </div>
      </details>
      {progressBook && (
        <ReadingProgressModal
          book={progressBook}
          onSave={(page) => {
            onSaveReading((current) => ({
              ...current,
              books: current.books.map((book) =>
                book.id === progressBook.id
                  ? updateReadingProgress(book, page)
                  : book,
              ),
            }))
            setProgressBookId(undefined)
          }}
          onClose={() => setProgressBookId(undefined)}
        />
      )}
    </div>
  )
}

function SummaryCard({
  icon: Icon,
  title,
  value,
  detail,
  page,
  onNavigate,
}: {
  icon: typeof CalendarCheck2
  title: string
  value: string
  detail: string
  page: AppPage
  onNavigate: (page: AppPage) => void
}) {
  return (
    <button
      type="button"
      className="summary-card card"
      onClick={() => onNavigate(page)}
    >
      <span className="summary-icon">
        <Icon size={21} />
      </span>
      <span>
        <small>{title}</small>
        <strong>{value}</strong>
        <p>{detail}</p>
      </span>
      <ChevronRight size={18} />
    </button>
  )
}
