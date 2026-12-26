import { MoreActions } from '../components/MoreActions'
import { EmptyState } from '../components/EmptyState'
import { PageHeader } from '../components/PageHeader'
import { SportManager } from '../components/SportManager'
import { iconInk } from '../lib/iconInk'
import { useState } from 'react'
import { BarChart3, Plus, Pencil, Trash2 } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { SportForm } from '../components/SportForm'
import { SportCalendar } from '../components/SportCalendar'
import { SportIcon } from '../components/SportIcon'
import {
  calculateSportStats,
  getPeriodRange,
  parseDateKey,
} from '../lib/sportStats'
import type { SportActivity, SportCategory, SportPeriod } from '../types/sport'

interface SportPageProps {
  setCategories: (next: SportCategory[]) => void
  activities: SportActivity[]
  categories: SportCategory[]
  onSaveActivity: (activity: SportActivity) => void
  onDeleteActivity: (activityId: string) => void
  onCreateCategory: (name: string, color: string, icon: string) => SportCategory
  onNavigate: (page: 'statistics') => void
}

const referenceDate = new Date()

export function SportPage({
  setCategories,
  activities,
  categories,
  onSaveActivity,
  onDeleteActivity,
  onCreateCategory,
  onNavigate,
}: SportPageProps) {
  const [period, setPeriod] = useState<SportPeriod>('year')
  const [editing, setEditing] = useState<SportActivity>()
  const [formOpen, setFormOpen] = useState(false)
  const [initialDate, setInitialDate] = useState<string>()
  const [filter, choose] = useState('')
  const visible = filter
    ? activities.filter((a) => a.categoryId === filter)
    : activities
  const range = getPeriodRange(period, referenceDate)
  const stats = calculateSportStats(
    visible,
    categories.filter((c) => !filter || c.id === filter),
    range.start,
    range.end,
  )
  const recent = [...visible]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 8)

  function openForm(activity?: SportActivity, date?: string) {
    setEditing(activity)
    setInitialDate(date)
    setFormOpen(true)
  }

  function save(activity: SportActivity) {
    onSaveActivity(activity)
    setFormOpen(false)
    setEditing(undefined)
    setInitialDate(undefined)
  }

  return (
    <div className="page">
      <PageHeader>
        <div>
          <p className="eyebrow">Sport & Aktivität</p>
          <h1>Mein Sport</h1>
          <p className="page-subtitle">
            Einheiten, Dauer und Verteilung auf einen Blick.
          </p>
        </div>
        <button
          type="button"
          className="button primary"
          onClick={() => openForm()}
        >
          <Plus size={18} />
          Einheit hinzufügen
        </button>
        <button
          type="button"
          className="button secondary"
          onClick={() => onNavigate('statistics')}
        >
          <BarChart3 size={18} /> Statistiken
        </button>
      </PageHeader>
      {!!categories.length && (
        <div className="task-tools">
          <select
            aria-label="Sportart filtern"
            value={filter}
            onChange={(e) => choose(e.target.value)}
          >
            <option value="">Alle Sportarten</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
                {c.archived ? ' · Archiv' : ''}
              </option>
            ))}
          </select>
          <SportManager
            items={categories}
            activities={activities}
            save={(next) => {
              if (!next.some((c) => c.id === filter)) choose('')
              setCategories(next)
            }}
          />
        </div>
      )}

      <div className="sport-period-tabs">
        {(['week', 'month', 'year'] as SportPeriod[]).map((item) => (
          <button
            key={item}
            type="button"
            className={period === item ? 'active' : ''}
            onClick={() => setPeriod(item)}
          >
            {item === 'week'
              ? 'Diese Woche'
              : item === 'month'
                ? 'Dieser Monat'
                : 'Dieses Jahr'}
          </button>
        ))}
      </div>

      <section className="sport-summary-grid">
        <div className="card sport-stat-card">
          <span>Gesamteinheiten</span>
          <strong>{stats.totalActivities}</strong>
          <small>Im gewählten Zeitraum</small>
        </div>
        <div className="card sport-stat-card">
          <span>Erfasste Sportstunden</span>
          <strong>{stats.totalHours}</strong>
          <small>Einheiten ohne Dauer zählen nicht</small>
        </div>
      </section>

      <section className="sport-category-grid">
        {stats.byCategory.map(({ category, count, durationMinutes }) => (
          <article
            key={category.id}
            className="card sport-category-card"
            style={{ borderTopColor: category.color }}
          >
            <span
              className="sport-category-icon"
              style={{
                backgroundColor: category.color,
                color: iconInk(category.color),
              }}
            >
              <SportIcon name={category.icon} />
            </span>
            <div>
              <strong>{category.name}</strong>
              <span>{count} Einheit(en)</span>
              <small>
                {durationMinutes
                  ? `${Math.round((durationMinutes / 60) * 10) / 10} Std.`
                  : 'Keine Dauer erfasst'}
              </small>
            </div>
          </article>
        ))}
      </section>

      <details className="insight card">
        <summary>Sportarten und Monatsverlauf</summary>
        <div className="sport-chart-grid">
          <section className="card sport-chart-card">
            <div className="card-heading">
              <div>
                <p className="eyebrow">Verteilung</p>
                <h2>Sportarten</h2>
              </div>
            </div>
            {stats.totalActivities > 0 ? (
              <div className="sport-pie-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={stats.byCategory}
                      dataKey="count"
                      nameKey="category.name"
                      innerRadius="58%"
                      outerRadius="82%"
                      paddingAngle={3}
                    >
                      {stats.byCategory.map((item) => (
                        <Cell
                          key={item.category.id}
                          fill={item.category.color}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => [`${value} Einheit(en)`, 'Anzahl']}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="empty-state">
                Noch keine Einheiten im Zeitraum.
              </div>
            )}
          </section>

          <section className="card sport-chart-card">
            <div className="card-heading">
              <div>
                <p className="eyebrow">Monatsverlauf</p>
                <h2>Einheiten pro Monat</h2>
              </div>
            </div>
            <div className="sport-bar-chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.monthly}>
                  <CartesianGrid vertical={false} stroke="var(--grid)" />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: 'var(--axis)', fontSize: 11 }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: 'var(--axis)', fontSize: 11 }}
                  />
                  <Tooltip />
                  <Bar dataKey="count" fill="var(--chart)" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>
      </details>
      <SportCalendar
        activities={visible}
        categories={categories}
        onAdd={(date) => openForm(undefined, date)}
        onEdit={(activity) => openForm(activity)}
      />

      <section className="sport-recent-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Zuletzt</p>
            <h2>Aktuelle Sporteinheiten</h2>
          </div>
        </div>
        <div className="sport-recent-list">
          {recent.map((activity) => {
            const category = categories.find(
              (item) => item.id === activity.categoryId,
            )
            return (
              <article key={activity.id} className="card sport-recent-card">
                <span
                  className="sport-category-icon"
                  style={{
                    backgroundColor: category?.color ?? '#DADADA',
                    color: iconInk(category?.color ?? '#DADADA'),
                  }}
                >
                  <SportIcon name={category?.icon ?? 'Sparkles'} />
                </span>
                <div>
                  <strong>{category?.name ?? 'Sport'}</strong>
                  <small>
                    {new Intl.DateTimeFormat('de-DE', {
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric',
                    }).format(parseDateKey(activity.date))}
                    {activity.durationMinutes
                      ? ` · ${activity.durationMinutes} Minuten`
                      : ' · Keine Dauer'}
                  </small>
                  {activity.notes && <p>{activity.notes}</p>}
                </div>
                <div className="sport-recent-actions"><MoreActions name={category?.name??'Sport'}>
                  <button type="button" onClick={() => openForm(activity)}>
                    <Pencil size={17} /> Bearbeiten
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteActivity(activity.id)}
                  >
                    <Trash2 size={17} /> Löschen
                  </button>
                </MoreActions></div>
              </article>
            )
          })}
          {recent.length === 0 && (
            <EmptyState kind="sport" title="Noch keine Trainingseinheiten" hint="Erfasse dein erstes Training, um deine Entwicklung zu verfolgen." action={['Training erfassen',()=>openForm()]}/>
          )}
        </div>
      </section>

      {formOpen && (
        <SportForm
          activity={editing}
          categories={categories}
          initialDate={initialDate}
          onSave={save}
          onCreateCategory={onCreateCategory}
          onClose={() => {
            setFormOpen(false)
            setEditing(undefined)
            setInitialDate(undefined)
          }}
        />
      )}
    </div>
  )
}

export default SportPage
