import {corrected,recordDay} from './lib/habitDays'
import { Alerts } from './components/Alerts'
import { FocusDialog } from './components/StudyTimer'
import { Timer } from 'lucide-react'
import { UndoToast } from './components/Recovery'
import { Lookup, Planner, EventForm } from './pages/Planner'
import type { Entry } from './lib/planner'
import type { Action } from './lib/personal'
import { Theme, Setup } from './components/Setup'
import { appStorage } from './lib/storage'
import './design.css'
import './ui.css'
import './components/grid.css'
import { pageFromHash } from './lib/auth/authCallback'
import { lazy, Suspense, useState, useEffect } from 'react'
import { AppLayout, type AppPage } from './components/AppLayout'


import { useAuth } from './lib/auth/useAuth'
import { PersonalContext, usePersonalSpace } from './hooks/useSpace'
import { resolvePage, statisticsArea } from './lib/modules'

import { QuickActions } from './components/QuickActions'
import { TaskForm } from './components/TaskForm'
import { SportForm } from './components/SportForm'
import { HabitForm } from './components/HabitForm'
import './personal.css'

import type { AuthPageMode } from './pages/AuthPage'
import type { Habit } from './types/habit'
import type { Task, TaskCategory } from './types/task'
import type { SportActivity, SportCategory } from './types/sport'
import { toggleTaskOccurrence } from './lib/taskRecurrence'
import { authPages } from './lib/auth/pages'

const Dashboard=lazy(()=>import('./pages/Dashboard').then(m=>({default:m.Dashboard})))
const NotesPage = lazy(() => import('./pages/NotesPage').then(m=>({default:m.NotesPage})))
const NoteEditor = lazy(() => import('./pages/NotesPage').then(m=>({default:m.NoteEditor})))
const AuthPage = lazy(() => import('./pages/AuthPage').then(m=>({default:m.AuthPage})))
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })),
)
const TasksPage=lazy(()=>import('./pages/TasksPage').then(m=>({default:m.TasksPage})))
const TrackerPage=lazy(()=>import('./pages/TrackerPage'))
const HabitsPage=lazy(()=>import('./pages/HabitsPage').then(m=>({default:m.HabitsPage})))
const StatisticsPage = lazy(() => import('./pages/StatisticsPage'))
const SportPage = lazy(() => import('./pages/SportPage'))
const SchoolPage = lazy(() => import('./pages/SchoolPage'))
const ReadingPage = lazy(() => import('./pages/ReadingPage'))

