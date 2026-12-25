import { registered } from '../lib/modules'
import { useSpace } from '../hooks/useSpace'
import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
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
  toDateKey,
  type StatisticPeriod,
} from '../lib/statistics'

interface StatisticsPageProps {
  focus?: string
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
  focus,
  habits,
  tasks,
  taskCategories,
  sportActivities,
  sportCategories,
  schoolData,
  readingData,
}: StatisticsPageProps) {
  const hidden = registered(useSpace().space)
    .filter((entry) => !entry.active || !entry.statistics)
    .map((entry) => entry.id)
  const [now] = useState(() => new Date())
  const [period, setPeriod] = useState<StatisticPeriod>('month')
  const [reference, setReference] = useState(() => new Date())
  const [customStart, setCustomStart] = useState(toDateKey(now))
  const [customEnd, setCustomEnd] = useState(toDateKey(now))
  const [selectedHabitId, setSelectedHabitId] = useState('')
  const [selectedDay, setSelectedDay] = useState<string>()

  function selectAll() {
    const dates = [
      toDateKey(now),
      ...(hidden.includes('habits') ? [] : habits).map((h) => h.startDate),
      ...(hidden.includes('tasks') ? [] : tasks).map((t) => t.dueDate),
      ...(hidden.includes('sport') ? [] : sportActivities).map((a) => a.date),
      ...(hidden.includes('school') ? [] : schoolData.grades).map(
        (g) => g.date,
      ),
      ...(hidden.includes('school') ? [] : schoolData.learningSessions).map(
        (l) => l.date,
      ),
      ...(hidden.includes('school') ? [] : schoolData.exams).map((e) => e.date),
      ...(hidden.includes('reading') ? [] : readingData.books).flatMap((b) =>
        b.completionDate ? [b.completionDate] : [],
      ),
    ].sort()
    setCustomStart(dates[0])
    setCustomEnd(dates[dates.length - 1])
    setPeriod('custom')
  }
  const range = useMemo(()=>getPeriodRange(
    period,
    reference,
    customStart && customEnd && customStart <= customEnd
      ? customStart
      : toDateKey(now),
    customStart && customEnd && customStart <= customEnd
      ? customEnd
      : toDateKey(now),
  ),[period,reference,customStart,customEnd,now])
  const habitStats = useMemo(
    () => habitStatistics(habits, range, now),
    [habits, range, now],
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
    () => readingStatisticsForRange(readingData, range, reference),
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

  const previousRange = useMemo(()=>getPeriodRange(
    period,
    shiftPeriod(period, reference, -1),
    customStart && customEnd && customStart <= customEnd
      ? customStart
      : toDateKey(now),
    customStart && customEnd && customStart <= customEnd
      ? customEnd
      : toDateKey(now),
  ),[period,reference,customStart,customEnd,now])
  const previousHabits = useMemo(()=>habitStatistics(habits, previousRange, now),[habits,previousRange,now])
  const previousTasks = useMemo(()=>taskStatistics(tasks, taskCategories, previousRange),[tasks,taskCategories,previousRange])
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
  ].filter(
    (_, i) => !hidden.includes((['habits', 'tasks', 'sport'] as const)[i]),
  )

  const habitTrend = habitStats.perHabit.map((item) => ({
    name: item.habit.name,
    value: item.percentage,
  }))
  const taskPriorityData = [
    { name: 'Niedrig', value: taskStats.byPriority.low },
    { name: 'Mittel', value: taskStats.byPriority.medium },
    { name: 'Hoch', value: taskStats.byPriority.high },
  ]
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
          <button type="button" onClick={selectAll}>
            Gesamter Zeitraum
          </button>
        </div>
        {period === 'custom' && (
          <div className="statistics-custom-range">
            <input
              type="date"
              aria-label="Von"
              max={customEnd}
              value={customStart}
              onChange={(event) => setCustomStart(event.target.value)}
            />
            <input
              type="date"
              aria-label="Bis"
              min={customStart}
              value={customEnd}
              onChange={(event) => setCustomEnd(event.target.value)}
            />
          </div>
        )}
        <div
          className="statistics-navigation"
          data-custom={period === 'custom'}
        >
          <button
            type="button"
            onClick={() =>
              setReference((current) => shiftPeriod(period, current, -1))
            }
          >
            ← Vorheriger Zeitraum
          </button>
          <strong>
            {range.start} bis {range.end}
          </strong>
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

      {period === 'custom' &&
        (!customStart || !customEnd || customStart > customEnd) && (
          <p role="alert">
            Zeitraum ungültig. Bis zur Korrektur wird heute angezeigt.
          </p>
        )}
      <section className="statistics-kpi-grid">
        {!hidden.includes('habits') && (
          <Kpi label="Habit-Erfüllung" value={`${habitStats.average}%`} />
        )}
        {!hidden.includes('tasks') && (
          <Kpi label="Erledigte Aufgaben" value={taskStats.completed} />
        )}
        {!hidden.includes('tasks') && (
          <Kpi label="Offene Aufgaben" value={taskStats.open} />
        )}
        {!hidden.includes('sport') && (
          <Kpi label="Sporteinheiten" value={sportStats.count} />
        )}
        {!hidden.includes('school') && (
          <Kpi
            label="Lernminuten"
            value={schoolStats.learningBySubject.reduce(
              (n, i) => n + i.minutes,
              0,
            )}
          />
        )}
        {!hidden.includes('reading') && (
          <Kpi
            label="Abgeschlossene Bücher"
            value={readingStats.completedBooks}
          />
        )}
      </section>

      {!hidden.includes('habits') && (
        <details className="insight card" open={focus === 'habits'}>
          <summary>
            Habits<span>{habitStats.average + ' %'}</span>
          </summary>
          <section className="statistics-section">
            <Timeline
              dates={filteredHeatmap.flatMap((d) =>
                Array(d.count).fill(d.date),
              )}
              start={range.start}
              end={range.end}
              label="Erledigungen"
            />
            <div className="card-heading">
              <div>
                <h2>Erfüllung und Aktivitäts-Heatmap</h2>
              </div>
              <select
                aria-label="Habit für Heatmap" value={selectedHabitId}
                onChange={(event) => setSelectedHabitId(event.target.value)}
              >
                <option value="">Alle Habits</option>
                {habits
                  .filter((habit) => !habit.isArchived)
                  .map((habit) => (
                    <option key={habit.id} value={habit.id}>
                      {habit.name}
                    </option>
                  ))}
              </select>
            </div>
            <div className="heatmap" aria-label="Habit-Aktivität im Zeitraum">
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
            <Distribution label="Erfüllung (%)" data={habitTrend} />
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
        </details>
      )}

      {!hidden.includes('tasks') && (
        <details className="insight card" open={focus === 'tasks'}>
          <summary>
            Aufgaben<span>{taskStats.quote + ' %'}</span>
          </summary>
          <section className="statistics-section">
            <Timeline
              dates={taskStats.datesDone}
              start={range.start}
              end={range.end}
              label="Erledigte Termine"
            />

            <h2>Erledigungsquote {taskStats.quote}%</h2>
            <p>
              Überfällig: {taskStats.overdue} · Wiederkehrend:{' '}
              {taskStats.recurring.completed}/{taskStats.recurring.scheduled}
            </p>
            <Distribution
              label="Erledigt nach Kategorie"
              data={taskStats.byCategory.map((i) => ({
                name: i.category.name,
                value: i.count,
              }))}
            />
            <Distribution
              label="Erledigt nach Priorität"
              data={taskPriorityData}
            />
          </section>
        </details>
      )}

      {!hidden.includes('sport') && (
        <details className="insight card" open={focus === 'sport'}>
          <summary>
            Sport<span>{sportStats.count + ' Einheiten'}</span>
          </summary>
          <section className="statistics-section">
            <Timeline
              dates={sportActivities.map((a) => a.date)}
              start={range.start}
              end={range.end}
              label="Trainingseinheiten"
            />

            <h2>
              {sportStats.activeDays} aktive Tage · Ø {sportStats.mean ?? '–'}{' '}
              min
            </h2>
            <p>Häufigste Sportart · {sportStats.mostActive}</p>
            <p>
              Ø {sportStats.averagePerWeek} Einheiten/Woche · {sportStats.hours}{' '}
              Stunden
            </p>
            <Distribution
              label="Einheiten je Sportart"
              data={sportStats.byCategory.map((item) => ({
                name: item.category.name,
                value: item.count,
              }))}
            />
          </section>
        </details>
      )}

      {!hidden.includes('school') && (
        <details className="insight card" open={focus === 'school'}>
          <summary>
            Schule<span>{schoolStats.exams + ' Prüfungen'}</span>
          </summary>
          <section className="statistics-section">
            <Timeline
              dates={schoolData.learningSessions.map((l) => l.date)}
              start={range.start}
              end={range.end}
              label="Lerneinheiten"
            />

            <h2>Fachmittel und Lernzeit</h2>
            <p>{schoolStats.exams} Prüfungen im Zeitraum</p>
            {schoolStats.subjects.map(({ subject, average }) => (
              <p key={subject.id}>
                {subject.name} · {average ?? '–'}{' '}
                {subject.gradingSystem === 'points' ? 'Punkte' : 'Note'} · Ziel{' '}
                {subject.target ?? '–'}
              </p>
            ))}
            <Distribution
              label="Lernminuten"
              data={schoolStats.learningBySubject.map((i) => ({
                name: i.subject.shortName,
                value: i.minutes,
              }))}
            />
          </section>
        </details>
      )}

      {!hidden.includes('reading') && (
        <details className="insight card" open={focus === 'reading'}>
          <summary>
            Lesen<span>{readingStats.completedBooks + ' Bücher'}</span>
          </summary>
          <section className="statistics-section">
            <Timeline
              dates={readingStats.dates}
              start={range.start}
              end={range.end}
              label="Buchabschlüsse"
            />

            <h2>
              {readingStats.completedBooks} Bücher · {readingStats.pages} Seiten
            </h2>
            <p>
              Jahresziel {reference.getFullYear()} ·{' '}
              {readingStats.goalStats.completedBooks} /{' '}
              {readingStats.goalStats.remainingBooks +
                readingStats.goalStats.completedBooks}
            </p>
            <p>
              Ø Seiten {readingStats.averagePages ?? '–'} · Ø Bewertung{' '}
              {readingStats.averageRating ?? '–'} · Häufige Autoren{' '}
              {readingStats.authors
                .slice(0, 3)
                .map((a) => a.author)
                .join(', ') || '–'}
            </p>
            <Distribution label="Bewertungen" data={readingStats.ratings} />
            <Distribution label="Bücher je Genre" data={readingDataChart} />
          </section>
        </details>
      )}
      {comparison.length > 0 && period !== 'custom' && (
        <details className="insight card" open={focus === 'comparison'}>
          <summary>
            Vergleich<span>{'Vorperiode'}</span>
          </summary>
          <section className="statistics-section">
            <p className="eyebrow">Monats- und Jahresrückblick</p>
            <h2>Entwicklung zum vorherigen vergleichbaren Zeitraum</h2>
            <div className="comparison-grid">
              {comparison.map((item) => {
                const difference = item.current - item.previous
                return (
                  <article key={item.label}>
                    <span>{item.label}</span>
                    <strong>
                      {item.current}
                      {item.suffix}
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
        </details>
      )}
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

function Timeline({
  dates,
  start,
  end,
  label,
}: {
  dates: string[]
  start: string
  end: string
  label: string
}) {
  const length = (Date.parse(end) - Date.parse(start)) / 86400000 > 60 ? 7 : 10
  const counts = new Map<string, number>()
  for (const date of dates)
    if (date >= start && date <= end) {
      const key = date.slice(0, length)
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
  return (
    <Distribution
      label={label + (length === 7 ? ' · aktive Monate' : ' · aktive Tage')}
      data={[...counts]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([name, value]) => ({ name, value }))}
    />
  )
}
function Distribution({
  label,
  data,
}: {
  label: string
  data: { name: string; value: number }[]
}) {
  return (
    <div>
      <h3>{label}</h3>
      {data.some((d) => d.value > 0) ? (
        <div className="statistics-chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid vertical={false} stroke="#ebe5f3" />
              <XAxis dataKey="name" minTickGap={24} tick={{ fontSize: 11 }} />
              <YAxis
                width={35}
                allowDecimals={false}
                domain={[0, label.includes('%') ? 100 : 'auto']}
              />
              <Tooltip />
              <Bar
                dataKey="value"
                name={label}
                fill="#AA96C1"
                radius={[7, 7, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <p>Keine Werte im Zeitraum.</p>
      )}
    </div>
  )
}
