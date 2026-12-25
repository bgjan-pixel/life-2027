import {ModalLayer} from '../components/ModalLayer'
import { Search } from './BookDiscovery'
import { GenrePicker } from './Genres'
import { bookGenres } from '../lib/readingCalculations'
import { useRef, useState } from 'react'
import { X } from 'lucide-react'
import type { Book, ReadingStatus } from '../types/reading'
import { toDateKey, validatePageValue } from '../lib/readingCalculations'

interface BookFormProps {
  options: string[]
  book?: Book
  onSave: (book: Book) => void
  onClose: () => void
}

const statusLabels: Record<ReadingStatus, string> = {
  wishlist: 'Wunschliste',
  want: 'Möchte ich lesen',
  reading: 'Aktuell am Lesen',
  read: 'Gelesen',
  paused: 'Pausiert',
  abandoned: 'Abgebrochen',
}

export function BookForm({ options, book, onSave, onClose }: BookFormProps) {
  const [metadata, update] = useState<Record<string, string>>(
    book?.metadata ?? {},
  )
  const [title, setTitle] = useState(book?.title ?? '')
  const [author, setAuthor] = useState(book?.author ?? '')
  const [totalPages, setTotalPages] = useState(
    book?.totalPages?.toString() ?? '',
  )
  const [currentPage, setCurrentPage] = useState(
    book?.currentPage.toString() ?? '0',
  )
  const [genres, setGenres] = useState(bookGenres(book))
  const [coverUrl, setCoverUrl] = useState(book?.coverUrl ?? '')
  const [language, setLanguage] = useState(book?.language ?? '')
  const [startDate, setStartDate] = useState(book?.startDate ?? '')
  const [completionDate, setCompletionDate] = useState(
    book?.completionDate ?? '',
  )
  const [rating, setRating] = useState(book?.rating?.toString() ?? '')
  const [status, setStatus] = useState<ReadingStatus>(
    book?.status ?? 'wishlist',
  )
  const [notes, setNotes] = useState(book?.notes ?? '')
  const [review, setReview] = useState(book?.review ?? '')
  const [favoriteQuotes, setFavoriteQuotes] = useState(
    book?.favoriteQuotes ?? '',
  )
  const [insights, setInsights] = useState(book?.insights ?? '')
  const [error, setError] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)

  function handleUpload(file?: File) {
    if (!file) return
    if (file.size > 1_500_000) {
      setError('Bitte ein Bild unter 1,5 MB auswählen.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      setCoverUrl(String(reader.result))
      setError('')
    }
    reader.readAsDataURL(file)
  }

  function save(event: React.FormEvent) {
    event.preventDefault()
    const total = totalPages ? Number(totalPages) : undefined
    const current = Number(currentPage)
    if (
      !title.trim() ||
      !author.trim() ||
      (total !== undefined && (!Number.isInteger(total) || total < 1)) ||
      !validatePageValue(current, total)
    ) {
      setError('Bitte gültige Seitenzahlen und Pflichtfelder eingeben.')
      return
    }
    const ratingValue = rating ? Number(rating) : undefined
    if (
      ratingValue !== undefined &&
      (!Number.isFinite(ratingValue) ||
        ratingValue < 1 ||
        ratingValue > 5 ||
        ratingValue * 2 !== Math.round(ratingValue * 2))
    ) {
      setError('Die Bewertung muss in 0,5-Sterne-Schritten von 1 bis 5 sein.')
      return
    }
    const now = new Date().toISOString()
    onSave({
      id: book?.id ?? crypto.randomUUID(),
      title: title.trim(),
      author: author.trim(),
      totalPages: total,
      currentPage: current,
      genres,
      metadata,
      coverUrl: coverUrl || undefined,
      language: language.trim() || undefined,
      startDate: startDate || undefined,
      completionDate: completionDate || undefined,
      rating: ratingValue,
      status,
      notes: notes.trim(),
      review: review.trim(),
      favoriteQuotes: favoriteQuotes.trim(),
      insights: insights.trim(),
      isArchived: book?.isArchived ?? false,
      isExample: false,
      progressHistory: book?.progressHistory ?? [],
      createdAt: book?.createdAt ?? now,
      updatedAt: now,
    })
  }

  return (
    <ModalLayer title="Buch" close={onClose}>
      <section
        className="modal book-modal"
                        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal-heading">
          <div>
            <p className="eyebrow">{book ? 'Buch bearbeiten' : 'Neues Buch'}</p>
            <h2>{book ? book.title : 'Buch hinzufügen'}</h2>
          </div>
          <button type="button" className="icon-button" aria-label="Schließen" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <Search
          pick={(i) => {
            setTitle(i.title)
            setAuthor(i.author)
            setLanguage(i.language ?? '')
            setTotalPages(i.totalPages?.toString() ?? '')
            setCoverUrl(i.coverUrl ?? '')
            update(i.metadata)
          }}
        />
        <form onSubmit={save}>
          <div className="form-grid">
            <label>
              Titel
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                required
              />
            </label>
            <label>
              Autor
              <input
                value={author}
                onChange={(event) => setAuthor(event.target.value)}
                required
              />
            </label>
          </div>
          <div className="form-grid">
            <label>
              Gesamtseiten (optional)
              <input
                type="number"
                min="1"
                value={totalPages}
                onChange={(event) => setTotalPages(event.target.value)}
              />
            </label>
            <label>
              Aktuelle Seite
              <input
                type="number"
                min="0"
                value={currentPage}
                onChange={(event) => setCurrentPage(event.target.value)}
                required
              />
            </label>
          </div>
          <div className="form-grid">
            <GenrePicker options={options} value={genres} set={setGenres} />
            <label>
              Sprache
              <input
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
              />
            </label>
          </div>
          <details className="studio">
            <summary>Ausgabe und Beschreibung</summary>
            {Object.entries({
              isbn: 'ISBN',
              publisher: 'Verlag',
              year: 'Erscheinungsdatum',
              format: 'Format',
              description: 'Beschreibung',
            }).map(([key, label]) => (
              <label key={key}>
                {label}
                <textarea
                  value={metadata[key] ?? ''}
                  onChange={(e) =>
                    update({ ...metadata, [key]: e.target.value })
                  }
                />
              </label>
            ))}
          </details>
          <label>
            Lesestatus
            <select
              value={status}
              onChange={(event) => {
                const next = event.target.value as ReadingStatus
                if (next === 'read')
                  setCompletionDate(completionDate || toDateKey(new Date()))
                if (status === 'read' && next !== 'read') setCompletionDate(book?.completionDate??'')
                setStatus(next)
              }}
            >
              {Object.entries(statusLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <div className="form-grid">
            <label>
              Startdatum
              <input
                type="date"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
              />
            </label>
            <label>
              Abschlussdatum
              <input
                type="date"
                required={
                  status === 'read' &&
                  !(book?.status === 'read' && !book.completionDate)
                }
                value={completionDate}
                onChange={(event) => setCompletionDate(event.target.value)}
              />
            </label>
          </div>
          <label>
            Bewertung (1–5, halbe Sterne möglich)
            <input
              type="number"
              min="1"
              max="5"
              step="0.5"
              value={rating}
              onChange={(event) => setRating(event.target.value)}
            />
          </label>
          <label>
            Buchcover URL
            <input
              type="url"
              value={coverUrl.startsWith('data:') ? '' : coverUrl}
              onChange={(event) => setCoverUrl(event.target.value)}
              placeholder="https://..."
            />
          </label>
          <label>
            Lokales Cover (max. 1,5 MB)
            <input
              ref={fileInput}
              type="file"
              accept="image/*"
              onChange={(event) => handleUpload(event.target.files?.[0])}
            />
          </label>
          <label>
            Persönliche Rezension
            <textarea
              rows={3}
              value={review}
              onChange={(event) => setReview(event.target.value)}
            />
          </label>
          <label>
            Lieblingszitate
            <textarea
              rows={2}
              value={favoriteQuotes}
              onChange={(event) => setFavoriteQuotes(event.target.value)}
            />
          </label>
          <label>
            Wichtige Erkenntnisse
            <textarea
              rows={2}
              value={insights}
              onChange={(event) => setInsights(event.target.value)}
            />
          </label>
          <label>
            Allgemeine Notizen
            <textarea
              rows={2}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
            />
          </label>
          {error && <p className="form-error">{error}</p>}
          <div className="modal-actions">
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