function App() {
  const auth = useAuth()
  const owner = auth.user?.id ?? 'guest'
  if (auth.status === 'loading')
    return <p role="status">Profil wird geladen …</p>
  return <ProfileApp key={owner} owner={owner} />
}
function ProfileApp({ owner }: { owner: string }) {
  const [setup, showSetup] = useState(
    () => !window.location.hash && appStorage.initialize().state === 'missing',
  )
  const personal = usePersonalSpace(owner)
  const [requested, setPage] = useState(() =>
    pageFromHash(window.location.hash),
  )
  const page = resolvePage(requested, personal.space)
  const [calendarYear] = useState(() => new Date().getFullYear())
  const focus = statisticsArea(requested, personal.space)
  useEffect(() => {
    // A note editor can veto navigation by restoring the previous URL.
    let pending: number | undefined
    const sync = () => {
      window.clearTimeout(pending)
      pending = window.setTimeout(() => setPage(pageFromHash(window.location.hash)), 0)
    }
    window.addEventListener('hashchange', sync)
    return () => {
      window.clearTimeout(pending)
      window.removeEventListener('hashchange', sync)
    }
  }, [])
  const [baseHabits, setHabits] = personal.field('habits')
  const habits=baseHabits.map(h=>corrected(h,personal.space))
  const [tasks, setTasks] = personal.field('tasks')
  const [categories, setCategories] = personal.field('taskCategories')
  const [sportActivities, setSportActivities] =
    personal.field('sportActivities')
  const [sportCategories, setSportCategories] =
    personal.field('sportCategories')
  const [schoolData, setSchoolData] = personal.field('school')
  const [readingData, setReadingData] = personal.field('reading')
  const goalYear = readingData.goalYear ?? calendarYear
  const setGoalYear = (year: number) =>
    setReadingData((current) => ({ ...current, goalYear: year }))

  function saveHabit(habit: Habit) {
    setHabits((current) => {
      const exists = current.some((item) => item.id === habit.id)
      return exists
        ? current.map((item) => (item.id === habit.id ? {...habit,entries:item.entries} : item))
        : [...current, habit]
    })
  }

  function toggleEntry(habitId:string,date:string,amount?:number){
    const base=baseHabits.find(h=>h.id===habitId)
    if(base)personal.update(s=>recordDay(s,corrected(base,s),date,amount))
  }

  function archiveHabit(habitId: string) {
    setHabits((current) =>
      current.map((habit) =>
        habit.id === habitId
          ? {
              ...habit,
              isArchived: !habit.isArchived,
              updatedAt: new Date().toISOString(),
            }
          : habit,
      ),
    )
  }

  function deleteHabit(habitId: string) {
    const habit = habits.find((item) => item.id === habitId)
    if (
      habit &&
      window.confirm(
        `Möchtest du "${habit.name}" in den Papierkorb verschieben?`,
      )
    ) {
      setHabits((current) => current.filter((item) => item.id !== habitId))
    }
  }

  function saveTask(task: Task) {
    setTasks((current) => {
      const exists = current.some((item) => item.id === task.id)
      return exists
        ? current.map((item) => (item.id === task.id ? task : item))
        : [...current, task]
    })
  }

  function toggleTask(task: Task, date: string) {
    setTasks((current) =>
      current.map((item) =>
        item.id === task.id ? toggleTaskOccurrence(item, date) : item,
      ),
    )
  }

  function deleteTask(taskId: string) {
    const task = tasks.find((item) => item.id === taskId)
    if (
      task &&
      window.confirm(
        `Möchtest du "${task.title}" in den Papierkorb verschieben?`,
      )
    ) {
      setTasks((current) => current.filter((item) => item.id !== taskId))
    }
  }

  function createCategory(item: TaskCategory) {
    setCategories((current) => [
      ...current.filter((c) => c.id !== item.id),
      item,
    ])
  }

  function saveSportActivity(activity: SportActivity) {
    setSportActivities((current) => {
      const exists = current.some((item) => item.id === activity.id)
      return exists
        ? current.map((item) => (item.id === activity.id ? activity : item))
        : [...current, activity]
    })
  }

  function deleteSportActivity(activityId: string) {
    const activity = sportActivities.find((item) => item.id === activityId)
    if (
      activity &&
      window.confirm(
        'Möchtest du diese Sporteinheit in den Papierkorb verschieben?',
      )
    ) {
      setSportActivities((current) =>
        current.filter((item) => item.id !== activityId),
      )
    }
  }

  function createSportCategory(
    name: string,
    color: string,
    icon: string,
  ): SportCategory {
    const category: SportCategory = {
      id: crypto.randomUUID(),
      name,
      color,
      icon,
      isStandard: false,
    }
    setSportCategories((current) => [...current, category])
    return category
  }

  function navigate(nextPage: AppPage) {
    if (pageFromHash(window.location.hash) !== nextPage)
      window.location.hash = '/' + nextPage

    setPage(nextPage)
  }

  function showStatistics() {
    const route = 'statistics/' + page
    window.location.hash = '/' + route
    setPage(route)
  }

  const data = {
    tasks,
    taskCategories: categories,
    habits,
    sportCategories,
    sportActivities,
    school: schoolData,
    reading: readingData,
  }
  const [editing, open] = useState<Entry>()
  function form(
    action: Action | Entry['kind'],
    close: () => void,
    id?: string,
    date?: string,
  ) {
    switch (action) {
      case 'timer':
        return <FocusDialog close={close} />
      case 'event':
        return (
          <EventForm
            date={date}
            item={personal.space.events?.find((e) => e.id === id)}
            close={close}
          />
        )
      case 'note':
        return (
          <NoteEditor
            initial={personal.space.notes.find((n) => n.id === id)}
            close={close}
          />
        )
      case 'task':
        return (
          <TaskForm
            task={tasks.find((t) => t.id === id)}
            categories={categories}
            onCreateCategory={createCategory}
            onSave={(t) => {
              saveTask(t)
              close()
            }}
            onClose={close}
          />
        )
      case 'training':
        return (
          <SportForm
            activity={sportActivities.find((t) => t.id === id)}
            categories={sportCategories}
            onCreateCategory={createSportCategory}
            onSave={(t) => {
              saveSportActivity(t)
              close()
            }}
            onClose={close}
          />
        )
      case 'habit':
        return (
          <HabitForm
            habit={habits.find((t) => t.id === id)}
            onSave={(t) => {
              saveHabit(t)
              close()
            }}
            onClose={close}
          />
        )
      case 'book':
        return (
          <ReadingPage
            quickId={id}
            quick="book"
            finish={close}
            goalYear={goalYear}
            setGoalYear={setGoalYear}
            data={readingData}
            setData={setReadingData}
            onNavigate={navigate}
          />
        )
      default:
        return (
          <SchoolPage
            quickId={id}
            quick={action}
            finish={close}
            data={schoolData}
            setData={setSchoolData}
            tasks={tasks}
            onSaveTask={saveTask}
            onDeleteTask={deleteTask}
            onToggleTask={toggleTask}
            onNavigate={navigate}
          />
        )
    }
  }
  return (
    <PersonalContext.Provider value={personal}>
      <Theme />
      {setup && page === 'dashboard' ? (
        <Setup
          finish={() => showSetup(false)}
          saveHabit={saveHabit}
          sport={createSportCategory}
          school={schoolData}
          reading={readingData}
          categories={sportCategories}
          setSchool={setSchoolData}
          setReading={setReadingData}
        />
      ) : (
        <AppLayout page={page} onNavigate={navigate}>
          {!page.startsWith('auth-') && (
            <div className="global-tools">
              <button
                className="button secondary"
                aria-label="Fokus öffnen"
                onClick={() => personal.openFocus()}
              >
                <Timer size={18} />
                {personal.space.focus?.running ? 'Läuft' : 'Fokus'}
              </button>
              <Lookup data={data} open={open} />
              <Alerts open={open} focus={() => personal.openFocus()} />
            </div>
          )}
          {personal.focused && (
            <FocusDialog close={() => personal.showFocus(false)} />
          )}
          {page === 'calendar' && <Planner data={data} open={open} />}
          {editing && (
            <Suspense fallback={<p>Lädt …</p>}>
              {form(
                editing.kind,
                () => open(undefined),
                editing.id,
                editing.date,
              )}
            </Suspense>
          )}
          <UndoToast />
          {personal.error && <p role="alert">{personal.error}</p>}
          {page === 'notes' && <Suspense fallback={<p role="status">Notizen werden geladen …</p>}><NotesPage /></Suspense>}
          {page === 'dashboard' && (
            <Suspense fallback={<p role="status">Dashboard wird geladen …</p>}><Dashboard
              goalYear={goalYear}
              habits={habits}
              tasks={tasks}
              categories={categories}
              sportActivities={sportActivities}
              sportCategories={sportCategories}
              schoolData={schoolData}
              readingData={readingData}
              onToggleEntry={toggleEntry}
              onToggleTask={toggleTask}
              onSaveReading={setReadingData}
              onNavigate={navigate}
            /></Suspense>
          )}
          <Suspense fallback={<p role="status">Bereich wird geladen …</p>}>{page==='tracker'&&<TrackerPage/>}{page === 'habits' && (
            <HabitsPage
              habits={habits}
              onSave={saveHabit}
              onToggleEntry={toggleEntry}
              onArchive={archiveHabit}
              onDelete={deleteHabit}
              onNavigate={showStatistics}
            />
          )}
          {page === 'tasks' && (
            <TasksPage
              removeCategory={(id) => {
                if (!tasks.some((t) => t.categoryId === id))
                  setCategories((items) => items.filter((i) => i.id !== id))
              }}
              tasks={tasks}
              categories={categories}
              onSave={saveTask}
              onDelete={deleteTask}
              onToggle={toggleTask}
              onCreateCategory={createCategory}
              onNavigate={showStatistics}
            />
          )}
          </Suspense>{page === 'sport' && (
            <Suspense
              fallback={
                <div className="page">
                  <div className="empty-state">
                    Sportbereich wird geladen...
                  </div>
                </div>
              }
            >
              <SportPage
                setCategories={setSportCategories}
                activities={sportActivities}
                categories={sportCategories}
                onSaveActivity={saveSportActivity}
                onDeleteActivity={deleteSportActivity}
                onCreateCategory={createSportCategory}
                onNavigate={showStatistics}
              />
            </Suspense>
          )}
          {page === 'school' && (
            <Suspense
              fallback={
                <div className="page">
                  <div className="empty-state">
                    Schulbereich wird geladen...
                  </div>
                </div>
              }
            >
              <SchoolPage
                data={schoolData}
                setData={setSchoolData}
                tasks={tasks}
                editHomework={task=>open({kind:'task',area:'school',id:task.id,title:task.title})}
                onSaveTask={saveTask}
                onDeleteTask={deleteTask}
                onToggleTask={toggleTask}
                onNavigate={showStatistics}
              />
            </Suspense>
          )}
          {page === 'reading' && (
            <Suspense
              fallback={
                <div className="page">
                  <div className="empty-state">Lesebereich wird geladen...</div>
                </div>
              }
            >
              <ReadingPage
                goalYear={goalYear}
                setGoalYear={setGoalYear}
                data={readingData}
                setData={setReadingData}
                onNavigate={showStatistics}
              />
            </Suspense>
          )}
          {page === 'statistics' && (
            <Suspense
              fallback={
                <div className="page">
                  <div className="empty-state">
                    Statistiken werden geladen...
                  </div>
                </div>
              }
            >
              <StatisticsPage
                key={focus??"global"} focus={focus}
                habits={habits}
                tasks={tasks}
                taskCategories={categories}
                sportActivities={sportActivities}
                sportCategories={sportCategories}
                schoolData={schoolData}
                readingData={readingData}
              />
            </Suspense>
          )}
          {page === 'settings' && (
            <Suspense fallback={<p>Einstellungen werden geladen …</p>}>
              <SettingsPage onNavigate={navigate} />
            </Suspense>
          )}
          {authPages.includes(page as (typeof authPages)[number]) && (
            <Suspense fallback={<p role="status">Konto wird geladen …</p>}>
            <AuthPage
              key={page}
              mode={page.replace('auth-', '') as AuthPageMode}
              onNavigate={navigate}
            />
            </Suspense>
          )}
          {!authPages.includes(page as (typeof authPages)[number]) && (
            <QuickActions key={page}>
              {(action, close) => form(action, close)}
            </QuickActions>
          )}
        </AppLayout>
      )}
    </PersonalContext.Provider>
  )
}
export default App
