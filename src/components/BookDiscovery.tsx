import { useEffect, useRef, useState } from 'react'
import { BookOpen } from 'lucide-react'
import {
  details,
  editions,
  recommendationRows,
  discoveryQuery,
  searchBooks,
  type Result,
} from '../lib/books'
import type { ReadingData, Book } from '../types/reading'
import { bookGenres } from '../lib/readingCalculations'

function Card({ item, children }: { item: Result; children: React.ReactNode }) {
  const m = item.metadata
  return (
    <article className="discovery-card">
      {item.coverUrl ? (
        <img
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          src={item.coverUrl}
        />
      ) : (
        <BookOpen size={42} />
      )}
      <div>
        <strong>{item.title}</strong>
        <p>{item.author}</p>
        <small>
          {[
            m.format,
            m.year,
            item.language,
            item.totalPages && item.totalPages + ' S.',
            m.publisher,
            m.isbn,
            item.subjects.slice(0, 2).join(', '),
          ]
            .filter(Boolean)
            .join(' · ')}
        </small>
        {m.description && (
          <details>
            <summary>Beschreibung</summary>
            {m.description}
          </details>
        )}
        <a
          href={'https://openlibrary.org' + m.work}
          rel="noreferrer"
          target="_blank"
        >
          Open Library ↗
        </a>
      </div>
      <footer>{children}</footer>
    </article>
  )
}
function failure(e: unknown) {
  return e instanceof Error && e.message === 'limit'
    ? 'Anfragelimit erreicht. Bitte kurz warten.'
    : 'Open Library ist nicht erreichbar. Bitte später erneut versuchen.'
}
export function Search({ pick }: { pick: (result: Result) => void }) {
  const [query, set] = useState('')
  const [items, show] = useState<Result[]>([])
  const [variants, list] = useState<Result[]>([])
  const [status, message] = useState('')
  const active = useRef<AbortController | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    active.current = controller
    const timer = setTimeout(async () => {
      if (query.trim().length < 3) return
      try {
        const hits = await searchBooks(query, controller.signal)
        if (controller.signal.aborted) return
        show(hits)
        message(hits.length ? '' : 'Keine Treffer')
      } catch (e) {
        if (!controller.signal.aborted) message(failure(e))
      }
    }, 550)
    return () => {
      clearTimeout(timer)
      active.current?.abort()
    }
  }, [query])
  async function choose(item: Result, more = false) {
    active.current?.abort()
    const controller = new AbortController()
    active.current = controller
    message('Lade Ausgabe …')
    try {
      if (more) {
        const hits = await editions(item, controller.signal)
        if (controller.signal.aborted) return
        list(hits)
        message(hits.length ? '' : 'Keine weiteren Ausgaben')
      } else {
        const full = variants.length
          ? item
          : await details(item, controller.signal)
        if (controller.signal.aborted) return
        pick(full)
        set('')
        show([])
        list([])
        message('Übernommen · Angaben unten prüfen')
      }
    } catch (e) {
      if (!controller.signal.aborted) message(failure(e))
    }
  }
  return (
    <details className="studio">
      <summary>Online suchen · Open Library</summary>
      <small>
        Ab drei Zeichen gehen Suchbegriff und Coveranfragen an Open Library.
      </small>
      <input
        aria-label="Titel, Autor oder ISBN"
        placeholder="Titel, Autor oder ISBN"
        value={query}
        onChange={(e) => {
          set(e.target.value)
          show([])
          list([])
          message(e.target.value.trim().length >= 3 ? 'Suche …' : '')
        }}
      />
      <p role="status">{status}</p>
      {!!variants.length && (
        <button type="button" onClick={() => list([])}>
          Zurück zur Suche
        </button>
      )}
      <div className="discovery">
        {(variants.length ? variants : items).map((i) => (
          <Card key={i.metadata.edition || i.metadata.work} item={i}>
            <button type="button" onClick={() => choose(i)}>
              Übernehmen
            </button>
            {!variants.length && (
              <button type="button" onClick={() => choose(i, true)}>
                Ausgaben
              </button>
            )}
          </Card>
        ))}
      </div>
    </details>
  )
}

