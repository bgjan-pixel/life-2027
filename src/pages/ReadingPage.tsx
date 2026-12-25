import {Batch} from '../components/Batch'
import {useSpace} from '../hooks/useSpace'
import { ManagerDialog } from '../components/ManagerDialog'
import { Discover } from '../components/BookDiscovery'
import { known } from '../lib/books'
import { GenreManager } from '../components/Genres'
import { genres as presets } from '../data/templates'
import { bookGenres } from '../lib/readingCalculations'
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
import type {
  Book,
  ReadingData,
  ReadingGoal,
  ReadingStatus,
} from '../types/reading'
import {
  finishBook,
  matchesReadingFilters,
  calculateReadingGoal,
  calculateReadingProgress,
  readingStatistics,
  updateReadingProgress,
} from '../lib/readingCalculations'

type ReadingView =
  'overview' | 'reading' | 'read' | 'wishlist' | 'paused' | 'all' | 'statistics'

interface ReadingPageProps {
  goalYear: number
  setGoalYear: (year: number) => void
  data: ReadingData
  setData: React.Dispatch<React.SetStateAction<ReadingData>>
  quickId?:string
  quick?:'book'
  finish?:()=>void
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

export function ReadingPage({
  goalYear,
  setGoalYear,
  data,
  setData,
  quickId,quick,finish,onNavigate,
}: ReadingPageProps) {
 const statsEnabled=!useSpace().space.hidden.includes('statistics')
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
    data.goals.find((goal) => goal.year === goalYear)?.books.toString() ?? '12',
  )
  const [goalPages, setGoalPages] = useState(
    data.goals.find((goal) => goal.year === goalYear)?.pages?.toString() ?? '',
  )

  const goal: ReadingGoal = {
    year: goalYear,
    books: Number(goalBooks) || 0,
    pages: goalPages ? Number(goalPages) : undefined,
  }

  const goalStats = calculateReadingGoal(data.books, goal)
  const stats = useMemo(()=>readingStatistics(data.books,today),[data.books])

  const filteredBooks = useMemo(() => {
    let result = data.books.filter((book) => !book.isArchived)
    if (view === 'reading')
      result = result.filter((book) => book.status === 'reading')
    if (view === 'read')
      result = result.filter((book) => book.status === 'read')
    if (view === 'wishlist')
      result = result.filter(
        (book) => book.status === 'wishlist' || book.status === 'want',
      )
    if (view === 'paused')
      result = result.filter(
        (book) => book.status === 'paused' || book.status === 'abandoned',
      )
    result = result.filter((b) =>
      matchesReadingFilters(
        b,
        ratingFilter,
        genreFilter,
        statusFilter,
        yearFilter,
      ),
    )
    const query = search.toLowerCase()
    if (query)
      result = result.filter((book) =>
        `${book.title} ${book.author}`.toLowerCase().includes(query),
      )
    return [...result].sort((a, b) => {
      if (sort === 'author') return a.author.localeCompare(b.author)
      if (sort === 'rating') return (b.rating ?? 0) - (a.rating ?? 0)
      if (sort === 'progress')
        return (
          calculateReadingProgress(b).percentage -
          calculateReadingProgress(a).percentage
        )
      return a.title.localeCompare(b.title)
    })
  }, [
    data.books,
    view,
    statusFilter,
    genreFilter,
    ratingFilter,
    yearFilter,
    search,
    sort,
  ])

  function saveBook(book: Book) {
    if (
      known(
        data.books.filter((b) => b.id !== book.id),
        { ...book, metadata: book.metadata ?? {}, subjects: [] },
      ) &&
      !confirm(
        'Dieses Buch ist bereits gespeichert. Weitere Ausgabe hinzufügen?',
      )
    )
      return
    setData((current) => ({
      ...current,
      customGenres: [
        ...new Set([
          ...(current.customGenres ?? []),
          ...bookGenres(book).filter((g) => !presets.includes(g)),
        ]),
      ],
      books: current.books.some((item) => item.id === book.id)
        ? current.books.map((item) => (item.id === book.id ? book : item))
        : [...current.books, book],
    }))
    finish?.()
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
    if (!window.confirm(`"${book.title}" in den Papierkorb verschieben?`)) return
    setData((current) => ({
      ...current,
      books: current.books.filter((item) => item.id !== book.id),
    }))
  }

  function saveGoal() {
    setData((current) => ({
      ...current,
      goals: [...current.goals.filter((item) => item.year !== goalYear), goal],
    }))
  }

