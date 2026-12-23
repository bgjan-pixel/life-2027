import { useMemo, useState } from 'react'
import { BarChart3, Grid2X2, List, Plus } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { BookCard } from '../components/BookCard'
import { BookForm } from '../components/BookForm'
import { ReadingProgressModal } from '../components/ReadingProgressModal'
import type { Book, ReadingData, ReadingGoal, ReadingStatus } from '../types/reading'
import {
  calculateReadingGoal,
  calculateReadingProgress,
  readingStatistics,
  updateReadingProgress,
} from '../lib/readingCalculations'

type ReadingView =
  | 'overview'
  | 'reading'
  | 'read'
  | 'wishlist'
  | 'paused'
  | 'all'
  | 'statistics'

interface ReadingPageProps {
  data: ReadingData
  setData: React.Dispatch<React.SetStateAction<ReadingData>>
  onNavigate: (page: 'statistics') => void
}

const viewLabels: { id: ReadingView; label: string }[] = [
  { id: 'overview', label: 'Übersicht' },
  { id: 'reading', label: 'Aktuell am Lesen' },
  { id: 'read', label: 'Gelesene Bücher' },
  { id: 'wishlist', label: 'Wunschliste' },
  { id: 'paused', label: 'Pausiert / Abgebrochen' },
  { id: 'all', label: 'Alle Bücher' },
  { id: 'statistics', label: 'Lesestatistiken' },
]

const today = new Date()

