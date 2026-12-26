import { MoreActions } from './MoreActions'
import { bookGenres } from '../lib/readingCalculations'
import { Archive, Pencil, Trash2 } from 'lucide-react'
import type { Book } from '../types/reading'
import {
  calculateReadingProgress,
  statusLabel,
} from '../lib/readingCalculations'

interface BookCardProps {
  book: Book
  layout: 'grid' | 'list'
  onEdit: () => void
  onArchive: () => void
  onDelete: () => void
  onProgress: () => void
  onMarkRead: () => void
}

export function BookCard({
  book,
  layout,
  onEdit,
  onArchive,
  onDelete,
  onProgress,
  onMarkRead,
}: BookCardProps) {
  const progress = calculateReadingProgress(book)
  return (
    <article className={`book-card ${layout}`}>
      <div className="book-cover">
        {book.coverUrl ? (
          <img
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            src={book.coverUrl}
            alt={`Cover von ${book.title}`}
          />
        ) : (
          <span>{book.title.slice(0, 2).toUpperCase()}</span>
        )}
      </div>
      <div className="book-card-content">
        <div>
          <span className="book-status">{statusLabel(book.status)}</span>
          {book.isExample && <span className="example-badge">Beispiel</span>}
        </div>
        <h3>{book.title}</h3>
        <p>{book.author}</p>
        {book.status === 'read' && (
          <small>
            {book.completionDate ? (
              'Abgeschlossen am ' +
              book.completionDate.split('-').reverse().join('.')
            ) : (
              <button
                type="button"
                className="button secondary"
                onClick={onEdit}
              >
                Abschlussdatum ergänzen
              </button>
            )}
          </small>
        )}
        <div className="genre-list">
          {bookGenres(book).map((g) => (
            <span className="category-chip" key={g}>
              {g}
            </span>
          ))}
        </div>
        {book.status === 'reading' && (
          <button
            type="button"
            className="reading-progress-button"
            onClick={onProgress}
          >
            <span>
              Seite {book.currentPage}
              {book.totalPages ? ` / ${book.totalPages}` : ''}
            </span>
            <span className="reading-progress-track">
              <i style={{ width: `${progress.percentage}%` }} />
            </span>
            <small>
              {progress.percentage}% ·{' '}
              {progress.remainingPages ?? 'Seitenzahl unbekannt'} verbleibend
            </small>
          </button>
        )}
        {book.status === 'reading' && (
          <button
            type="button"
            className="mark-read-button"
            onClick={onMarkRead}
          >
            Als gelesen markieren
          </button>
        )}
        {book.rating && (
          <span className="book-rating">
            {'★'.repeat(Math.floor(book.rating))}
            {book.rating % 1 ? '½' : ''}
          </span>
        )}
      </div>
      <div className="book-actions">
        <button
          type="button"
          onClick={onEdit}
          aria-label={'Buch öffnen: ' + book.title}
        >
          Öffnen
        </button>
        <MoreActions name={book.title}>
          <button type="button" title="Bearbeiten" onClick={onEdit}>
            <Pencil size={16} /> Bearbeiten
          </button>
          <button type="button" title="Archivieren" onClick={onArchive}>
            <Archive size={16} /> Archivieren
          </button>
          <button type="button" title="Löschen" onClick={onDelete}>
            <Trash2 size={16} /> Löschen
          </button>
        </MoreActions>
      </div>
    </article>
  )
}
