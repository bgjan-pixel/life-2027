import { themeColor } from '../components/themeColor'
import { PageHeader } from '../components/PageHeader'
import {ModalLayer} from '../components/ModalLayer'
import {useReminder} from '../components/Reminder'
import {alternating,schoolWeek} from '../lib/planner'
import {useSpace} from '../hooks/useSpace'
import { iconInk } from '../lib/iconInk'
import { taskRows } from '../lib/taskSelectors'
import { useClock } from '../hooks/useClock'
import { schoolOverview } from '../lib/schoolOverview'
import { subjects as templates } from '../data/templates'
import { IconPicker, HabitIcon } from '../components/HabitIcon'
import { useState } from 'react'
import { StudyTimer } from '../components/StudyTimer'
import {
  BookOpen,
  CalendarDays,
  Clock,
  GraduationCap,
  Plus,
  Trash2,
  BarChart3,
} from 'lucide-react'
import {
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type {
  Exam,
  GradeEntry,
  Holiday,
  LearningSession,
  SchoolData,
  Subject,
  TimetableEntry,
} from '../types/school'
import type { Task } from '../types/task'
import {
  calculateSubjectAverage,
  daysUntil,
  getNextHoliday,
  learningMinutes,
  startOfWeek,
  targetStatus,
  toDateKey,
  validateGrade,
} from '../lib/schoolCalculations'

type SchoolView =
  | 'overview'
  | 'grades'
  | 'exams'
  | 'homework'
  | 'learning'
  | 'timetable'
  | 'holidays'

interface SchoolPageProps {
  data: SchoolData
  setData: React.Dispatch<React.SetStateAction<SchoolData>>
  tasks: Task[]
  onSaveTask: (task: Task) => void
  onDeleteTask: (taskId: string) => void
  onToggleTask: (task: Task, date: string) => void
  editHomework?: (task:Task)=>void
  quickId?:string
  quick?:'subject'|'timetable'|'holiday'|'exam'|'homework'|'learning'|'grade'|'timer'
  finish?:()=>void
  onNavigate: (page: 'statistics') => void
}

const viewLabels: { id: SchoolView; label: string }[] = [
  { id: 'overview', label: 'Übersicht' },
  { id: 'grades', label: 'Noten' },
  { id: 'exams', label: 'Prüfungen' },
  { id: 'homework', label: 'Hausaufgaben' },
  { id: 'learning', label: 'Lernzeit' },
  { id: 'timetable', label: 'Stundenplan' },
  { id: 'holidays', label: 'Ferien' },
]

const defaultSubject = (): Omit<Subject, 'id' | 'createdAt' | 'updatedAt'> => ({
  name: '',
  shortName: '',
  color: themeColor(),
  icon: 'Book',
  teacher: '',
  target: undefined,
  gradingSystem: 'grades',
  schoolYear: '2026/27',
  term: '1',
  weightingMode: 'equal',
  isArchived: false,
})

const currentDate = new Date()
const currentDateKey = toDateKey(currentDate)
const formToday = toDateKey(new Date())
const examCalendarDays = Array.from(
  {
    length: new Date(
      currentDate.getFullYear(),
      currentDate.getMonth() + 1,
      0,
    ).getDate(),
  },
  (_, index) => index + 1,
)

export function SchoolPage({
  data,
  setData,
  tasks,
  onSaveTask,
  onDeleteTask,
  onToggleTask,
  editHomework,quickId,quick,finish,onNavigate,
}: SchoolPageProps) {
  const [view, setView] = useState<SchoolView>('overview')
  const [form, setForm] = useState<
    | 'subject'
    | 'grade'
    | 'exam'
    | 'learning'
    | 'timetable'
    | 'holiday'
    | 'homework'
    | null
  >(null)
  const [editingId, setEditingId] = useState<string>()
  const {space:profile,openFocus,update}=useSpace()
 const rotating=alternating(profile,data)
 const [weekType, setWeekType] = useState<'A' | 'B'>(()=>schoolWeek(new Date(),profile))
  const [chartSubjectId, setChartSubjectId] = useState(
    data.subjects.find((s) => !s.isArchived)?.id ?? '',
  )
  const [chartTerm, setChartTerm] = useState<'all' | '1' | '2'>('all')
  const [chartYear, setChartYear] = useState('all')
  const clockDate = useClock()
  const today = toDateKey(clockDate)
  const [done, setDone] = useState(false)
  const activeSubjects = data.subjects.filter((subject) => !subject.isArchived)
  const homework = taskRows(
    tasks.filter((t) => t.source === 'school'),
    done ? 'completed' : 'all',
    today,
  )

  function saveSubject(subject: Subject) {
    setData((current) => ({
      ...current,
      subjects: current.subjects.some((item) => item.id === subject.id)
        ? current.subjects.map((item) =>
            item.id === subject.id ? subject : item,
          )
        : [...current.subjects, subject],
    }))
  }

  function saveGrade(grade: GradeEntry) {
    setData((current) => ({
      ...current,
      grades: current.grades.some((item) => item.id === grade.id)
        ? current.grades.map((item) => (item.id === grade.id ? grade : item))
        : [...current.grades, grade],
      exams: grade.examId
        ? current.exams.map((exam) =>
            exam.id === grade.examId
              ? { ...exam, linkedGradeId: grade.id }
              : exam,
          )
        : current.exams,
    }))
  }

  function saveExam(exam: Exam) {
    setData((current) => ({
      ...current,
      exams: current.exams.some((item) => item.id === exam.id)
        ? current.exams.map((item) => (item.id === exam.id ? exam : item))
        : [...current.exams, exam],
    }))
  }

  function saveLearning(session: LearningSession) {
    setData((current) => ({
      ...current,
      learningSessions: [...current.learningSessions, session],
    }))
  }

  function saveTimetable(entry: TimetableEntry) {
    setData((current) => ({
      ...current,
      timetable: [...current.timetable, entry],
    }))
  }

  function saveHoliday(holiday: Holiday) {
    setData((current) => ({
      ...current,
      holidays: [...current.holidays, holiday],
    }))
  }

  function openForm(mode: typeof form, id?: string) {
    setEditingId(id)
    setForm(mode)
  }

  function closeForm() {
    finish?.()
    setForm(null)
    setEditingId(undefined)
  }

  const nextHoliday = getNextHoliday(data.holidays, today)
  const {
    summary,
    grades,
    exams,
    homework: pending,
    plan: todayPlan,
    next,
    clock,
  } = schoolOverview(data, tasks, clockDate, rotating?schoolWeek(clockDate,profile):'weekly')
  const nextExam = exams[0]
  const learningToday = learningMinutes(data.learningSessions, today, today)
  const weekStart = startOfWeek(currentDate)
  const learningWeek = learningMinutes(
    data.learningSessions,
    toDateKey(weekStart),
    currentDateKey,
  )

  const chartSubject = data.subjects.find(
    (subject) => subject.id === chartSubjectId,
  )
  const chartGrades = data.grades.filter(
    (grade) =>
      grade.subjectId === chartSubjectId &&
      (chartTerm === 'all' || grade.term === chartTerm) &&
      (chartYear === 'all' || grade.schoolYear === chartYear),
  )

const needsSubject=quick&&!quickId&&activeSubjects.length===0
 if(!needsSubject&&quick==='timer')return <div className="modal-backdrop"><section className="card note-editor" role="dialog" aria-label="Lerntimer"><button onClick={finish}>Schließen</button><StudyTimer school/></section></div>
 const entryForm=<SchoolForm key={needsSubject?"setup":"entry"} continueAfterSubject={!!needsSubject}
          mode={needsSubject?'subject':quick==='timer'?'subject':quick??form!}
          data={data}
          editingId={quickId??editingId}
          onSaveSubject={saveSubject}
          onSaveGrade={saveGrade}
          onSaveExam={saveExam}
          onSaveLearning={saveLearning}
          onSaveTimetable={saveTimetable}
          onSaveHoliday={saveHoliday}
          onSaveHomework={(task) => onSaveTask(task)}
          onClose={closeForm}
        />
 if(quick)return entryForm
  return (
    <div className="page school-page">
      <PageHeader>
        <div>
          <p className="eyebrow">Schultracker</p>
          <h1>Meine Schule</h1>
          <p className="page-subtitle">
            Noten, Prüfungen, Hausaufgaben und Lernzeit.
          </p>
        </div>
        <button
          type="button"
          className="button primary"
          onClick={() => openForm('subject')}
        >
          <Plus size={18} />
          Fach hinzufügen
        </button>
        <button
          type="button"
          className="button secondary"
          onClick={() => onNavigate('statistics')}
        >
          <BarChart3 size={18} /> Statistiken
        </button>
      </PageHeader>

      <div className="school-tabs">
        {viewLabels.map((item) => (
          <button
            key={item.id}
            type="button"
            className={view === item.id ? 'active' : ''}
            onClick={() => setView(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {view === 'overview' && (
        <>
          <section className="school-overview-grid">
            <OverviewCard
              icon={GraduationCap}
              label="Fachmittel nach System"
              value={summary}
            />
            <OverviewCard
              icon={CalendarDays}
              label="Nächste Prüfung"
              value={
                nextExam
                  ? `${daysUntil(nextExam.date, today)} Tage`
                  : 'Keine Prüfung'
              }
            />
            <OverviewCard
              icon={BookOpen}
              label="Offene Hausaufgaben"
              value={String(pending.length)}
            />
            <OverviewCard
              icon={Clock}
              label="Lernzeit diese Woche"
              value={`${Math.round((learningWeek / 60) * 10) / 10} Std.`}
            />
          </section>

          <div className="school-dashboard-grid">
            <section className="studio">
              <h2>Prüfungen</h2>
              {!exams.length && 'Keine Termine'}
              {exams.slice(0, 5).map((e) => (
                <article key={e.id}>
                  <strong>
                    {e.name} ·{' '}
                    {e.days === 0 ? 'Heute' : 'In ' + e.days + ' Tagen'}
                  </strong>
                  <p>
                    {e.type} · {e.topic}
                  </p>
                  {e.date} {e.time}
                </article>
              ))}
            </section>
            <section className="studio">
              <h2>
                Hausaufgaben · {pending.filter((t) => t.late).length} überfällig
              </h2>
              {!pending.length && 'Alles erledigt'}
              {pending.slice(0, 5).map((t) => (
                <article key={t.id}>
                  <strong>
                    {t.name} · {t.title}
                  </strong>
                  <p>
                    {t.late ? 'Überfällig · ' : ''}
                    {t.due} {t.dueTime} · Priorität{' '}
                    {
                      { low: 'niedrig', medium: 'mittel', high: 'hoch' }[
                        t.priority
                      ]
                    }
                  </p>
                </article>
              ))}
              <button type="button" onClick={() => setView('homework')}>
                Aufgaben öffnen
              </button>
            </section>
          </div>
          <details className="studio">
            <summary>
              Fachnoten und Lernzeiten · heute {learningToday} min
            </summary>
            {grades.map(({ s, value }) => (
              <p key={s.id}>
                {s.name} · {value}{' '}
                {s.gradingSystem === 'points' ? 'Punkte' : 'Note'} · Ziel{' '}
                {s.target ?? '–'}
              </p>
            ))}
            {activeSubjects.map((s) => (
              <p key={s.id}>
                {s.name} ·{' '}
                {learningMinutes(
                  data.learningSessions.filter((l) => l.subjectId === s.id),
                  toDateKey(weekStart),
                  today,
                )}{' '}
                min diese Woche
              </p>
            ))}
          </details>
          <div className="school-dashboard-grid">
            <section className="card school-panel">
              <div className="card-heading">
                <div>
                  <p className="eyebrow">Heute</p>
                  <h2>Stundenplan{rotating?' · Woche '+schoolWeek(clockDate,profile):''}</h2>
                </div>
                <button type="button" onClick={() => setView('timetable')}>
                  Öffnen
                </button>
              </div>
              {todayPlan.map((entry) => {
                const subject = data.subjects.find(
                  (item) => item.id === entry.subjectId,
                )
                return (
                  <div
                    key={entry.id}
                    className="school-plan-row"
                    style={{ borderLeftColor: subject?.color ?? '#D4DDF0' }}
                  >
                    <strong>{subject?.name ?? 'Fach'}</strong>
                    <span>
                      {entry.id === next?.id
                        ? entry.startTime <= clock
                          ? 'Jetzt · '
                          : 'Als Nächstes · '
                        : ''}
                      {entry.exception === 'cancelled'
                        ? 'Entfällt · '
                        : entry.exception === 'changed'
                          ? 'Geändert · '
                          : ''}
                      {entry.startTime}–{entry.endTime}{' '}
                      {entry.teacher ?? subject?.teacher}
                      {entry.room ? ` · Raum ${entry.room}` : ''}
                    </span>
                  </div>
                )
              })}
              {todayPlan.length === 0 && (
                <div className="empty-state">Heute kein Unterricht.</div>
              )}
            </section>

            <section className="card school-panel">
              <div className="card-heading">
                <div>
                  <p className="eyebrow">Ferien</p>
                  <h2>Nächste Schulferien</h2>
                </div>
              </div>
              {nextHoliday ? (
                <div className="holiday-overview">
                  <strong>{nextHoliday.name}</strong>
                  <span>
                    {daysUntil(nextHoliday.startDate, today) <= 0
                      ? 'Aktuell'
                      : `In ${daysUntil(nextHoliday.startDate, today)} Tagen`}
                  </span>
                </div>
              ) : (
                <div className="empty-state">
                  Noch keine Ferien eingetragen.
                </div>
              )}
            </section>
          </div>
        </>
      )}

      {view === 'grades' && (
        <section className="card school-content-card">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Notentracker</p>
              <h2>Noten und Durchschnittswerte</h2>
            </div>
            <button
              type="button"
              className="button primary"
              onClick={() => openForm('grade')}
            >
              <Plus size={17} /> Note
            </button>
          </div>
          <div className="subject-average-grid">
            {activeSubjects.map((subject) => {
              const average = calculateSubjectAverage(subject, data.grades)
              const status = targetStatus(
                average,
                subject.target,
                subject.gradingSystem,
              )
              return (
                <article
                  key={subject.id}
                  className="subject-average-card"
                  style={{ borderTopColor: subject.color }}
                >
                  <strong>
                    <HabitIcon name={subject.icon} /> {subject.name}
                  </strong>
                  <span>
                    {average?.toLocaleString('de-DE') ?? 'Noch keine Noten'}
                  </span>
                  <small>{status}</small>
                  {subject.target !== undefined && (
                    <p>Ziel: {subject.target.toLocaleString('de-DE')}</p>
                  )}
                  <div className="subject-actions">
                    <button
                      type="button"
                      onClick={() => openForm('subject', subject.id)}
                    >
                      Bearbeiten
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setData((current) => ({
                          ...current,
                          subjects: current.subjects.map((item) =>
                            item.id === subject.id
                              ? { ...item, isArchived: true }
                              : item,
                          ),
                        }))
                      }
                    >
                      Archivieren
                    </button>
                    <button
                      type="button"
                      onClick={()=>{
 const linked=[...data.grades,...data.exams,...data.learningSessions,...data.timetable,...tasks].some(row=>row.subjectId===subject.id)||data.timer?.subjectId===subject.id||profile.focus?.subjectId===subject.id||profile.sessions?.some(v=>v.subjectId===subject.id)
 if(linked){window.alert('Mit diesem Fach sind noch Daten verknüpft. Du kannst es archivieren.');return}
 if(window.confirm('Fach endgültig löschen?'))setData(current=>({...current,subjects:current.subjects.filter(v=>v.id!==subject.id)}))
 }}
                    >
                      Löschen
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
          <div className="grade-chart">
            <div className="grade-chart-filters">
              <select
                value={chartSubjectId}
                onChange={(event) => setChartSubjectId(event.target.value)}
              >
                <option value="">Fach wählen</option>
                {activeSubjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name}
                  </option>
                ))}
              </select>
              <select
                value={chartTerm}
                onChange={(event) =>
                  setChartTerm(event.target.value as 'all' | '1' | '2')
                }
              >
                <option value="all">Alle Halbjahre</option>
                <option value="1">1. Halbjahr</option>
                <option value="2">2. Halbjahr</option>
              </select>
              <select
                value={chartYear}
                onChange={(event) => setChartYear(event.target.value)}
              >
                <option value="all">Alle Schuljahre</option>
                {[...new Set(data.grades.map((grade) => grade.schoolYear))].map(
                  (year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ),
                )}
              </select>
            </div>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={[...chartGrades]
                  .sort((a, b) => a.date.localeCompare(b.date))
                  .map((grade) => ({
                    date: grade.date,
                    value: grade.value,
                    topic: grade.topic,
                  }))}
              >
                <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                <YAxis
                  domain={
                    chartSubject?.gradingSystem === 'points' ? [0, 15] : [1, 6]
                  }
                  reversed={chartSubject?.gradingSystem !== 'points'}
                />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke="var(--chart)"
                  strokeWidth={2}
                  dot={{ fill: 'var(--chart)' }}
                />
                {chartSubject?.target !== undefined && (
                  <ReferenceLine
                    y={chartSubject.target}
                    stroke="var(--warning)"
                    strokeDasharray="5 5"
                    label="Ziel"
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="grade-list">
            {[...data.grades]
              .sort((a, b) => b.date.localeCompare(a.date))
              .map((grade) => {
                const subject = data.subjects.find(
                  (item) => item.id === grade.subjectId,
                )
                return (
                  <div key={grade.id}>
                    <strong>{subject?.name ?? 'Fach'}</strong>
                    <span>{grade.value.toLocaleString('de-DE')}</span>
                    <small>
                      {grade.performanceType} · {grade.date}
                      {grade.topic ? ` · ${grade.topic}` : ''}
                    </small>
                    <button
                      type="button"
                      aria-label="Note löschen"
 onClick={()=>{
 if(window.confirm('Note endgültig löschen? Die zugehörige Prüfung bleibt erhalten.'))setData(current=>({...current,grades:current.grades.filter(v=>v.id!==grade.id),exams:current.exams.map(e=>e.linkedGradeId===grade.id?{...e,linkedGradeId:undefined}:e)}))
 }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                )
              })}
          </div>
        </section>
      )}

      {view === 'exams' && (
        <section className="card school-content-card">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Prüfungskalender</p>
              <h2>Anstehende Prüfungen</h2>
            </div>
            <button
              type="button"
              className="button primary"
              onClick={() => openForm('exam')}
            >
              <Plus size={17} /> Prüfung
            </button>
          </div>
          <div className="exam-calendar">
            {examCalendarDays.map((day) => {
              const dateKey = `${currentDate.getFullYear()}-${String(
                currentDate.getMonth() + 1,
              ).padStart(2, '0')}-${String(day).padStart(2, '0')}`
              const exams = data.exams.filter((exam) => exam.date === dateKey)
              return (
                <div key={dateKey} className={exams.length ? 'has-exam' : ''}>
                  <strong>{day}</strong>
                  {exams.map((exam) => (
                    <span key={exam.id}>
                      {data.subjects.find(
                        (subject) => subject.id === exam.subjectId,
                      )?.shortName ?? 'Fach'}
                    </span>
                  ))}
                </div>
              )
            })}
          </div>
          {[...data.exams]
            .filter((exam) => exam.date >= today)
            .sort((a, b) => a.date.localeCompare(b.date))
            .map((exam) => {
              const subject = data.subjects.find(
                (item) => item.id === exam.subjectId,
              )
              return (
                <article key={exam.id} className="school-list-row">
                  <span
                    style={{ backgroundColor: subject?.color ?? '#D4DDF0' }}
                  />
                  <div>
                    <strong>{exam.topic}</strong><button type="button" onClick={()=>openForm('exam',exam.id)}>Prüfung bearbeiten</button>
                    <small>
                      {subject?.name} · {exam.type} · {exam.date}
                      {exam.time ? ` · ${exam.time}` : ''}
                    </small>
                    <p>
                      In {daysUntil(exam.date, today)} Tagen ·{' '}
                      {exam.studyMaterial}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openForm('grade', exam.id)}
                    disabled={!!exam.linkedGradeId} title={exam.linkedGradeId?'Note bereits eingetragen':'Zugehörige Note eintragen'}
                  >
                    <GraduationCap size={18} />
                  </button>
                </article>
              )
            })}
          {data.exams.filter((exam) => exam.date >= today).length === 0 && (
            <div className="empty-state">Keine anstehenden Prüfungen.</div>
          )}
        </section>
      )}

      {view === 'homework' && (
        <section className="card school-content-card">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Gemeinsame Aufgabenquelle</p>
              <h2>Hausaufgaben</h2>
            </div>
            <button
              type="button"
              className="button primary"
              onClick={() => openForm('homework')}
            >
              <Plus size={17} /> Hausaufgabe
            </button>
          </div>
          <div className="school-tabs">
            {[false, true].map((value) => (
              <button
                type="button"
                key={String(value)}
                aria-pressed={done === value}
                className={done === value ? 'active' : ''}
                onClick={() => setDone(value)}
              >
                {value ? 'Erledigt' : 'Offen'}
              </button>
            ))}
          </div>
          {homework.map(({ task, occurrenceDate, completedAt }) => (
            <article className="school-list-row" key={task.id + occurrenceDate}>
              <div>
                <strong>
                  {task.title} ·{' '}
                  {data.subjects.find((s) => s.id === task.subjectId)?.name}
                </strong>
                <p>
                  {!completedAt && occurrenceDate < today
                    ? 'Überfällig · '
                    : ''}
                  Fällig {occurrenceDate} {task.dueTime} · Priorität{' '}
                  {
                    { low: 'niedrig', medium: 'mittel', high: 'hoch' }[
                      task.priority
                    ]
                  }
                </p>
                {completedAt && (
                  <small>
                    Erledigt am{' '}
                    {new Date(completedAt).toLocaleDateString('de-DE')}
                  </small>
                )}
                {task.description && <p>{task.description}</p>}
              </div>
              <button
                type="button"
                className="button secondary"
                onClick={() => onToggleTask(task, occurrenceDate)}
              >
                {completedAt ? 'Wieder öffnen' : 'Erledigen'}
              </button>{!completedAt&&<button className="button secondary" onClick={()=>openFocus(task.id,occurrenceDate)}>Fokus</button>}
              {editHomework&&<button type="button" className="button secondary" onClick={()=>editHomework(task)}>Hausaufgabe bearbeiten</button>}
              <button
                type="button"
                aria-label="Hausaufgabe löschen"
                onClick={() => onDeleteTask(task.id)}
              >
                <Trash2 size={17} />
              </button>
            </article>
          ))}
          {homework.length === 0 && (
            <div className="empty-state">Keine Hausaufgaben vorhanden.</div>
          )}
        </section>
      )}

      {view === 'learning' && (
        <section className="card school-content-card">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Lernzeit-Tracker</p>
              <h2>Heute {learningToday} Minuten</h2>
            </div>
            <button
              type="button"
              className="button primary"
              onClick={() => openForm('learning')}
            >
              <Plus size={17} /> Manuell erfassen
            </button>
          </div>
          <StudyTimer school/>
          <div className="learning-stats">
            <div>
              <strong>{learningMinutes(data.learningSessions)} Min.</strong>
              <span>Gesamt</span>
            </div>
            <div>
              <strong>{data.learningSessions.length}</strong>
              <span>Lerneinheiten</span>
            </div>
          </div>
        </section>
      )}

      {view === 'timetable' && (
        <section className="card school-content-card">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Wochenstundenplan</p>
              <h2>Stundenplan</h2>
              <details className="studio"><summary>Stundenplaneinstellungen</summary>
               <label>Modell<select value={rotating?'alternating':'weekly'} onChange={e=>{
                 const timetableMode=e.target.value==='weekly'?'weekly':'alternating'
                 update(s=>({...s,timetableMode}))
               }}><option value="weekly">Normaler Stundenplan</option><option value="alternating">Zweiwöchiger Stundenplan</option></select></label>
               {rotating?<><p>Die Woche des gewählten Datums ist Woche A. Danach wechseln sich B und A jeden Montag ab.</p>
               <label>Referenzwoche A<input type="date" value={profile.weekAnchor??'2026-01-05'} onChange={e=>{
                 const weekAnchor=e.target.value
                 if(weekAnchor&&update(s=>({...s,weekAnchor})))setWeekType(schoolWeek(clockDate,{...profile,weekAnchor}))
               }}/></label></>:<p>Alle Stunden erscheinen jede Woche. Frühere Zuordnungen bleiben für einen späteren Wechsel gespeichert.</p>}
              </details>
            </div>
            <div>
              {rotating&&<><button
                type="button"
                className={weekType === 'A' ? 'active' : ''}
                onClick={() => setWeekType('A')}
              >
                A-Woche
              </button>
              <button
                type="button"
                className={weekType === 'B' ? 'active' : ''}
                onClick={() => setWeekType('B')}
              >
                B-Woche
              </button></>}
              <button
                type="button"
                className="button primary"
                onClick={() => openForm('timetable')}
              >
                <Plus size={17} /> Stunde
              </button>
            </div>
          </div>
          <div className="timetable-grid">
            {[1, 2, 3, 4, 5, 6, 7].map((weekday) => (
              <div key={weekday}>
                <strong>
                  {
                    [
                      '',
                      'Montag',
                      'Dienstag',
                      'Mittwoch',
                      'Donnerstag',
                      'Freitag',
                      'Samstag',
                      'Sonntag',
                    ][weekday]
                  }
                </strong>
                {data.timetable
                  .filter(
                    (entry) =>
                      entry.weekday === weekday &&
                      (!rotating || entry.week === 'both' || entry.week === weekType),
                  )
                  .map((entry) => {
                    const subject = data.subjects.find(
                      (item) => item.id === entry.subjectId,
                    )
                    return (
                      <span
                        key={entry.id}
                        style={{ backgroundColor: subject?.color, color: subject ? iconInk(subject.color) : undefined }}
                      >
                        {subject?.name} ·{' '}
                        {entry.id === next?.id
                          ? entry.startTime <= clock
                            ? 'Jetzt · '
                            : 'Als Nächstes · '
                          : ''}
                        {entry.exception === 'cancelled'
                          ? 'Entfällt · '
                          : entry.exception === 'changed'
                            ? 'Geändert · '
                            : ''}
                        {entry.startTime}–{entry.endTime}{' '}
                        {entry.teacher ?? subject?.teacher}
                      </span>
                    )
                  })}
              </div>
            ))}
          </div>
        </section>
      )}

      {view === 'holidays' && (
        <section className="card school-content-card">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Ferienkalender</p>
              <h2>Schulfreie Tage</h2>
            </div>
            <button
              type="button"
              className="button primary"
              onClick={() => openForm('holiday')}
            >
              <Plus size={17} /> Ferien hinzufügen
            </button>
          </div>
          {data.holidays
            .sort((a, b) => a.startDate.localeCompare(b.startDate))
            .map((holiday) => (
              <article key={holiday.id} className="school-list-row">
                <CalendarDays size={20} />
                <div>
                  <strong>{holiday.name}</strong>
                  <small>
                    {holiday.startDate} bis {holiday.endDate}
                    {holiday.state ? ` · ${holiday.state}` : ''}
                  </small>
                </div>
              </article>
            ))}
          {data.holidays.length === 0 && (
            <div className="empty-state">
              Keine Ferien eingetragen. Offizielle Termine müssen manuell
              verifiziert werden.
            </div>
          )}
        </section>
      )}

      {form && (
        entryForm
      )}
    </div>
  )
}

function OverviewCard({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof GraduationCap
  label: string
  value: string
}) {
  return (
    <article className="card overview-card">
      <span>
        <Icon size={20} />
      </span>
      <small>{label}</small>
      <strong>{value}</strong>
    </article>
  )
}

function SchoolForm({continueAfterSubject,
  mode,
  data,
  editingId,
  onSaveSubject,
  onSaveGrade,
  onSaveExam,
  onSaveLearning,
  onSaveTimetable,
  onSaveHoliday,
  onSaveHomework,
  onClose,
}: {
  mode:
    | 'subject'
    | 'grade'
    | 'exam'
    | 'learning'
    | 'timetable'
    | 'holiday'
    | 'homework'
  data: SchoolData
  continueAfterSubject?:boolean
  editingId?: string
  onSaveSubject: (subject: Subject) => void
  onSaveGrade: (grade: GradeEntry) => void
  onSaveExam: (exam: Exam) => void
  onSaveLearning: (session: LearningSession) => void
  onSaveTimetable: (entry: TimetableEntry) => void
  onSaveHoliday: (holiday: Holiday) => void
  onSaveHomework: (task: Task) => void
  onClose: () => void
}) {
  const reminder=useReminder(mode==='exam'?'exam':'task',editingId)
  const existingExam=mode==='exam'?data.exams.find(e=>e.id===editingId):undefined
  const today = formToday
  const [query, search] = useState('')
  const [subject, setSubject] = useState(
    data.subjects.find((item) => item.id === editingId) ?? defaultSubject(),
  )
  const linkedExam =
    mode === 'grade'
      ? data.exams.find((exam) => exam.id === editingId)
      : undefined
  const [subjectId, setSubjectId] = useState(
    existingExam?.subjectId??linkedExam?.subjectId ?? data.subjects.find(s=>!s.isArchived)?.id ?? '',
  )
  const [value, setValue] = useState('')
  const [date, setDate] = useState(existingExam?.date??today)
  const [time, setTime] = useState(existingExam?.time??'')
  const [topic, setTopic] = useState(existingExam?.topic??'')
  const [notes, setNotes] = useState(existingExam?.notes??'')
  const [duration, setDuration] = useState('')
  const [title, setTitle] = useState('')
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium')
  const [startTime, setStartTime] = useState('08:00')
  const [endTime, setEndTime] = useState('08:45')
  const [weekday, setWeekday] = useState(1)
  const rotating=alternating(useSpace().space,data)
  const [week, setWeek] = useState<'A' | 'B' | 'both'>('both')
  const [room, setRoom] = useState('')
  const [endDate, setEndDate] = useState(today)
  const [holidayName, setHolidayName] = useState('')
  const [performanceType, setPerformanceType] = useState(existingExam?'Eigene Leistungsart':'Schulaufgabe')
  const [customPerformanceType, setCustomPerformanceType] = useState(existingExam?.type??'')
  const [weight, setWeight] = useState('1')
  const [groupText, setGroupText] = useState(
    (subject as Subject).weightingGroups
      ?.map((item) => `${item.name}:${item.percentage}`)
      .join(', ') ?? '',
  )

  function submit(event: React.FormEvent) {
    event.preventDefault()
    const now = new Date().toISOString()
    if (mode === 'subject') {
      const typed = subject as Subject
      if (
        data.subjects.some(
          (s) =>
            s.id !== editingId &&
            s.name.toLowerCase() === typed.name.trim().toLowerCase() &&
            s.schoolYear === typed.schoolYear &&
            s.term === typed.term,
        ) &&
        !confirm('Dieses Fach existiert bereits. Trotzdem anlegen?')
      )
        return
      onSaveSubject({
        ...typed,
        weightingGroups:
          typed.weightingMode === 'groups'
            ? groupText
                .split(',')
                .map((item) => item.trim())
                .filter(Boolean)
                .map((item) => {
                  const [name, percentage] = item.split(':')
                  return {
                    name: name.trim(),
                    percentage: Number(percentage),
                  }
                })
                .filter(
                  (item) =>
                    item.name && item.percentage > 0 && item.percentage <= 100,
                )
            : undefined,
        id: typed.id ?? crypto.randomUUID(),
        createdAt: typed.createdAt ?? now,
        updatedAt: now,
      })
    } else if (mode === 'grade') {
      const selected = data.subjects.find((item) => item.id === subjectId)
      const numeric = Number(value)
      if (!selected || !validateGrade(numeric, selected.gradingSystem)) {
 window.alert(selected?.gradingSystem==='points'?'Bitte eine Punktzahl von 0 bis 15 eintragen.':'Bitte eine Note von 1 bis 6 eintragen.')
 return
 }
      onSaveGrade({
        id: crypto.randomUUID(),
        subjectId,
        value: numeric,
        date,
        performanceType:
          performanceType === 'Eigene Leistungsart'
            ? customPerformanceType.trim()
            : performanceType,
        weight: Number(weight) || 1,
        topic,
        notes,
        schoolYear: selected.schoolYear,
        term: selected.term,
        examId: linkedExam?.id,
        createdAt: now,
      })
    } else if (mode === 'exam') {
      reminder.save(()=>onSaveExam({
        id: reminder.id,
        subjectId,
        type:
          performanceType === 'Eigene Leistungsart'
            ? customPerformanceType.trim()
            : performanceType,
        date,
        time: time || undefined,
        topic,
        studyMaterial: existingExam?.studyMaterial??notes,
        notes,
        createdAt: existingExam?.createdAt??now,linkedGradeId:existingExam?.linkedGradeId,
      }))
    } else if (mode === 'learning') {
      onSaveLearning({
        id: crypto.randomUUID(),
        subjectId,
        date,
        durationMinutes: Math.max(1, Number(duration)),
        topic,
        notes,
        createdAt: now,
      })
    } else if (mode === 'timetable') {
      onSaveTimetable({
        id: crypto.randomUUID(),
        subjectId,
        weekday,
        startTime,
        endTime,
        room,
        week,
        createdAt: now,
      })
    } else if (mode === 'holiday') {
      onSaveHoliday({
        id: crypto.randomUUID(),
        name: holidayName,
        startDate: date,
        endDate,
        isManual: true,
      })
    } else if (mode === 'homework') {
      reminder.save(()=>onSaveHomework({
        id: reminder.id,
        title,
        description: notes,
        dueDate: date,
        priority,
        source: 'school',
        subjectId,
        recurrence: { type: 'once' },
        completionHistory: [],
        createdAt: now,
        updatedAt: now,
      }))
    }
    if(!continueAfterSubject)onClose()
  }

  return (
    <ModalLayer title="Schule" close={onClose}>
      <section
        className="modal"
                        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal-heading">
          <h2>
            {mode === 'subject'
              ? 'Fach'
              : mode === 'grade'
                ? 'Note'
                : mode === 'exam'
                  ? 'Prüfung'
                  : mode === 'learning'
                    ? 'Lernzeit'
                    : mode === 'timetable'
                      ? 'Unterrichtsstunde'
                      : mode === 'holiday'
                        ? 'Ferien'
                        : 'Hausaufgabe'}
          </h2>
        </div>
        <form onSubmit={submit}>
          {mode === 'subject' && (
            <>
              {!editingId && (
                <details className="studio">
                  <summary>Fach aus Vorlage wählen</summary>
                  <input
                    aria-label="Fach suchen" placeholder="Fach suchen"
                    value={query}
                    onChange={(e) => search(e.target.value)}
                  />
                  <div className="choices">
                    {templates
                      .filter((t) =>
                        t.name.toLowerCase().includes(query.toLowerCase()),
                      )
                      .map((t) => (
                        <button
                          type="button"
                          key={t.name}
                          onClick={() =>
                            setSubject({
                              ...subject,
                              ...t,
                              shortName: t.name.slice(0, 3),
                            })
                          }
                        >
                          <span
                            style={{
                              backgroundColor: t.color,
                              color: iconInk(t.color),
                              padding: 4,
                              borderRadius: 8,
                            }}
                          >
                            <HabitIcon name={t.icon} />
                          </span>
                          {t.name}
                        </button>
                      ))}
                  </div>
                </details>
              )}
              <label>
                Name
                <input
                  value={(subject as Subject).name ?? ''}
                  onChange={(event) =>
                    setSubject({ ...subject, name: event.target.value })
                  }
                  required
                />
              </label>
              <label>
                Kürzel
                <input
                  value={(subject as Subject).shortName ?? ''}
                  onChange={(event) =>
                    setSubject({ ...subject, shortName: event.target.value })
                  }
                  required
                />
              </label>
              <label>
                Farbe
                <input
                  type="color"
                  value={(subject as Subject).color ?? '#D4DDF0'}
                  onChange={(event) =>
                    setSubject({ ...subject, color: event.target.value })
                  }
                />
              </label>
              <label>
                Lehrkraft
                <input
                  value={(subject as Subject).teacher ?? ''}
                  onChange={(event) =>
                    setSubject({ ...subject, teacher: event.target.value })
                  }
                />
              </label>
              <IconPicker
                value={subject.icon}
                color={subject.color}
                onChange={(icon) => setSubject({ ...subject, icon })}
              />
              <label>
                Notenziel
                <input
                  type="number"
                  step="0.01"
                  value={(subject as Subject).target ?? ''}
                  onChange={(event) =>
                    setSubject({
                      ...subject,
                      target: event.target.value
                        ? Number(event.target.value)
                        : undefined,
                    })
                  }
                />
              </label>
              <label>
                Notensystem
                <select
                  value={(subject as Subject).gradingSystem}
                  onChange={(event) =>
                    setSubject({
                      ...subject,
                      gradingSystem: event.target.value as 'grades' | 'points',
                    })
                  }
                >
                  <option value="grades">Schulnoten 1–6</option>
                  <option value="points">Oberstufenpunkte 0–15</option>
                </select>
              </label>
              <label>
                Gewichtung
                <select
                  value={(subject as Subject).weightingMode}
                  onChange={(event) =>
                    setSubject({
                      ...subject,
                      weightingMode: event.target.value as
                        'equal' | 'factor' | 'groups',
                    })
                  }
                >
                  <option value="equal">Gleichgewichtung</option>
                  <option value="factor">Individuelle Faktoren</option>
                  <option value="groups">Prozentuale Gruppen</option>
                </select>
              </label>
              {(subject as Subject).weightingMode === 'groups' && (
                <label>
                  Gruppen (Name:Prozent, ...)
                  <input
                    value={groupText}
                    onChange={(event) => setGroupText(event.target.value)}
                    placeholder="Schriftlich:60, Mündlich:40"
                  />
                </label>
              )}
              <label>
                Schuljahr
                <input
                  value={(subject as Subject).schoolYear}
                  onChange={(event) =>
                    setSubject({ ...subject, schoolYear: event.target.value })
                  }
                />
              </label>
              <label>
                Halbjahr
                <select
                  value={(subject as Subject).term}
                  onChange={(event) =>
                    setSubject({
                      ...subject,
                      term: event.target.value as '1' | '2',
                    })
                  }
                >
                  <option value="1">1. Halbjahr</option>
                  <option value="2">2. Halbjahr</option>
                </select>
              </label>
            </>
          )}

          {mode !== 'subject' && mode !== 'holiday' && (
            <label>
              Fach
              <select
                value={subjectId}
                onChange={(event) => setSubjectId(event.target.value)}
                required
              >
                {data.subjects
                  .filter((item) => !item.isArchived)
                  .map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
              </select>
            </label>
          )}

          {mode === 'grade' && (
            <>
              <label>
                Note/Punkte
                <input
                  type="number"
                  step="0.01"
                  value={value}
                  onChange={(event) => setValue(event.target.value)}
                  required
                />
              </label>
              <label>
                Datum
                <input
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                  required
                />
              </label>
              <label>
                Leistungsart
                <select
                  value={performanceType}
                  onChange={(event) => setPerformanceType(event.target.value)}
                >
                  {[
                    'Schulaufgabe',
                    'Klausur',
                    'Stegreifaufgabe',
                    'Kurzarbeit',
                    'Mündliche Note',
                    'Vokabeltest',
                    'Referat',
                    'Sonstiges',
                    'Eigene Leistungsart',
                  ].map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
              {performanceType === 'Eigene Leistungsart' && (
                <label>
                  Eigene Leistungsart
                  <input
                    value={customPerformanceType}
                    onChange={(event) =>
                      setCustomPerformanceType(event.target.value)
                    }
                    required
                  />
                </label>
              )}
              <label>
                Gewichtung
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={weight}
                  onChange={(event) => setWeight(event.target.value)}
                />
              </label>
              <label>
                Thema
                <input
                  value={topic}
                  onChange={(event) => setTopic(event.target.value)}
                />
              </label>
              <label>
                Notizen
                <textarea
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                />
              </label>
            </>
          )}

          {mode === 'exam' && (
            <>
              <label>
                Prüfungsart
                <select
                  value={performanceType}
                  onChange={(event) => setPerformanceType(event.target.value)}
                >
                  {[
                    'Schulaufgabe',
                    'Klausur',
                    'Stegreifaufgabe',
                    'Kurzarbeit',
                    'Mündliche Note',
                    'Vokabeltest',
                    'Referat',
                    'Sonstiges',
                    'Eigene Leistungsart',
                  ].map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
              {performanceType === 'Eigene Leistungsart' && (
                <label>
                  Eigene Prüfungsart
                  <input
                    value={customPerformanceType}
                    onChange={(event) =>
                      setCustomPerformanceType(event.target.value)
                    }
                    required
                  />
                </label>
              )}
              <label>
                Datum
                <input
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                  required
                />
              </label>
              <label>
                Uhrzeit
                <input
                  type="time"
                  value={time}
                  onChange={(event) => setTime(event.target.value)}
                />
              </label>
              <label>
                Thema
                <input
                  value={topic}
                  onChange={(event) => setTopic(event.target.value)}
                  required
                />
              </label>
              <label>
                Lernstoff
                <textarea
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                />
              </label>
            </>
          )}

          {mode === 'learning' && (
            <>
              <label>
                Datum
                <input
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                  required
                />
              </label>
              <label>
                Dauer in Minuten
                <input
                  type="number"
                  min="1"
                  value={duration}
                  onChange={(event) => setDuration(event.target.value)}
                  required
                />
              </label>
              <label>
                Thema
                <input
                  value={topic}
                  onChange={(event) => setTopic(event.target.value)}
                />
              </label>
              <label>
                Notizen
                <textarea
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                />
              </label>
            </>
          )}

          {mode === 'timetable' && (
            <>
              <label>
                Wochentag
                <select
                  value={weekday}
                  onChange={(event) => setWeekday(Number(event.target.value))}
                >
                  {[1, 2, 3, 4, 5, 6, 7].map((day) => (
                    <option key={day} value={day}>
                      {
                        [
                          '',
                          'Montag',
                          'Dienstag',
                          'Mittwoch',
                          'Donnerstag',
                          'Freitag',
                          'Samstag',
                          'Sonntag',
                        ][day]
                      }
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Von
                <input
                  type="time"
                  value={startTime}
                  onChange={(event) => setStartTime(event.target.value)}
                />
              </label>
              <label>
                Bis
                <input
                  type="time"
                  value={endTime}
                  onChange={(event) => setEndTime(event.target.value)}
                />
              </label>
              <label>
                Raum
                <input
                  value={room}
                  onChange={(event) => setRoom(event.target.value)}
                />
              </label>
              {rotating&&<label>
                Woche
                <select
                  value={week}
                  onChange={(event) =>
                    setWeek(event.target.value as 'A' | 'B' | 'both')
                  }
                >
                  <option value="both">A und B</option>
                  <option value="A">A-Woche</option>
                  <option value="B">B-Woche</option>
                </select>
              </label>}
            </>
          )}

          {mode === 'holiday' && (
            <>
              <label>
                Name
                <input
                  value={holidayName}
                  onChange={(event) => setHolidayName(event.target.value)}
                  required
                />
              </label>
              <label>
                Start
                <input
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                  required
                />
              </label>
              <label>
                Ende
                <input
                  type="date"
                  value={endDate}
                  onChange={(event) => setEndDate(event.target.value)}
                  required
                />
              </label>
            </>
          )}

          {mode === 'homework' && (
            <>
              <label>
                Titel
                <input
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  required
                />
              </label>
              <label>
                Beschreibung
                <textarea
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                />
              </label>
              <label>
                Fällig
                <input
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                  required
                />
              </label>
              <label>
                Priorität
                <select
                  value={priority}
                  onChange={(event) =>
                    setPriority(event.target.value as 'low' | 'medium' | 'high')
                  }
                >
                  <option value="low">Niedrig</option>
                  <option value="medium">Mittel</option>
                  <option value="high">Hoch</option>
                </select>
              </label>
            </>
          )}

          {(mode==='exam'||mode==='homework')&&reminder.control}<div className="modal-actions">
            <button
              type="button"
              className="button secondary"
              onClick={onClose}
            >
              Abbrechen
            </button>
            <button type="submit" className="button primary">
              Speichern
            </button>
          </div>
        </form>
      </section>
    </ModalLayer>
  )
}

export default SchoolPage