export function ReadingPage({ data, setData, onNavigate }: ReadingPageProps) {
  const [view, setView] = useState<ReadingView>('overview')
  const [layout, setLayout] = useState<'grid' | 'list'>('grid')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Book>()
  const [progressBook, setProgressBook] = useState<Book>()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<ReadingStatus | ''>('')
  const [genreFilter, setGenreFilter] = useState('')
  const [ratingFilter, setRatingFilter] = useState('')
  const [yearFilter, setYearFilter] = useState('')
  const [sort, setSort] = useState('title')
  const [goalBooks, setGoalBooks] = useState(
    data.goals.find((goal) => goal.year === 2027)?.books.toString() ?? '12',
  )
  const [goalPages, setGoalPages] = useState(
    data.goals.find((goal) => goal.year === 2027)?.pages?.toString() ?? '',
  )

  const goal: ReadingGoal = {
    year: 2027,
    books: Number(goalBooks) || 0,
    pages: goalPages ? Number(goalPages) : undefined,
  }

  const goalStats = calculateReadingGoal(data.books, goal)
  const stats = readingStatistics(data.books, today)

  const filteredBooks = useMemo(() => {
    let result = data.books.filter((book) => !book.isArchived)
    if (view === 'reading') result = result.filter((book) => book.status === 'reading')
    if (view === 'read') result = result.filter((book) => book.status === 'read')
    if (view === 'wishlist') result = result.filter((book) => book.status === 'wishlist' || book.status === 'want')
    if (view === 'paused') result = result.filter((book) => book.status === 'paused' || book.status === 'abandoned')
    if (statusFilter) result = result.filter((book) => book.status === statusFilter)
    if (genreFilter) result = result.filter((book) => book.genre === genreFilter)
    if (ratingFilter) {
      result = result.filter(
        (book) => book.rating !== undefined && book.rating >= Number(ratingFilter),
      )
    }

    if (yearFilter) result = result.filter((book) => book.completionDate?.startsWith(yearFilter))
    const query = search.toLowerCase()
    if (query) result = result.filter((book) => `${book.title} ${book.author}`.toLowerCase().includes(query))
    return [...result].sort((a, b) => {
      if (sort === 'author') return a.author.localeCompare(b.author)
      if (sort === 'rating') return (b.rating ?? 0) - (a.rating ?? 0)
      if (sort === 'progress') return calculateReadingProgress(b).percentage - calculateReadingProgress(a).percentage
      return a.title.localeCompare(b.title)
    })
  }, [data.books, view, statusFilter, genreFilter, ratingFilter, yearFilter, search, sort])

  function saveBook(book: Book) {
    setData((current) => ({
      ...current,
      books: current.books.some((item) => item.id === book.id)
        ? current.books.map((item) => (item.id === book.id ? book : item))
        : [...current.books, book],
    }))
    setFormOpen(false)
    setEditing(undefined)
  }

  function archiveBook(book: Book) {
    setData((current) => ({
      ...current,
      books: current.books.map((item) =>
        item.id === book.id ? { ...item, isArchived: !item.isArchived } : item,
      ),
    }))
  }

  function deleteBook(book: Book) {
    if (!window.confirm(`"${book.title}" wirklich löschen?`)) return
    setData((current) => ({
      ...current,
      books: current.books.filter((item) => item.id !== book.id),
    }))
  }

  function saveGoal() {
    setData((current) => ({
      ...current,
      goals: [
        ...current.goals.filter((item) => item.year !== 2027),
        goal,
      ],
    }))
  }

  function saveProgress(page: number) {
    if (!progressBook) return
    setData((current) => ({
      ...current,
      books: current.books.map((item) =>
        item.id === progressBook.id
          ? updateReadingProgress(item, page)
          : item,
      ),
    }))
    setProgressBook(undefined)
  }

  function markRead(book: Book) {
    setData((current) => ({
      ...current,
      books: current.books.map((item) =>
        item.id === book.id
          ? {
              ...item,
              status: 'read',
              completionDate:
                item.completionDate ?? today.toISOString().slice(0, 10),
              currentPage: item.totalPages ?? item.currentPage,
              updatedAt: new Date().toISOString(),
            }
          : item,
      ),
    }))
  }

  const genres = [...new Set(data.books.map((book) => book.genre).filter(Boolean))]
  const years = [...new Set(data.books.map((book) => book.completionDate?.slice(0, 4)).filter(Boolean))]

  return (
    <div className="page reading-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Persönliche Bibliothek</p>
          <h1>Meine Bücher</h1>
          <p className="page-subtitle">Lesefortschritt, Ziele und persönliche Notizen.</p>
        </div>
        <button type="button" className="button primary" onClick={() => { setEditing(undefined); setFormOpen(true) }}>
          <Plus size={18} /> Buch hinzufügen
        </button>
        <button type="button" className="button secondary" onClick={() => onNavigate('statistics')}>
          <BarChart3 size={18} /> Statistiken
        </button>
      </header>

      <div className="reading-tabs">
        {viewLabels.map((item) => (
          <button key={item.id} type="button" className={view === item.id ? 'active' : ''} onClick={() => setView(item.id)}>
            {item.label}
          </button>
        ))}
      </div>

      {view !== 'statistics' && (
        <section className="reading-filter-card card">
          <div>
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Titel oder Autor suchen..." />
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as ReadingStatus | '')}>
              <option value="">Alle Status</option>
              {Object.entries({
                wishlist: 'Wunschliste',
                want: 'Möchte ich lesen',
                reading: 'Aktuell am Lesen',
                read: 'Gelesen',
                paused: 'Pausiert',
                abandoned: 'Abgebrochen',
              }).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <select value={genreFilter} onChange={(event) => setGenreFilter(event.target.value)}>
              <option value="">Alle Genres</option>
              {genres.map((genre) => <option key={genre} value={genre}>{genre}</option>)}
            </select>
            <select value={yearFilter} onChange={(event) => setYearFilter(event.target.value)}>
              <option value="">Alle Lesejahre</option>
              {years.map((year) => <option key={year} value={year}>{year}</option>)}
            </select>
            <select value={ratingFilter} onChange={(event) => setRatingFilter(event.target.value)}>
              <option value="">Alle Bewertungen</option>
              {[1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map((rating) => (
                <option key={rating} value={rating}>{rating} Sterne oder mehr</option>
              ))}
            </select>
            <select value={sort} onChange={(event) => setSort(event.target.value)}>
              <option value="title">Titel A–Z</option>
              <option value="author">Autor A–Z</option>
              <option value="rating">Bewertung</option>
              <option value="progress">Fortschritt</option>
            </select>
          </div>
          <div className="reading-layout-toggle">
            <button type="button" className={layout === 'grid' ? 'active' : ''} onClick={() => setLayout('grid')}><Grid2X2 size={17} /></button>
            <button type="button" className={layout === 'list' ? 'active' : ''} onClick={() => setLayout('list')}><List size={17} /></button>
          </div>
        </section>
      )}

      {view === 'overview' && (
        <section className="reading-goal-card card">
          <div>
            <p className="eyebrow">Jahresleseziel 2027</p>
            <h2>{goalStats.completedBooks} von {goal.books} Büchern</h2>
            <p>{goalStats.remainingBooks} Bücher verbleiben</p>
          </div>
          <div className="reading-goal-progress">
            <span style={{ width: `${goalStats.bookPercentage}%` }} />
          </div>
          {goal.pages && (
            <div className="reading-page-goal">
              <strong>
                {goalStats.completedPages} / {goal.pages} Seiten
              </strong>
              <div className="reading-goal-progress">
                <span style={{ width: `${goalStats.pagePercentage ?? 0}%` }} />
              </div>
            </div>
          )}
          <div className="reading-goal-form">
            <label>Bücherziel<input type="number" min="1" value={goalBooks} onChange={(event) => setGoalBooks(event.target.value)} /></label>
            <label>Seitenziel (optional)<input type="number" min="1" value={goalPages} onChange={(event) => setGoalPages(event.target.value)} /></label>
            <button type="button" className="button secondary" onClick={saveGoal}>Ziel speichern</button>
          </div>
        </section>
      )}

      {view !== 'statistics' ? (
        <section className={`book-collection ${layout}`}>
          {filteredBooks.map((book) => (
            <BookCard
              key={book.id}
              book={book}
              layout={layout}
              onEdit={() => { setEditing(book); setFormOpen(true) }}
              onArchive={() => archiveBook(book)}
              onDelete={() => deleteBook(book)}
              onProgress={() => setProgressBook(book)}
              onMarkRead={() => markRead(book)}
            />
          ))}
          {filteredBooks.length === 0 && <div className="empty-state">Keine Bücher in dieser Ansicht.</div>}
        </section>
      ) : (
        <section className="reading-statistics">
          <div className="reading-stat-grid">
            <StatCard label="Gelesene Bücher diese Woche" value={stats.weekBooks} />
            <StatCard label="Gelesene Bücher diesen Monat" value={stats.monthBooks} />
            <StatCard label="Gelesene Bücher im Jahr" value={stats.yearBooks} />
            <StatCard label="Gelesene Seiten diese Woche" value={stats.weekPages} />
            <StatCard label="Gelesene Seiten diesen Monat" value={stats.monthPages} />
            <StatCard label="Gelesene Seiten im Jahr" value={stats.yearPages} />
            <StatCard label="Durchschnittliche Bewertung" value={stats.averageRating?.toLocaleString('de-DE') ?? '—'} />
            <StatCard label="Durchschnittliche Lesedauer" value={stats.averageDurationDays ? `${stats.averageDurationDays} Tage` : '—'} />
          </div>
          <div className="reading-chart-grid">
            <section className="card reading-chart-card">
              <h2>Monatliche Bücheranzahl</h2>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={stats.monthlyBooks}>
                  <CartesianGrid vertical={false} stroke="#EBE5F3" />
                  <XAxis dataKey="label" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#EDD6E1" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </section>
            <section className="card reading-chart-card">
              <h2>Entwicklung gelesener Seiten</h2>
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={stats.monthlyPages}>
                  <XAxis dataKey="label" />
                  <YAxis />
                  <Tooltip />
                  <Line dataKey="pages" stroke="#78668E" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </section>
            <section className="card reading-chart-card">
              <h2>Genres</h2>
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={stats.genreCounts} dataKey="count" nameKey="genre" outerRadius="70%" fill="#EDD6E1" />
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </section>
          </div>
        </section>
      )}

      {formOpen && <BookForm book={editing} onSave={saveBook} onClose={() => setFormOpen(false)} />}
      {progressBook && (
        <ReadingProgressModal
          book={progressBook}
          onSave={saveProgress}
          onClose={() => setProgressBook(undefined)}
        />
      )}
    </div>
  )
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <article className="card reading-stat-card">
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  )
}

export default ReadingPage
