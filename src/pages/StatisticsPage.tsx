import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { Habit } from '../types/habit'
import type { Task, TaskCategory } from '../types/task'
import type { SportActivity, SportCategory } from '../types/sport'
import type { SchoolData } from '../types/school'
import type { ReadingData } from '../types/reading'
import {
  getPeriodRange,
  habitStatistics,
  readingStatisticsForRange,
  schoolStatistics,
  shiftPeriod,
  sportStatistics,
  taskStatistics,
  type StatisticPeriod,
} from '../lib/statistics'

interface StatisticsPageProps {
  habits: Habit[]
  tasks: Task[]
  taskCategories: TaskCategory[]
  sportActivities: SportActivity[]
  sportCategories: SportCategory[]
  schoolData: SchoolData
  readingData: ReadingData
}

const periodLabels: Record<StatisticPeriod, string> = {
  today: 'Heute',
  week: 'Woche',
  month: 'Monat',
  quarter: 'Quartal',
  year: 'Jahr',
  custom: 'Eigener Zeitraum',
}

export function StatisticsPage({
  habits,
  tasks,
  taskCategories,
  sportActivities,
  sportCategories,
  schoolData,
  readingData,
}: StatisticsPageProps) {
  const [period, setPeriod] = useState<StatisticPeriod>('month')
  const [reference, setReference] = useState(() => new Date())
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')
  const [selectedHabitId, setSelectedHabitId] = useState('')
  const [selectedDay, setSelectedDay] = useState<string>()

  const range = getPeriodRange(
    period,
    reference,
    customStart,
    customEnd,
  )
  const habitStats = useMemo(
    () => habitStatistics(habits, range, reference),
    [habits, range, reference],
  )
  const taskStats = useMemo(
    () => taskStatistics(tasks, taskCategories, range),
    [tasks, taskCategories, range],
  )
  const sportStats = useMemo(
    () => sportStatistics(sportActivities, sportCategories, range),
    [sportActivities, sportCategories, range],
  )
  const schoolStats = useMemo(
    () => schoolStatistics(schoolData, range),
    [schoolData, range],
  )
  const readingStats = useMemo(
    () =>
      readingStatisticsForRange(readingData, range, reference),
    [readingData, range, reference],
  )

  const filteredHeatmap = selectedHabitId
    ? habitStats.heatmap.map((day) => ({
        ...day,
        count: day.completedHabits.includes(
          habits.find((habit) => habit.id === selectedHabitId)?.name ?? '',
        )
          ? 1
          : 0,
      }))
    : habitStats.heatmap
  const selectedHeatmapDay = filteredHeatmap.find(
    (day) => day.date === selectedDay,
  )

  const previousRange = getPeriodRange(
    period,
    shiftPeriod(period, reference, -1),
    customStart,
    customEnd,
  )
  const previousHabits = habitStatistics(habits, previousRange, reference)
  const previousTasks = taskStatistics(tasks, taskCategories, previousRange)
  const previousSport = sportStatistics(
    sportActivities,
    sportCategories,
    previousRange,
  )
  const comparison = [
    {
      label: 'Habit-Erfüllung',
      current: habitStats.average,
      previous: previousHabits.average,
      suffix: '%',
    },
    {
      label: 'Erledigte Aufgaben',
      current: taskStats.completed,
      previous: previousTasks.completed,
      suffix: '',
    },
    {
      label: 'Sporteinheiten',
      current: sportStats.count,
      previous: previousSport.count,
      suffix: '',
    },
  ]

  const habitTrend = habitStats.perHabit.map((item) => ({
    name: item.habit.name,
    value: item.percentage,
  }))
  const taskPriorityData = [
    { name: 'Niedrig', value: taskStats.byPriority.low },
    { name: 'Mittel', value: taskStats.byPriority.medium },
    { name: 'Hoch', value: taskStats.byPriority.high },
  ]
  const schoolDataChart = schoolStats.subjects.map((item) => ({
    name: item.subject.shortName,
    value: item.average ?? 0,
  }))
  const readingDataChart = readingStats.genreCounts.map((item) => ({
    name: item.genre,
    value: item.count,
  }))

  return (
    <div className="page statistics-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Zentrale Auswertung</p>
          <h1>Statistiken</h1>
          <p className="page-subtitle">
            Alle Kennzahlen werden aus deinen gespeicherten Daten berechnet.
          </p>
        </div>
      </header>

      <section className="statistics-controls card">
        <div className="statistics-periods">
          {(Object.keys(periodLabels) as StatisticPeriod[]).map((item) => (
            <button
              key={item}
              type="button"
              className={period === item ? 'active' : ''}
              onClick={() => setPeriod(item)}
            >
              {periodLabels[item]}
            </button>
          ))}
        </div>
        {period === 'custom' && (
          <div className="statistics-custom-range">
            <input
              type="date"
              value={customStart}
              onChange={(event) => setCustomStart(event.target.value)}
            />
            <input
              type="date"
              value={customEnd}
              onChange={(event) => setCustomEnd(event.target.value)}
            />
          </div>
        )}
        <div className="statistics-navigation">
          <button
            type="button"
            onClick={() =>
              setReference((current) => shiftPeriod(period, current, -1))
            }

          >
            ← Vorheriger Zeitraum
          </button>
          <strong>{range.start} bis {range.end}</strong>
          <button
            type="button"
            onClick={() =>
              setReference((current) => shiftPeriod(period, current, 1))
            }
          >
            Nächster Zeitraum →
          </button>
        </div>
      </section>

      <section className="statistics-kpi-grid">
        <Kpi label="Habit-Erfüllung" value={`${habitStats.average}%`} />
        <Kpi label="Erledigte Aufgaben" value={taskStats.completed} />
        <Kpi label="Offene Aufgaben" value={taskStats.open} />
        <Kpi label="Sporteinheiten" value={sportStats.count} />
        <Kpi label="Sportstunden" value={sportStats.hours} />
        <Kpi label="Abgeschlossene Bücher" value={readingStats.completedBooks} />
      </section>

      <section className="statistics-section card">
        <div className="card-heading">
          <div>
            <p className="eyebrow">Habits</p>
            <h2>Erfüllung und Aktivitäts-Heatmap</h2>
          </div>
          <select
            value={selectedHabitId}
            onChange={(event) => setSelectedHabitId(event.target.value)}
          >
            <option value="">Alle Habits</option>
            {habits.filter((habit) => !habit.isArchived).map((habit) => (
              <option key={habit.id} value={habit.id}>{habit.name}</option>
            ))}
          </select>
        </div>
        <div className="heatmap" aria-label="Jährliche Habit-Aktivität">
          {filteredHeatmap.map((day) => (
            <button
              key={day.date}
              type="button"
              title={day.date}
              className={`heatmap-day level-${Math.min(4, day.count)} ${
                day.future ? 'future' : ''
              } ${day.planned ? '' : 'not-planned'}`}
              onClick={() => setSelectedDay(day.date)}
            />
          ))}
        </div>
        {selectedHeatmapDay && (
          <div className="heatmap-detail">
            <strong>{selectedHeatmapDay.date}</strong>
            <span>
              {selectedHeatmapDay.completedHabits.length
                ? selectedHeatmapDay.completedHabits.join(', ')
                : selectedHeatmapDay.future
                  ? 'Zukünftiger Tag'
                  : selectedHeatmapDay.planned
                    ? 'Keine geplante Aktivität erfüllt'
                    : 'Keine geplante Aktivität'}
            </span>
          </div>
        )}
        <div className="statistics-chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={habitTrend}>
              <CartesianGrid vertical={false} stroke="#EBE5F3" />
              <XAxis dataKey="name" />
              <YAxis domain={[0, 100]} />
              <Tooltip />
              <Bar dataKey="value" fill="#AA96C1" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="habit-streak-grid">
          {habitStats.perHabit.map((item) => (
            <article key={item.habit.id} className="card">
              <strong>{item.habit.name}</strong>
              <span>Aktuelle Serie: {item.currentStreak}</span>
              <span>Längste Serie: {item.longestStreak}</span>
            </article>
          ))}
        </div>
      </section>

      <div className="statistics-two-column">
        <section className="statistics-section card">
          <p className="eyebrow">Aufgaben</p>
          <h2>Erledigungsquote {taskStats.quote}%</h2>
          <p>Überfällig: {taskStats.overdue} · Wiederkehrend: {taskStats.recurring.completed}/{taskStats.recurring.scheduled}</p>
          <div className="statistics-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={taskPriorityData}>
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="value" fill="#78668E" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="statistics-section card">
          <p className="eyebrow">Sport</p>
          <h2>{sportStats.mostActive}</h2>
          <p>
            Ø {sportStats.averagePerWeek} Einheiten/Woche · {sportStats.hours} Stunden
          </p>
          <div className="statistics-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sportStats.byCategory.map((item) => ({
                name: item.category.name,
                value: item.count,
              }))}>
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="value" fill="#CDE4F5" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <div className="statistics-two-column">
        <section className="statistics-section card">
          <p className="eyebrow">Schule</p>
          <h2>Fachentwicklung</h2>
          <p>{schoolStats.exams} Prüfung(en) im Zeitraum</p>
          <div className="statistics-chart">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={schoolDataChart}>
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Line dataKey="value" stroke="#78668E" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="statistics-section card">
          <p className="eyebrow">Lesen</p>
          <h2>{readingStats.completedBooks} Bücher · {readingStats.pages} Seiten</h2>
          <p>
            Jahresziel: {readingStats.goalStats.completedBooks} /{' '}
            {readingStats.goalStats.remainingBooks + readingStats.goalStats.completedBooks}
          </p>
          <div className="statistics-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={readingDataChart}>
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="value" fill="#EDD6E1" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <section className="statistics-section card">
        <p className="eyebrow">Monats- und Jahresrückblick</p>
        <h2>Entwicklung zum vorherigen vergleichbaren Zeitraum</h2>
        <div className="comparison-grid">
          {comparison.map((item) => {
            const difference = item.current - item.previous
            return (
              <article key={item.label}>
                <span>{item.label}</span>
                <strong>
                  {item.current}{item.suffix}
                </strong>
                <small>
                  {difference === 0
                    ? 'Unverändert'
                    : `${difference > 0 ? '+' : ''}${difference}${item.suffix}`}
                </small>
              </article>
            )
          })}
        </div>
      </section>
    </div>
  )
}

function Kpi({ label, value }: { label: string; value: string | number }) {
  return (
    <article className="card statistics-kpi">
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  )
}

export default StatisticsPage
