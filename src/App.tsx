import { pageFromHash } from './lib/auth/authCallback'
import { lazy, Suspense, useState } from 'react'
import { AppLayout, type AppPage } from './components/AppLayout'
import { useHabits } from './hooks/useHabits'
import { useTasks } from './hooks/useTasks'
import { useSports } from './hooks/useSports'
import { useSchool } from './hooks/useSchool'
import { useReading } from './hooks/useReading'
import { Dashboard } from './pages/Dashboard'
import { HabitsPage } from './pages/HabitsPage'
import { TasksPage } from './pages/TasksPage'
import { PlaceholderPage } from './pages/PlaceholderPage'
import { SettingsPage } from './pages/SettingsPage'
import { AuthPage, type AuthPageMode } from './pages/AuthPage'
import type { Habit } from './types/habit'
import type { Task, TaskCategory } from './types/task'
import type { SportActivity, SportCategory } from './types/sport'
import { toggleTaskOccurrence } from './lib/taskRecurrence'
import { authPages } from './lib/auth/pages'

const StatisticsPage = lazy(() => import('./pages/StatisticsPage'))
const SportPage = lazy(() => import('./pages/SportPage'))
const SchoolPage = lazy(() => import('./pages/SchoolPage'))
const ReadingPage = lazy(() => import('./pages/ReadingPage'))

function initialPage(): AppPage {
  const value = pageFromHash(window.location.hash)
  const validPages: AppPage[] = [
    'dashboard',
    'school',
    'sport',
    'habits',
    'goals',
    'reading',
    'tasks',
    'statistics',
    'settings',
    ...authPages,
  ]
  return validPages.includes(value as AppPage)
    ? (value as AppPage)
    : 'dashboard'
}

function App() {
  const [calendarYear]=useState(()=>new Date().getFullYear())
  const [focus, setFocus] = useState<string>()
  const [page, setPage] = useState<AppPage>(initialPage)
  const { habits, setHabits } = useHabits()
  const { tasks, setTasks, categories, setCategories } = useTasks()
  const {
    activities: sportActivities,
    setActivities: setSportActivities,
    categories: sportCategories,
    setCategories: setSportCategories,
  } = useSports()
  const { data: schoolData, setData: setSchoolData } = useSchool()
  const { data: readingData, setData: setReadingData } = useReading()

  const goalYear=readingData.goalYear??calendarYear
  const setGoalYear=(year:number)=>setReadingData(current=>({...current,goalYear:year}))

  function saveHabit(habit: Habit) {
    setHabits((current) => {
      const exists = current.some((item) => item.id === habit.id)
      return exists
        ? current.map((item) => (item.id === habit.id ? habit : item))
        : [...current, habit]
    })
  }

  function toggleEntry(habitId: string, date: string) {
    setHabits((current) =>
      current.map((habit) => {
        if (habit.id !== habitId) return habit
        const entries = habit.entries.includes(date)
          ? habit.entries.filter((entry) => entry !== date)
          : [...habit.entries, date]
        return { ...habit, entries, updatedAt: new Date().toISOString() }
      }),
    )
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
      window.confirm(`Möchtest du "${habit.name}" wirklich löschen?`)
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
      window.confirm(`Möchtest du "${task.title}" wirklich löschen?`)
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
      window.confirm('Möchtest du diese Sporteinheit wirklich löschen?')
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
    if (nextPage !== page)
      setFocus(nextPage === 'statistics' ? page : undefined)
    setPage(nextPage)
  }

  return (
    <AppLayout page={page} onNavigate={navigate}>
      {page === 'dashboard' && (
        <Dashboard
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
          onSaveTask={saveTask}
          onCreateCategory={createCategory}
          onSaveSportActivity={saveSportActivity}
          onCreateSportCategory={createSportCategory}
          onSaveReading={setReadingData}
          onNavigate={navigate}
        />
      )}
      {page === 'habits' && (
        <HabitsPage
          habits={habits}
          onSave={saveHabit}
          onToggleEntry={toggleEntry}
          onArchive={archiveHabit}
          onDelete={deleteHabit}
          onNavigate={navigate}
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
          onNavigate={navigate}
        />
      )}
      {page === 'sport' && (
        <Suspense
          fallback={
            <div className="page">
              <div className="empty-state">Sportbereich wird geladen...</div>
            </div>
          }
        >
          <SportPage setCategories={setSportCategories}
            activities={sportActivities}
            categories={sportCategories}
            onSaveActivity={saveSportActivity}
            onDeleteActivity={deleteSportActivity}
            onCreateCategory={createSportCategory}
            onNavigate={navigate}
          />
        </Suspense>
      )}
      {page === 'school' && (
        <Suspense
          fallback={
            <div className="page">
              <div className="empty-state">Schulbereich wird geladen...</div>
            </div>
          }
        >
          <SchoolPage
            data={schoolData}
            setData={setSchoolData}
            tasks={tasks}
            onSaveTask={saveTask}
            onDeleteTask={deleteTask}
            onToggleTask={toggleTask}
            onNavigate={navigate}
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
            onNavigate={navigate}
          />
        </Suspense>
      )}
      {page === 'statistics' && (
        <Suspense
          fallback={
            <div className="page">
              <div className="empty-state">Statistiken werden geladen...</div>
            </div>
          }
        >
          <StatisticsPage
            focus={focus}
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
      {page === 'settings' && <SettingsPage onNavigate={navigate} />}
      {authPages.includes(page as (typeof authPages)[number]) && (
        <AuthPage
          key={page}
          mode={page.replace('auth-', '') as AuthPageMode}
          onNavigate={navigate}
        />
      )}
      {page !== 'dashboard' &&
        page !== 'habits' &&
        page !== 'tasks' &&
        page !== 'sport' &&
        page !== 'school' &&
        page !== 'reading' &&
        page !== 'statistics' &&
        page !== 'settings' &&
        !authPages.includes(page as (typeof authPages)[number]) && (
          <PlaceholderPage page={page} />
        )}
    </AppLayout>
  )
}

export default App