  function saveProgress(page: number) {
    if (!progressBook) return
    setData((current) => ({
      ...current,
      books: current.books.map((item) =>
        item.id === progressBook.id ? updateReadingProgress(item, page) : item,
      ),
    }))
    setProgressBook(undefined)
  }

  function markRead(book: Book) {
    const finished = book.completionDate?{...finishBook(book),completionDate:book.completionDate}:finishBook(book)
    setData((current) => ({
      ...current,
      books: current.books.map((item) =>
        item.id === book.id ? finished : item,
      ),
    }))
  }
  function changeYear(year: number) {
    const saved = data.goals.find((g) => g.year === year)
    setGoalYear(year)
    setGoalBooks(String(saved?.books ?? 12))
    setGoalPages(saved?.pages?.toString() ?? '')
  }

  const genres = [...new Set(data.books.flatMap(bookGenres))]
  const years = [
    ...new Set(
      data.books
        .map((book) => book.completionDate?.slice(0, 4))
        .filter(Boolean),
    ),
  ]

const entryForm=<BookForm
          options={[...presets, ...(data.customGenres ?? []), ...genres].filter(
            (g) => !data.hiddenGenres?.includes(g),
          )}
          book={quickId?data.books.find(b=>b.id===quickId):editing}
          onSave={saveBook}
          onClose={()=>{finish?.();setFormOpen(false)}}
        />
 if(quick)return entryForm
  return (
    <div className="page reading-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Persönliche Bibliothek</p>
          <h1>Meine Bücher</h1>
          <p className="page-subtitle">
            Lesefortschritt, Ziele und persönliche Notizen.
          </p>
        </div>
        <button
          type="button"
          className="button primary"
          onClick={() => {
            setEditing(undefined)
            setFormOpen(true)
          }}
        >
          <Plus size={18} /> Buch hinzufügen
        </button>
        {statsEnabled&&(<button
          type="button"
          className="button secondary"
          onClick={() => onNavigate('statistics')}
        >
          <BarChart3 size={18} /> Statistiken
        </button>)}
      </header>
      <Discover data={data} save={setData} add={saveBook} />
      <div className="reading-tabs">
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

      {view !== 'statistics' && (
        <section className="reading-filter-card card">
          <div>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Titel oder Autor suchen..." placeholder="Titel oder Autor suchen..."
            />
            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as ReadingStatus | '')
              }
            >
              <option value="">Alle Status</option>
              {Object.entries({
                wishlist: 'Wunschliste',
                want: 'Möchte ich lesen',
                reading: 'Aktuell am Lesen',
                read: 'Gelesen',
                paused: 'Pausiert',
                abandoned: 'Abgebrochen',
              }).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <select
              value={genreFilter}
              onChange={(event) => setGenreFilter(event.target.value)}
            >
              <option value="">Alle Genres</option>
              {genres.map((genre) => (
                <option key={genre} value={genre}>
                  {genre}
                </option>
              ))}
            </select>
            <ManagerDialog title="Genres verwalten">
              {' '}
              <GenreManager
                data={data}
                save={(next) => {
                  setData(next)
                  setGenreFilter('')
                }}
              />
            </ManagerDialog>
            <select
              value={yearFilter}
              onChange={(event) => setYearFilter(event.target.value)}
            >
              <option value="">Alle Lesejahre</option>
              {years.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
            <select
              aria-label="Bewertung filtern"
              value={ratingFilter}
              onChange={(event) => setRatingFilter(event.target.value)}
            >
              <option value="">Alle Bewertungen</option>
              {[1, 2, 3, 4, 5].map((rating) => (
                <option key={rating} value={rating}>
                  {rating} {rating === 1 ? 'Stern' : 'Sterne'}
                </option>
              ))}
              <option value="none">Ohne Bewertung</option>
            </select>
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value)}
            >
              <option value="title">Titel A–Z</option>
              <option value="author">Autor A–Z</option>
              <option value="rating">Bewertung</option>
              <option value="progress">Fortschritt</option>
            </select>
          </div>
          <div className="reading-layout-toggle">
            <button
              type="button"
              className={layout === 'grid' ? 'active' : ''}
              aria-label="Kartenansicht" aria-pressed={layout==='grid'} onClick={() => setLayout('grid')}
            >
              <Grid2X2 size={17} />
            </button>
            <button
              type="button"
              className={layout === 'list' ? 'active' : ''}
              aria-label="Listenansicht" aria-pressed={layout==='list'} onClick={() => setLayout('list')}
            >
              <List size={17} />
            </button>
          </div>
        </section>
      )}

      {view === 'overview' && (
        <section className="reading-goal-card card">
          <div>
            <p className="eyebrow">Jahresleseziel</p>
            <label>
              Zieljahr{' '}
              <select
                value={goalYear}
                onChange={(e) => changeYear(Number(e.target.value))}
              >
                {[
                  ...new Set([
                    goalYear,
                    goalYear - 1,
                    goalYear + 1,
                    today.getFullYear(),
                    2027,
                    ...data.goals.map((g) => g.year),
                    ...years.map(Number),
                  ]),
                ]
                  .sort((a, b) => b - a)
                  .map((y) => (
                    <option key={y}>{y}</option>
                  ))}
              </select>
            </label>
            <p>
              Es zählt das Abschlussdatum im Jahr {goalYear}. Bücher ohne Datum
              bleiben ungezählt.
            </p>
            <h2>
              {goalStats.completedBooks} von {goal.books} Büchern
            </h2>
            <details className="goal-audit"><summary>Welche Bücher zählen?</summary>
            {data.books.filter(b=>b.status==='read').map(b=><div key={b.id}><strong>{b.title}</strong> · {b.completionDate?(b.completionDate.startsWith(String(goalYear)+'-')?'Gezählt':'Zählt für '+b.completionDate.slice(0,4)):'Abschlussdatum fehlt'} <button type="button" className="button secondary" onClick={()=>{setEditing(b);setFormOpen(true)}}>{b.completionDate?'Datum prüfen':'Datum ergänzen'}</button></div>)}</details>
            {data.books.some(b=>b.status==='read'&&!b.completionDate)&&<p role="status">Abschlussdatum fehlt. Unter „Welche Bücher zählen?“ ergänzen.</p>}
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
            <label>
              Bücherziel
              <input
                type="number"
                min="1"
                value={goalBooks}
                onChange={(event) => setGoalBooks(event.target.value)}
              />
            </label>
            <label>
              Seitenziel (optional)
              <input
                type="number"
                min="1"
                value={goalPages}
                onChange={(event) => setGoalPages(event.target.value)}
              />
            </label>
            <button
              type="button"
              className="button secondary"
              disabled={
                !Number.isInteger(goal.books) ||
                goal.books < 1 ||
                (goal.pages !== undefined &&
                  (!Number.isInteger(goal.pages) || goal.pages < 1))
              }
              onClick={saveGoal}
            >
              Ziel speichern
            </button>
          </div>
        </section>
      )}

      {view !== 'statistics' ? (
        <section className={`book-collection ${layout}`}>
          <Batch rows={filteredBooks} key={view+search}>{(book) => (
            <BookCard
              key={book.id}
              book={book}
              layout={layout}
              onEdit={() => {
                setEditing(book)
                setFormOpen(true)
              }}
              onArchive={() => archiveBook(book)}
              onDelete={() => deleteBook(book)}
              onProgress={() => setProgressBook(book)}
              onMarkRead={() => markRead(book)}
            />
          )}</Batch>
          {filteredBooks.length === 0 && (
            <div className="empty-state">Keine Bücher in dieser Ansicht.</div>
          )}
        </section>
      ) : (
        <section className="reading-statistics">
          <div className="reading-stat-grid">
            <StatCard
              label="Gelesene Bücher diese Woche"
              value={stats.weekBooks}
            />
            <StatCard
              label="Gelesene Bücher diesen Monat"
              value={stats.monthBooks}
            />
            <StatCard label="Gelesene Bücher im Jahr" value={stats.yearBooks} />
            <StatCard
              label="Gelesene Seiten diese Woche"
              value={stats.weekPages}
            />
            <StatCard
              label="Gelesene Seiten diesen Monat"
              value={stats.monthPages}
            />
            <StatCard label="Gelesene Seiten im Jahr" value={stats.yearPages} />
            <StatCard
              label="Durchschnittliche Bewertung"
              value={stats.averageRating?.toLocaleString('de-DE') ?? '—'}
            />
            <StatCard
              label="Durchschnittliche Lesedauer"
              value={
                stats.averageDurationDays
                  ? `${stats.averageDurationDays} Tage`
                  : '—'
              }
            />
          </div>
          <details className="insight card">
            <summary>Monatsverlauf und Genres</summary>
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
                    <Pie
                      data={stats.genreCounts}
                      dataKey="count"
                      nameKey="genre"
                      outerRadius="70%"
                      fill="#EDD6E1"
                    />
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </section>
            </div>
          </details>
        </section>
      )}

      {formOpen && (
        entryForm
      )}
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
