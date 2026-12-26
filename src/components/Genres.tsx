import { useState } from 'react'
import { genres } from '../data/templates'
import { bookGenres } from '../lib/readingCalculations'
import type { ReadingData } from '../types/reading'

export function GenrePicker({
  options,
  value,
  set,
}: {
  options: string[]
  value: string[]
  set: (items: string[]) => void
}) {
  const [q, search] = useState('')
  const names = [
    ...new Set([...value, ...options, ...(q.trim() ? [q.trim()] : [])]),
  ]
  return (
    <div className="studio">
      <strong>Genres · {value.length} gewählt</strong>
      <input
        aria-label="Genre suchen oder neu anlegen" placeholder="Suchen oder neu anlegen"
        value={q}
        onChange={(e) => search(e.target.value)}
      />
      <div className="choices">
        {names
          .filter((n) => n.toLowerCase().includes(q.trim().toLowerCase()))
          .map((n) => (
            <button
              type="button"
              key={n}
              aria-pressed={value.includes(n)}
              onClick={() => {
                set(
                  value.includes(n)
                    ? value.filter((g) => g !== n)
                    : [...value, n],
                )
                search('')
              }}
            >
              {value.includes(n) ? '✓ ' : options.includes(n) ? '' : '+ '}
              {n}
            </button>
          ))}
      </div>
    </div>
  )
}

export function GenreManager({
  data,
  save,
}: {
  data: ReadingData
  save: (next: ReadingData) => void
}) {
  const [old, choose] = useState('')
  const [name, edit] = useState('')
  const all = [
    ...new Set([
      ...genres,
      ...(data.customGenres ?? []),
      ...data.books.flatMap(bookGenres),
    ]),
  ]
  const hidden = data.hiddenGenres ?? []
  function change(next: string) {
    const now = new Date().toISOString()
    save({
      ...data,
      hiddenGenres: [...new Set([...hidden, old])].filter(
        (g) => g && g !== next,
      ),
      customGenres: [
        ...new Set([
          ...(data.customGenres ?? []).filter((g) => g !== old),
          next,
        ]),
      ].filter(Boolean),
      preferences: data.preferences?.genres
        ? {
            ...data.preferences,
            genres: data.preferences.genres
              .map((g) => (old && g === old ? next : g))
              .filter(Boolean),
          }
        : data.preferences,
      books: data.books.map((b) =>
        old && bookGenres(b).includes(old)
          ? {
              ...b,
              updatedAt: now,
              genre: undefined,
              genres: [
                ...new Set(
                  bookGenres(b)
                    .map((g) => (g === old ? next : g))
                    .filter(Boolean),
                ),
              ],
            }
          : b,
      ),
    })
    choose('')
    edit('')
  }
  return (
    <div className="studio">
      <select
        value={old}
        onChange={(e) => {
          choose(e.target.value)
          edit(e.target.value)
        }}
      >
        <option value="">Neu erstellen</option>
        {all.map((n) => (
          <option key={n} value={n}>
            {n}
            {hidden.includes(n) ? ' · Archiv' : ''}
          </option>
        ))}
      </select>
      <input
        aria-label="Genrename" placeholder="Genre"
        value={name}
        onChange={(e) => edit(e.target.value)}
      />
      <button
        type="button"
        disabled={
          !name.trim() ||
          all.some(
            (n) => n !== old && n.toLowerCase() === name.trim().toLowerCase(),
          )
        }
        onClick={() => change(name.trim())}
      >
        Speichern
      </button>
      {old && (
        <>
          <button
            type="button"
            onClick={() =>
              save({
                ...data,
                hiddenGenres: hidden.includes(old)
                  ? hidden.filter((n) => n !== old)
                  : [...hidden, old],
              })
            }
          >
            {hidden.includes(old) ? 'Wiederherstellen' : 'Archivieren'}
          </button>
          <button
            type="button"
            onClick={() => {
              if (confirm('Genre aus allen Büchern entfernen?')) change('')
            }}
          >
            Entfernen
          </button>
        </>
      )}
    </div>
  )
}
