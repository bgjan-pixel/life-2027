import {ModalLayer} from '../components/ModalLayer'
import { useState } from 'react'
import { Check, X } from 'lucide-react'
import type { Book } from '../types/reading'
import { calculateReadingProgress, validatePageValue } from '../lib/readingCalculations'

interface ReadingProgressModalProps {
  book: Book
  onSave: (page: number) => void
  onClose: () => void
}

export function ReadingProgressModal({
  book,
  onSave,
  onClose,
}: ReadingProgressModalProps) {
  const [page, setPage] = useState(book.currentPage.toString())
  const [error, setError] = useState('')
  const progress = calculateReadingProgress(book)

  function save(nextPage: number) {
    if (!validatePageValue(nextPage, book.totalPages)) {
      setError('Die Seitenzahl ist ungültig.')
      return
    }
    onSave(nextPage)
  }

  return (
    <ModalLayer title="Lesefortschritt" close={onClose}>
      <section className="modal" onMouseDown={(event) => event.stopPropagation()}>
        <div className="modal-heading">
          <div>
            <p className="eyebrow">Lesefortschritt</p>
            <h2>{book.title}</h2>
          </div>
          <button type="button" className="icon-button" aria-label="Schließen" onClick={onClose}><X size={20} /></button>
        </div>
        <p className="reading-modal-progress">
          Seite {book.currentPage}{book.totalPages ? ` von ${book.totalPages}` : ''}
          {' · '}{progress.percentage}%{progress.remainingPages !== undefined ? ` · ${progress.remainingPages} Seiten verbleibend` : ''}
        </p>
        <div className="reading-quick-buttons">
          {[5, 10, 20].map((amount) => (
            <button key={amount} type="button" onClick={() => save(book.currentPage + amount)}>+{amount}</button>
          ))}
        </div>
        <label>
          Aktuelle Seite
          <input type="number" min="0" value={page} onChange={(event) => setPage(event.target.value)} />
        </label>
        {error && <p className="form-error">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="button secondary" onClick={onClose}>Abbrechen</button>
          <button type="button" className="button primary" onClick={() => save(Number(page))}><Check size={17} /> Speichern</button>
        </div>
      </section>
    </ModalLayer>
  )
}
