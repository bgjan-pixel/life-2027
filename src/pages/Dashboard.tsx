import { lazy, Suspense, useState } from 'react'
import {
  CalendarCheck2,
  GraduationCap,
  Target,
  BookOpen,
  ChevronRight,
  Plus,
} from 'lucide-react'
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
import { TaskForm } from '../components/TaskForm'
import { SportForm } from '../components/SportForm'
import {
  calculateSportStats,
  getPeriodRange,
} from '../lib/sportStats'
import type { SportActivity, SportCategory } from '../types/sport'
import type { SchoolData } from '../types/school'
import type { ReadingData } from '../types/reading'
import { calculateReadingGoal } from '../lib/readingCalculations'
import { ReadingProgressModal } from '../components/ReadingProgressModal'
import { updateReadingProgress } from '../lib/readingCalculations'
import {
  calculateSubjectAverage,
  getWeekPlan,
  learningMinutes,
  startOfWeek,
  toDateKey,
} from '../lib/schoolCalculations'

const today = new Date()
const HabitRadar = lazy(() => import('../components/HabitRadar'))

interface DashboardProps {
  habits: Habit[]
  tasks: Task[]
  categories: TaskCategory[]
  sportActivities: SportActivity[]
  sportCategories: SportCategory[]
  schoolData: SchoolData
  readingData: ReadingData
  onToggleEntry: (habitId: string, date: string) => void
  onToggleTask: (task: Task, date: string) => void
  onSaveTask: (task: Task) => void
  onCreateCategory: (name: string) => TaskCategory
  onSaveSportActivity: (activity: SportActivity) => void
  onCreateSportCategory: (
    name: string,
    color: string,
    icon: string,
  ) => SportCategory
  onSaveReading: React.Dispatch<React.SetStateAction<ReadingData>>
  onNavigate: (page: AppPage) => void
}