export function Discover({
  data,
  save,
  add,
}: {
  data: ReadingData
  save: (next: ReadingData) => void
  add: (b: Book) => void
}) {
  const p = data.preferences ?? {}
  const [query, set] = useState('')
  const [results, show] = useState<Result[]>([])
  const [status, message] = useState('')
  const active = useRef<AbortController | null>(null)
  useEffect(() => () => active.current?.abort(), [])
  const history = data.books
    .filter((b) => !b.isExample && b.status === 'read')
    .sort((a, b) => (b.rating ?? 3) - (a.rating ?? 3))
  const suggestions = [
    ...new Set([
      ...(p.authors ?? []),
      ...(p.genres ?? []),
      ...history.flatMap((b) => [b.author, ...bookGenres(b)]),
    ]),
  ].slice(0, 10)
  function update(key: string, value: string[]) {
    save({ ...data, preferences: { ...p, [key]: value } })
  }
  async function load() {
    active.current?.abort()
    const c = new AbortController()
    active.current = c
    show([])
    message('Suche …')
    try {
      const items = await searchBooks(
        discoveryQuery(query, data),
        c.signal,
        30,
        p.language?.[0],
      )
      if (!c.signal.aborted) {
        show(items)
        message(items.length ? '' : 'Keine Treffer')
      }
    } catch (e) {
      if (!c.signal.aborted) message(failure(e))
    }
  }
  function wish(item: Result) {
    const now = new Date().toISOString()
    add({
      id: crypto.randomUUID(),
      title: item.title,
      author: item.author,
      language: item.language,
      coverUrl: item.coverUrl,
      metadata: item.metadata,
      currentPage: 0,
      status: 'wishlist',
      notes: '',
      review: '',
      favoriteQuotes: '',
      insights: '',
      isArchived: false,
      isExample: false,
      progressHistory: [],
      createdAt: now,
      updatedAt: now,
    })
  }
  const rows = recommendationRows(results, data)
  return (
    <details className="studio">
      <summary>Bücher entdecken</summary>
      <label>
        <input
          type="checkbox"
          checked={!p.disabled?.length}
          onChange={(e) => {
            active.current?.abort()
            show([])
            message('')
            update('disabled', e.target.checked ? [] : ['yes'])
          }}
        />{' '}
        Empfehlungen aktiv
      </label>
      {!p.disabled?.length && (
        <>
          <p>
            Suchbegriff und gewählter Sprachfilter gehen beim Abrufen an Open
            Library. Die Bewertung erfolgt auf diesem Gerät. Cover lädt Open
            Library.
          </p>
          {['genres', 'authors'].map((k) => (
            <label key={k}>
              {k === 'genres' ? 'Lieblingsgenres' : 'Lieblingsautoren'} · durch
              Semikolon trennen
              <input
                defaultValue={p[k]?.join('; ')}
                onBlur={(e) =>
                  update(
                    k,
                    e.target.value
                      .split(';')
                      .map((x) => x.trim())
                      .filter(Boolean),
                  )
                }
              />
            </label>
          ))}
          <div className="choices">
            {suggestions.map((q) => (
              <button type="button" key={q} onClick={() => set(q)}>
                {q}
              </button>
            ))}
          </div>
          <input
            aria-label="Interesse oder Autor" placeholder="Interesse oder Autor"
            value={query}
            onChange={(e) => set(e.target.value)}
          />
          <label>
            Lesesprache
            <select
              value={p.language?.[0] ?? ''}
              onChange={(e) => {
                active.current?.abort()
                show([])
                message('')
                update('language', e.target.value ? [e.target.value] : [])
              }}
            >
              <option value="">Alle Sprachen</option>
              <option value="de">Deutsch</option>
              <option value="en">Englisch</option>
            </select>
          </label>
          <button type="button" disabled={!query.trim()} onClick={load}>
            Vorschläge von Open Library abrufen
          </button>
          <p role="status">
            {status ||
              (results.length && !rows.length
                ? 'Keine neuen passenden Bücher'
                : '')}
          </p>
          {rows.map(
            ([title, entries]) =>
              entries.length > 0 && (
                <section key={title}>
                  <h3>{title}</h3>
                  <div className="discovery recommendations">
                    {entries.map(({ item, genre, author, similar }) => {
                      const id = item.metadata.work
                      const liked = p.likes?.includes(id)
                      return (
                        <Card key={id} item={item}>
                          <small>
                            {[genre, author, similar && 'Ähnlich zu ' + similar]
                              .filter(Boolean)
                              .join(' · ') ||
                              (title === 'Entdecke etwas Neues'
                                ? 'Neuer Autor zum Suchbegriff'
                                : liked
                                  ? 'Als interessant markiert'
                                  : 'Passt zu deiner Bibliothek')}
                          </small>
                          <button type="button" onClick={() => wish(item)}>
                            + Wunschliste
                          </button>
                          <button
                            type="button"
                            aria-pressed={!!liked}
                            onClick={() =>
                              update(
                                'likes',
                                liked
                                  ? p.likes.filter((i) => i !== id)
                                  : [...(p.likes ?? []), id],
                              )
                            }
                          >
                            Interessant
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              update('hidden', [...(p.hidden ?? []), id])
                            }
                          >
                            Ausblenden
                          </button>
                        </Card>
                      )
                    })}
                  </div>
                </section>
              ),
          )}
        </>
      )}
    </details>
  )
}
