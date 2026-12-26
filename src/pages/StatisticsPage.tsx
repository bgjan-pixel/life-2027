import { Analytics } from '../components/Analytics'
import {
  comparisonRange,
  calendarPeriod,
  presets,
  resolve,
  valid,
  type Rule,
} from '../lib/analytics'
import { useClock } from '../hooks/useClock'
import { EmptyState } from '../components/EmptyState'
import { Flame, Trophy } from 'lucide-react'
import { PageHeader } from '../components/PageHeader'
import { ChevronLeft, ChevronRight, ChartNoAxesCombined } from 'lucide-react'
import { FocusSummary } from '../components/FocusSummary'
import { HabitRadar } from '../components/HabitRadar'
import { getScheduledDates } from '../lib/taskRecurrence'
import type { Area } from '../lib/personal'
import { modules, registered } from '../lib/modules'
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
  parseDateKey,
  trainingDays,
  quantify,
  schoolMeans,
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
  focus?: Area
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
  const { space } = useSpace()
  const [tab, choose] = useState('Übersicht')
  const area = (
    {
      Sport: 'sport',
      'Schule und Lernen': 'school',
      Lesen: 'reading',
    } as Record<string, string>
  )[tab]
  const hidden = useMemo(
    () =>
      registered(space)
        .filter(
          (entry) =>
            !entry.active ||
            (!!area && entry.id !== area) ||
            (tab === 'Habits und Aufgaben' &&
              !['tasks', 'habits'].includes(entry.id)) ||
            !entry.statistics ||
            (!!focus && focus !== entry.id),
        )
        .map((entry) => entry.id),
    [space, focus, area, tab],
  )
  const now = useClock()
  const today = toDateKey(now)
  const [rule, setRule] = useState<Rule>('month')
  const [period, setPeriod] = useState<StatisticPeriod>('month')
  const [extra, showExtra] = useState(false)
  const [customStart, setCustomStart] = useState(toDateKey(now))
  const [customEnd, setCustomEnd] = useState(toDateKey(now))
  const [selectedHabitId, setSelectedHabitId] = useState('')
  const [selectedDay, setSelectedDay] = useState<string>()

  const [all, setAll] = useState(false)
  const plans = useMemo(
    () =>
      space.hidden.includes('calendar')
        ? []
        : (space.events ?? []).filter((e) => e.training && !e.deletedAt),
    [space],
  )
  function selectAll() {
    setAll(true)
    const dates = [
      toDateKey(now),
      ...(focus
        ? []
        : (space.sessions ?? []).map((s) => toDateKey(new Date(s.finishedAt)))),
      ...(hidden.includes('habits') ? [] : habits).map((h) => h.startDate),
      ...(focus
        ? []
        : (space.trackers ?? []).flatMap((t) => t.entries.map((e) => e.date))),
      ...tasks
        .filter(
          (t) =>
            !hidden.includes('tasks') ||
            (!hidden.includes('school') && t.source === 'school'),
        )
        .flatMap((t) => [
          t.dueDate,
          ...t.completionHistory.map((c) => c.occurrenceDate),
        ]),
      ...(hidden.includes('sport') ? [] : plans).flatMap((e) => [
        e.date,
        e.end,
      ]),
      ...(hidden.includes('sport') ? [] : sportActivities).map((a) => a.date),
      ...(hidden.includes('school') ? [] : schoolData.grades).map(
        (g) => g.date,
      ),
      ...(hidden.includes('school') ? [] : schoolData.learningSessions).map(
        (l) => l.date,
      ),
      ...(hidden.includes('school') ? [] : schoolData.exams).map((e) => e.date),
      ...(hidden.includes('reading') ? [] : readingData.books).flatMap((b) => [
        ...(b.completionDate ? [b.completionDate] : []),
        ...b.progressHistory.map((e) => e.date),
      ]),
    ].sort()
    setCustomStart(dates[0])
    setCustomEnd(dates[dates.length - 1])
    setPeriod('custom')
    setRule('custom')
  }
  function apply(key: Rule, fixed?: { start: string; end: string }) {
    setAll(false)
    setRule(key)
    const p = calendarPeriod(key)
    setPeriod(p)
    const r =
      key === 'custom'
        ? (fixed ?? { start: today, end: today })
        : resolve(key, today)
    setCustomStart(r.start)
    setCustomEnd(r.end)
  }
  const invalid =
    rule === 'custom' && !valid({ start: customStart, end: customEnd })
  const range = useMemo(
    () =>
      invalid
        ? { start: today, end: today }
        : resolve(rule, today, { start: customStart, end: customEnd }),
    [invalid, rule, today, customStart, customEnd],
  )

  function navigate(d: number) {
    if (period === 'custom') {
      apply('custom', resolve('custom', today, range, d))
      return
    }
    const next = shiftPeriod(period, parseDateKey(range.start), d)
    const dest = getPeriodRange(period, next)
    apply('custom', dest)
    setPeriod(period)
  }
  const goalDate = useMemo(() => parseDateKey(range.end), [range.end])
  const planned = useMemo(
    () =>
      hidden.includes('sport')
        ? []
        : plans.flatMap((e) =>
            getScheduledDates(
              { dueDate: e.date, recurrence: { type: e.repeat } },
              range.start,
              range.end,
            ),
          ),
    [plans, range, hidden],
  )
  const homework = useMemo(
    () =>
      taskStatistics(
        tasks.filter((t) => t.source === 'school'),
        [],
        range,
      ),
    [tasks, range],
  )
  const [includeArchived, setIncludeArchived] = useState(false)
  const reportHabits = useMemo(
    () =>
      includeArchived
        ? habits.map((h) => (h.isArchived ? { ...h, isArchived: false } : h))
        : habits,
    [habits, includeArchived],
  )
  const habitStats = useMemo(
    () => habitStatistics(reportHabits, range, now),
    [reportHabits, range, now],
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
    () => readingStatisticsForRange(readingData, range, goalDate),
    [readingData, range, goalDate],
  )

  const filteredHeatmap = useMemo(
    () =>
      selectedHabitId
        ? habitStatistics(
            reportHabits.filter((h) => h.id === selectedHabitId),
            range,
            now,
          ).heatmap
        : habitStats.heatmap,
    [selectedHabitId, reportHabits, range, now, habitStats],
  )
  const selectedHeatmapDay = filteredHeatmap.find(
    (day) => day.date === selectedDay,
  )

  const previousRange = useMemo(
    () =>
      rule === 'custom' && period !== 'custom'
        ? getPeriodRange(
            period,
            shiftPeriod(period, parseDateKey(range.start), -1),
          )
        : comparisonRange(rule, today, range),
    [rule, range, period, today],
  )
  const compare = !focus && period !== 'custom'
  const previousHabits = useMemo(
    () =>
      compare && !hidden.includes('habits')
        ? habitStatistics(reportHabits, previousRange, now).average
        : 0,
    [compare, hidden, reportHabits, previousRange, now],
  )
  const previousTasks = useMemo(
    () =>
      compare && !hidden.includes('tasks')
        ? taskStatistics(tasks, taskCategories, previousRange).completed
        : 0,
    [compare, hidden, tasks, taskCategories, previousRange],
  )
  const previousSport = useMemo(
    () =>
      compare && !hidden.includes('sport')
        ? sportStatistics(sportActivities, sportCategories, previousRange).count
        : 0,
    [compare, hidden, sportActivities, sportCategories, previousRange],
  )
  const previousSchool = useMemo(
    () =>
      compare && !hidden.includes('school')
        ? schoolStatistics(schoolData, previousRange)
        : null,
    [compare, hidden, schoolData, previousRange],
  )
  const previousReading = useMemo(
    () =>
      compare && !hidden.includes('reading')
        ? readingStatisticsForRange(
            readingData,
            previousRange,
            parseDateKey(previousRange.end),
          ).completedBooks
        : 0,
    [compare, hidden, readingData, previousRange],
  )
  const minutes = (stats: typeof schoolStats) =>
    stats.learningBySubject.reduce((n, i) => n + i.minutes, 0)
  const comparison = [
    {
      label: 'Habit-Erfüllung',
      current: habitStats.average,
      previous: previousHabits,
      suffix: '%',
    },
    {
      label: 'Erledigte Aufgaben',
      current: taskStats.completed,
      previous: previousTasks,
      suffix: '',
    },
    {
      label: 'Sporteinheiten',
      current: sportStats.count,
      previous: previousSport,
      suffix: '',
    },
    {
      label: 'Lernzeit',
      current: minutes(schoolStats),
      previous: previousSchool ? minutes(previousSchool) : 0,
      suffix: ' min',
    },
    {
      label: 'Gelesene Bücher',
      current: readingStats.completedBooks,
      previous: previousReading,
      suffix: '',
    },
  ].filter(
    (_, i) =>
      !hidden.includes(
        (['habits', 'tasks', 'sport', 'school', 'reading'] as const)[i],
      ),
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
      <PageHeader>
        <div>
          <p className="eyebrow">
            {focus ? 'Bereichsauswertung' : 'Zentrale Auswertung'}
          </p>
          <h1>
            {focus ? modules[focus].label + ' · Statistiken' : 'Life Analytics'}
          </h1>
          <p className="page-subtitle">
            Alle Kennzahlen werden aus deinen gespeicherten Daten berechnet.
          </p>
        </div>
      </PageHeader>

      <section className="statistics-controls card">
        <div className="la la-row">
          <label>
            Zeitraum
            <select
              aria-label="Zeitraum"
              value={rule}
              onChange={(e) => apply(e.target.value as Rule)}
            >
              {Object.entries(presets).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label>
            Monatswahl
            <input
              type="month"
              value={range.start.slice(0, 7)}
              onChange={(e) => {
                if (e.target.value) {
                  apply(
                    'custom',
                    getPeriodRange(
                      'month',
                      parseDateKey(e.target.value + '-01'),
                    ),
                  )
                  setPeriod('month')
                }
              }}
            />
          </label>
          <label>
            Jahreswahl
            <input
              type="number"
              min={1000}
              max={9999}
              key={range.start.slice(0, 4)}
              defaultValue={range.start.slice(0, 4)}
              onChange={(e) => {
                if (/^[1-9]\d{3}$/.test(e.target.value)) {
                  apply(
                    'custom',
                    getPeriodRange(
                      'year',
                      new Date(Number(e.target.value), 0, 1),
                    ),
                  )
                  setPeriod('year')
                }
              }}
            />
          </label>
        </div>
        <div className="statistics-periods">
          {(Object.keys(periodLabels) as StatisticPeriod[]).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={!all && rule === item}
              className={!all && rule === item ? 'active' : ''}
              onClick={() => {
                apply(item)
              }}
            >
              {periodLabels[item]}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={all}
            className={all ? 'active' : ''}
            onClick={selectAll}
          >
            Gesamter Zeitraum
          </button>
        </div>
        {!all && rule === 'custom' && (
          <div className="statistics-custom-range">
            <input
              type="date"
              aria-label="Von"
              max={customEnd}
              value={customStart}
              onChange={(event) => {
                setPeriod('custom')
                setCustomStart(event.target.value)
              }}
            />
            <input
              type="date"
              aria-label="Bis"
              min={customStart}
              value={customEnd}
              onChange={(event) => {
                setPeriod('custom')
                setCustomEnd(event.target.value)
              }}
            />
          </div>
        )}
        <div className="statistics-navigation" data-custom={false}>
          <button
            type="button"
            aria-label="Vorheriger Zeitraum"
            onClick={() => navigate(-1)}
          >
            <ChevronLeft size={19} />
          </button>
          <strong aria-live="polite">
            {new Intl.DateTimeFormat('de-DE', {
              dateStyle: 'medium',
            }).formatRange(parseDateKey(range.start), goalDate)}
          </strong>
          <button
            type="button"
            aria-label="Nächster Zeitraum"
            onClick={() => navigate(1)}
          >
            <ChevronRight size={19} />
          </button>
        </div>
      </section>

      {invalid && (
        <p role="alert">
          Zeitraum ungültig oder länger als 3660 Tage. Bis zur Korrektur wird
          heute angezeigt.
        </p>
      )}
      {!focus && (
        <div hidden={invalid}>
          <Analytics {...{ rule, range, apply, tab, choose }} />
        </div>
      )}
      {(!!focus || !['Vergleiche', 'Tracker', 'Daily Score'].includes(tab)) && (
        <>
          {!focus && (
            <button
              className="button secondary"
              aria-expanded={extra}
              onClick={() => showExtra(!extra)}
            >
              Weitere Bereichskennzahlen
            </button>
          )}
          <section className="statistics-kpi-grid" hidden={!focus && !extra}>
            {!hidden.includes('habits') && (
              <Kpi
                area="habits"
                label="Habit-Erfüllung"
                value={habitStats.average + ' %'}
                hint="Erfüllungsquote"
              />
            )}
            {!hidden.includes('tasks') && (
              <>
                <Kpi
                  area="tasks"
                  label="Erledigte Aufgaben"
                  value={taskStats.completed}
                  hint={taskStats.quote + ' % abgeschlossen'}
                />
                <Kpi
                  area="tasks"
                  label="Offene Aufgaben"
                  value={taskStats.open}
                  hint={taskStats.overdue + ' überfällig'}
                />
              </>
            )}
            {!hidden.includes('sport') && (
              <Kpi
                area="sport"
                label="Sporteinheiten"
                value={sportStats.count}
                hint="Absolvierte Trainings"
              />
            )}
            {!hidden.includes('school') && (
              <Kpi
                area="school"
                label="Lernzeit"
                value={minutes(schoolStats) + ' min'}
                hint="Erfasste Lernzeit"
              />
            )}
            {!hidden.includes('reading') && (
              <Kpi
                area="reading"
                label="Gelesene Bücher"
                value={readingStats.completedBooks}
                hint="Abgeschlossene Bücher"
              />
            )}
            {focus === 'tasks' && (
              <Kpi
                area={focus}
                label="Erfüllungsquote"
                value={taskStats.quote + ' %'}
                hint="Alle Fälligkeiten"
              />
            )}
            {focus === 'sport' && (
              <>
                <Kpi
                  area={focus}
                  label="Trainingsdauer"
                  value={sportStats.minutes + ' min'}
                  hint="Gesamtdauer"
                />
                <Kpi
                  area={focus}
                  label="Geplante Trainings"
                  value={planned.length}
                  hint="Kalendertermine"
                />
              </>
            )}
            {focus === 'reading' && (
              <>
                <Kpi
                  area={focus}
                  label="Seiten"
                  value={readingStats.pages}
                  hint="Abgeschlossene Bücher"
                />
                <Kpi
                  area={focus}
                  label="Ø Bewertung"
                  value={readingStats.averageRating ?? '–'}
                  hint="Von fünf Sternen"
                />
              </>
            )}
            {focus === 'habits' && (
              <Kpi
                area={focus}
                label="Habits"
                value={habitStats.perHabit.length}
                hint="In der Auswertung"
              />
            )}
            {focus === 'school' && (
              <>
                <Kpi
                  area={focus}
                  label="Hausaufgaben"
                  value={homework.completed}
                  hint={homework.open + ' offen'}
                />
                <Kpi
                  area={focus}
                  label="Prüfungen"
                  value={schoolStats.exams}
                  hint="Im Zeitraum"
                />
              </>
            )}
          </section>
          <h2 className="analysis-title">
            {comparison.length || (!focus && space.sessions?.length)
              ? 'Detaillierte Auswertung'
              : 'Keine aktiven Bereiche zur Auswertung'}
          </h2>
          {!hidden.includes('habits') && (
            <details
              className="insight card"
              open={(focus ?? area) === 'habits'}
            >
              <summary>
                <modules.habits.icon size={20} /> Habits
                <span>{habitStats.average + ' %'}</span>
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
                    {habits.some((h) => h.isArchived) && (
                      <label>
                        <input
                          type="checkbox"
                          checked={includeArchived}
                          onChange={(event) => {
                            setIncludeArchived(event.target.checked)
                            setSelectedHabitId('')
                          }}
                        />{' '}
                        Archivierte Habits einbeziehen
                      </label>
                    )}
                  </div>
                  <select
                    aria-label="Habit für Heatmap"
                    value={selectedHabitId}
                    onChange={(event) => setSelectedHabitId(event.target.value)}
                  >
                    <option value="">Alle Habits</option>
                    {habits
                      .filter((habit) => includeArchived || !habit.isArchived)
                      .map((habit) => (
                        <option key={habit.id} value={habit.id}>
                          {habit.name}
                        </option>
                      ))}
                  </select>
                </div>
                <div
                  className="heatmap"
                  aria-label="Habit-Aktivität im Zeitraum"
                >
                  {filteredHeatmap.map((day) => (
                    <button
                      key={day.date}
                      type="button"
                      title={
                        day.date +
                        ' · ' +
                        (day.future
                          ? 'Zukünftiger Tag'
                          : day.count +
                            ' erledigt' +
                            (!day.planned ? ' · nicht geplant' : ''))
                      }
                      aria-pressed={selectedDay === day.date}
                      className={`heatmap-day level-${Math.min(4, day.count)} ${
                        day.future ? 'future' : ''
                      } ${day.planned ? '' : 'not-planned'}`}
                      onClick={() => setSelectedDay(day.date)}
                    />
                  ))}
                </div>
                <div className="heat-key">
                  {['0', '1', '2', '3', '4+', 'Zukunft'].map((v, i) => (
                    <span key={v}>
                      <i
                        className={
                          'heatmap-day ' + (i === 5 ? 'future' : 'level-' + i)
                        }
                      />
                      {v}
                    </span>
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
                {habitStats.perHabit.length > 0 && (
                  <HabitRadar data={habitStats.perHabit} />
                )}
                <Distribution label="Erfüllung (%)" data={habitTrend} />
                <div className="habit-streak-grid">
                  {habitStats.perHabit.map((item) => (
                    <article key={item.habit.id} className="card">
                      <strong>{item.habit.name}</strong>
                      <span>
                        <Flame size={18} /> Aktuelle Serie{' '}
                        <b>{item.currentStreak}</b>
                      </span>
                      <span>
                        <Trophy size={18} /> Längste Serie{' '}
                        <b>{item.longestStreak}</b>
                      </span>
                    </article>
                  ))}
                </div>
              </section>
            </details>
          )}

          {!hidden.includes('tasks') && (
            <details
              className="insight card"
              open={(focus ?? area) === 'tasks'}
            >
              <summary>
                <modules.tasks.icon size={20} /> Aufgaben
                <span>{taskStats.quote + ' %'}</span>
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
                  {taskStats.recurring.completed}/
                  {taskStats.recurring.scheduled}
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
            <details
              className="insight card"
              open={(focus ?? area) === 'sport'}
            >
              <summary>
                <modules.sport.icon size={20} /> Sport
                <span>
                  {quantify(sportStats.count, 'Einheit', 'Einheiten')}
                </span>
              </summary>
              <section className="statistics-section">
                <Timeline
                  dates={sportActivities.map((a) => a.date)}
                  start={range.start}
                  end={range.end}
                  label="Trainingseinheiten"
                />

                <h2>
                  {quantify(
                    sportStats.activeDays,
                    'aktiver Tag',
                    'aktive Tage',
                  )}{' '}
                  · Ø {sportStats.mean ?? '–'} min
                </h2>
                <h3>Trainingskalender</h3>
                <div className="training-days">
                  {trainingDays(
                    sportActivities.map((a) => a.date),
                    planned,
                    range,
                  ).map((day) => (
                    <div key={day.date}>
                      <strong>
                        {parseDateKey(day.date).toLocaleDateString('de-DE')}
                      </strong>{' '}
                      · {day.completed} absolviert · {day.planned} geplant
                    </div>
                  ))}
                </div>
                <p>Häufigste Sportart · {sportStats.mostActive}</p>
                <p>
                  Ø{' '}
                  {quantify(sportStats.averagePerWeek, 'Einheit', 'Einheiten')}
                  /Woche · {quantify(sportStats.hours, 'Stunde', 'Stunden')}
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
            <details
              className="insight card"
              open={(focus ?? area) === 'school'}
            >
              <summary>
                <modules.school.icon size={20} /> Schule
                <span>
                  {quantify(schoolStats.exams, 'Prüfung', 'Prüfungen')}
                </span>
              </summary>
              <section className="statistics-section">
                <Timeline
                  dates={schoolData.learningSessions.map((l) => l.date)}
                  start={range.start}
                  end={range.end}
                  label="Lerneinheiten"
                />

                <h2>Fachmittel und Lernzeit</h2>
                <p>
                  Hausaufgaben · {homework.completed} erledigt · {homework.open}{' '}
                  offen
                </p>
                {schoolMeans(schoolStats.subjects).map(({ system, mean }) => (
                  <p key={system}>
                    Ø Fachmittel · {system === 'points' ? 'Punkte' : 'Noten'} ·{' '}
                    {mean.toLocaleString('de-DE', { maximumFractionDigits: 2 })}
                  </p>
                ))}
                <p>
                  {quantify(schoolStats.exams, 'Prüfung', 'Prüfungen')} im
                  Zeitraum
                </p>
                {schoolStats.subjects.map(
                  ({ subject, average, targetStatus, history }) => (
                    <p key={subject.id}>
                      {subject.name} · {average ?? '–'}{' '}
                      {subject.gradingSystem === 'points'
                        ? average === 1
                          ? 'Punkt'
                          : 'Punkte'
                        : 'Note'}{' '}
                      · Ziel {subject.target ?? '–'} · {targetStatus}
                      {history.length > 0 && (
                        <small className="grade-trend">
                          Verlauf ·{' '}
                          {history
                            .map(
                              (g) =>
                                parseDateKey(g.date).toLocaleDateString(
                                  'de-DE',
                                ) +
                                ' (' +
                                g.value +
                                ')',
                            )
                            .join(' → ')}
                        </small>
                      )}
                    </p>
                  ),
                )}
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
            <details
              className="insight card"
              open={(focus ?? area) === 'reading'}
            >
              <summary>
                <modules.reading.icon size={20} /> Lesen
                <span>
                  {quantify(readingStats.completedBooks, 'Buch', 'Bücher')}
                </span>
              </summary>
              <section className="statistics-section">
                <Timeline
                  dates={readingStats.dates}
                  start={range.start}
                  end={range.end}
                  label="Buchabschlüsse"
                />

                <h2>
                  {quantify(readingStats.completedBooks, 'Buch', 'Bücher')} ·{' '}
                  {quantify(readingStats.pages, 'Seite', 'Seiten')}
                </h2>
                <p>
                  Jahresziel {goalDate.getFullYear()} ·{' '}
                  {readingStats.goalStats.completedBooks} /{' '}
                  {readingStats.goalBooks}
                </p>
                <p>
                  Ø Seiten {readingStats.averagePages ?? '–'} · Ø Bewertung{' '}
                  {readingStats.averageRating ?? '–'} · Häufige Autoren{' '}
                  {readingStats.authors
                    .slice(0, 3)
                    .map((a) => a.author)
                    .join(', ') || '–'}
                </p>
                <p>
                  Ø Lesedauer ·{' '}
                  {readingStats.averageDurationDays === null
                    ? '–'
                    : quantify(readingStats.averageDurationDays, 'Tag', 'Tage')}
                </p>
                <h3>
                  Kalenderübersicht zum {goalDate.toLocaleDateString('de-DE')}
                </h3>
                {(
                  [
                    [
                      'Woche',
                      readingStats.calendar.weekBooks,
                      readingStats.calendar.weekPages,
                    ],
                    [
                      'Monat',
                      readingStats.calendar.monthBooks,
                      readingStats.calendar.monthPages,
                    ],
                    [
                      'Jahr',
                      readingStats.calendar.yearBooks,
                      readingStats.calendar.yearPages,
                    ],
                  ] as const
                ).map(([label, books, pages]) => (
                  <p key={label}>
                    {label} · {quantify(books, 'Buch', 'Bücher')} ·{' '}
                    {quantify(pages, 'Seite', 'Seiten')}
                  </p>
                ))}
                <Distribution
                  label={'Abschlüsse nach Monat · ' + goalDate.getFullYear()}
                  data={readingStats.calendar.monthlyBooks.map((i) => ({
                    name: i.label,
                    value: i.count,
                  }))}
                />
                <Distribution
                  label={'Seiten nach Monat · ' + goalDate.getFullYear()}
                  data={readingStats.calendar.monthlyPages.map((i) => ({
                    name: i.label,
                    value: i.pages,
                  }))}
                />
                <Distribution label="Bewertungen" data={readingStats.ratings} />
                <Distribution label="Bücher je Genre" data={readingDataChart} />
              </section>
            </details>
          )}
          {!focus && !!space.sessions?.length && <FocusSummary range={range} />}
          {compare && comparison.length > 0 && (
            <details className="insight card">
              <summary>
                <ChartNoAxesCombined size={20} /> Vergleich
                <span>{'Vorperiode'}</span>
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
        </>
      )}
    </div>
  )
}

function Kpi({
  area,
  label,
  value,
  hint,
}: {
  area: Area
  label: string
  value: string | number
  hint: string
}) {
  const Icon = modules[area].icon
  return (
    <article className="card statistics-kpi" data-area={area}>
      <Icon size={21} aria-hidden="true" />
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{hint}</small>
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
              <CartesianGrid vertical={false} stroke="var(--grid)" />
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
                fill="var(--chart)"
                radius={[7, 7, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <EmptyState
          kind="statistics"
          title="Keine Aktivitäten im Zeitraum"
          hint="Wähle einen anderen Zeitraum oder erfasse neue Aktivitäten."
        />
      )}
    </div>
  )
}