export function Dashboard({
  habits,
  tasks,
  categories,
  sportActivities,
  sportCategories,
  schoolData,
  readingData,
  onToggleEntry,
  onToggleTask,
  onSaveTask,
  onCreateCategory,
  onSaveSportActivity,
  onCreateSportCategory,
  onSaveReading,
  onNavigate,
}: DashboardProps) {
  const [period, setPeriod] = useState<HabitPeriod>('week')
  const [taskFormOpen, setTaskFormOpen] = useState(false)
  const [sportFormOpen, setSportFormOpen] = useState(false)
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
  const schoolSubjects = schoolData.subjects.filter(
    (subject) => !subject.isArchived,
  )
  const schoolAverages = schoolSubjects
    .map((subject) =>
      calculateSubjectAverage(subject, schoolData.grades),
    )
    .filter((value): value is number => value !== null)
  const schoolAverage =
    schoolAverages.length > 0
      ? Math.round(
          (schoolAverages.reduce((sum, value) => sum + value, 0) /
            schoolAverages.length) *
            100,
        ) / 100
      : null
  const nextExam = [...schoolData.exams]
    .filter((exam) => exam.date >= todayKey)
    .sort((a, b) => a.date.localeCompare(b.date))[0]
  const openHomework = tasks.filter(
    (task) =>
      task.source === 'school' &&
      !task.completionHistory.some(
        (entry) => entry.occurrenceDate === task.dueDate,
      ),
  )
  const schoolWeekMinutes = learningMinutes(
    schoolData.learningSessions,
    toDateKey(startOfWeek(today)),
    todayKey,
  )
  const nextLesson = getWeekPlan(
    schoolData.timetable,
    today,
    'A',
  )[0]
  const readingGoal = readingData.goals.find((goal) => goal.year === 2027)
  const readingGoalStats = calculateReadingGoal(
    readingData.books,
    readingGoal ?? { year: 2027, books: 12 },
  )
  const readingBooks = readingData.books.filter(
    (book) => !book.isArchived && book.status === 'reading',
  )
  const progressBook = readingData.books.find(
    (book) => book.id === progressBookId,
  )

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Willkommen zurück</p>
          <h1>Mein Jahr 2027</h1>
          <p className="page-subtitle">{formatGermanDate(today)}</p>
        </div>

        <section className="dashboard-task-section card">
          <div className="card-heading">
            <div>
              <p className="eyebrow">Aufgaben</p>
              <h2>Deine Termine</h2>
            </div>
            <button
              type="button"
              className="button primary"
              onClick={() => setTaskFormOpen(true)}
            >
              <Plus size={18} />
              Schnell erstellen
            </button>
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
        <button
          type="button"
          className="button secondary"
          onClick={() => onNavigate('habits')}
        >
          Habits verwalten
          <ChevronRight size={18} />
        </button>
      </header>

      <section className="card dashboard-sport-section">
        <div className="card-heading">
          <div>
            <p className="eyebrow">Sport</p>
            <h2>Aktivität im Überblick</h2>
          </div>
          <button
            type="button"
            className="button primary"
            onClick={() => setSportFormOpen(true)}
          >
            <Plus size={18} />
            Einheit eintragen
          </button>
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

      <section className="year-progress card">
        <div>
          <p className="eyebrow">Jahresfortschritt 2027</p>
          <div className="progress-number">{yearProgress.percentage} %</div>
          <p>
            {yearProgress.elapsedDays} Tage vergangen ·{' '}
            {yearProgress.remainingDays} Tage verbleibend
          </p>
        </div>
        <div
          className="progress-ring"
          style={{
            background: `conic-gradient(#78668E ${yearProgress.percentage}%, #EBE5F3 0)`,
          }}
        >
          <span>{yearProgress.percentage}%</span>
        </div>
      </section>

      <div className="dashboard-grid">
        <Suspense fallback={<section className="card radar-card"><div className="empty-state">Diagramm wird geladen...</div></section>}>
          <HabitRadar
            data={mainProgress}
            period={period}
            onPeriodChange={setPeriod}
          />
        </Suspense>

        <section className="card today-habits">
          <div className="card-heading">
            <div>
              <p className="eyebrow">Heute</p>
              <h2>Meine Habits</h2>
            </div>
          </div>
          <div className="today-list">
            {activeHabits.map((habit) => {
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
                    style={{ backgroundColor: habit.color }}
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
        </section>
      </div>

      <section className="section-heading">
        <div>
          <p className="eyebrow">Überblick</p>
          <h2>Dein Jahr auf einen Blick</h2>
        </div>
        <span className="example-badge">Beispielübersichten</span>
      </section>

      <div className="summary-grid">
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
            Bücher
          </strong>
          <div className="reading-progress-track">
            <i style={{ width: `${readingGoalStats.bookPercentage}%` }} />
          </div>
          <p>
            {readingBooks.length} aktuell am Lesen
          </p>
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
        <SummaryCard
          icon={BookOpen}
          title="Lesen"
          value="0 Seiten"
          detail="Ein Jahresleseziel kannst du später anlegen."
          page="reading"
          onNavigate={onNavigate}
        />
        <SummaryCard
          icon={Target}
          title="Persönliche Ziele"
          value="0 Ziele"
          detail="Teilziele und Meilensteine folgen später."
          page="goals"
          onNavigate={onNavigate}
        />
        <SummaryCard
          icon={GraduationCap}
          title="Schule"
          value={
            schoolAverage === null
              ? 'Noch keine Noten'
              : schoolAverage.toLocaleString('de-DE')
          }
          detail={`${openHomework.length} Hausaufgaben · ${Math.round(schoolWeekMinutes / 60 * 10) / 10} Std. Lernzeit${nextExam ? ` · Prüfung ${nextExam.date}` : ''}${nextLesson ? ` · ${nextLesson.startTime} Uhr` : ''}`}
          page="school"
          onNavigate={onNavigate}
        />
      </div>

      {taskFormOpen && (
        <TaskForm
          categories={categories}
          onSave={(task) => {
            onSaveTask(task)
            setTaskFormOpen(false)
          }}
          onCreateCategory={onCreateCategory}
          onClose={() => setTaskFormOpen(false)}
        />
      )}

      {sportFormOpen && (
        <SportForm
          categories={sportCategories}
          onSave={(activity) => {
            onSaveSportActivity(activity)
            setSportFormOpen(false)
          }}
          onCreateCategory={onCreateSportCategory}
          onClose={() => setSportFormOpen(false)}
        />
      )}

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
