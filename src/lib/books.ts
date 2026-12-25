import type { Book, ReadingData } from '../types/reading'
import { bookGenres } from './readingCalculations.ts'

export interface Result {
  title: string
  author: string
  language?: string
  coverUrl?: string
  totalPages?: number
  subjects: string[]
  metadata: Record<string, string>
}
interface Edition {
  key: string
  title: string
  isbn_13?: string[]
  isbn_10?: string[]
  covers?: number[]
  languages?: { key: string }[]
  number_of_pages?: number
  publish_date?: string
  publishers?: string[]
  physical_format?: string
  description?: string | { value: string }
}
interface Hit {
  key: string
  title: string
  author_name?: string[]
  subject?: string[]
  cover_i?: number
  editions?: {
    docs: {
      key: string
      title: string
      language?: string[]
      isbn?: string[]
      cover_i?: number
      publisher?: string[]
      publish_year?: number[]
    }[]
  }
}
const cache = new Map<string, { time: number; data: unknown }>()
let next = 0
async function request<T>(path: string, signal: AbortSignal): Promise<T> {
  const saved = cache.get(path)
  if (saved && Date.now() - saved.time < 300000) return saved.data as T
  while (next > Date.now()) {
    await new Promise((resolve) => setTimeout(resolve, next - Date.now()))
    signal.throwIfAborted()
  }
  signal.throwIfAborted()
  next = Date.now() + 1050
  const res = await fetch('https://openlibrary.org' + path, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(14000)]),
    referrerPolicy: 'no-referrer',
    credentials: 'omit',
  })
  if (res.status === 429) {
    next = Date.now() + 30000
    throw Error('limit')
  }
  if (!res.ok) throw Error('offline')
  const data = await res.json()
  if (cache.size >= 30) cache.delete(cache.keys().next().value!)
  cache.set(path, { time: Date.now(), data })
  return data
}
function cover(id?: number) {
  return id && id > 0
    ? 'https://covers.openlibrary.org/b/id/' + id + '-M.jpg'
    : undefined
}
export async function searchBooks(
  query: string,
  signal: AbortSignal,
  limit = 8,
  language = 'de',
) {
  const isbn = query.replace(/[\s-]/g, '')
  const q = /^(\d{9}[\dXx]|\d{13})$/.test(isbn) ? 'isbn:' + isbn : query.trim()
  const params = new URLSearchParams({
    q,
    lang: language === 'en' ? 'en' : 'de',
    limit: String(limit),
    fields:
      'key,title,author_name,subject,cover_i,editions,editions.key,editions.title,editions.isbn,editions.language,editions.publisher,editions.publish_year,editions.cover_i',
  })
  const response = await request<{ docs: Hit[] }>(
    '/search.json?' + params,
    signal,
  )
  const unique = new Map<string, Result>()
  for (const h of response.docs) {
    const e = h.editions?.docs[0]
    if (!h.title || !/^\/works\/OL\d+W$/.test(h.key)) continue
    unique.set(h.key, {
      title: e?.title || h.title,
      author: h.author_name?.join(', ') ?? '',
      subjects: h.subject?.slice(0, 40) ?? [],
      language: e?.language?.[0],
      coverUrl: cover(e?.cover_i ?? h.cover_i),
      metadata: {
        work: h.key,
        edition: e?.key ?? '',
        isbn: e?.isbn?.[0] ?? '',
        year: String(e?.publish_year?.[0] ?? ''),
        publisher: e?.publisher?.[0] ?? '',
      },
    })
  }
  return [...unique.values()]
}
function edition(item: Result, e: Edition): Result {
  return {
    title: e.title || item.title,
    author: item.author,
    subjects: item.subjects,
    language: e.languages?.[0]?.key.split('/').pop(),
    coverUrl: cover(e.covers?.[0]),
    totalPages:
      Number.isInteger(e.number_of_pages) && Number(e.number_of_pages) > 0
        ? e.number_of_pages
        : undefined,
    metadata: {
      work: item.metadata.work,
      edition: e.key,
      isbn: e.isbn_13?.[0] ?? e.isbn_10?.[0] ?? '',
      year: e.publish_date ?? '',
      format: e.physical_format ?? '',
      publisher: e.publishers?.join(', ') ?? '',
      description:
        typeof e.description === 'string'
          ? e.description
          : (e.description?.value ?? ''),
    },
  }
}
export async function editions(item: Result, signal: AbortSignal) {
  const list = await request<{ entries: Edition[] }>(
    item.metadata.work + '/editions.json?limit=50',
    signal,
  )
  return list.entries.map((e) => edition(item, e))
}
export async function details(item: Result, signal: AbortSignal) {
  if (!/^\/books\/OL\d+M$/.test(item.metadata.edition)) return item
  const e = await request<Edition>(item.metadata.edition + '.json', signal)
  const full = edition(item, e)
  return {
    ...full,
    coverUrl: full.coverUrl ?? item.coverUrl,
    language: full.language ?? item.language,
  }
}
const norm = (s?: string) => s?.trim().toLowerCase()
export function known(books: Book[], item: Result) {
  return books.some(
    (b) =>
      (b.metadata?.work === item.metadata.work && !!item.metadata.work) ||
      (!!item.metadata.isbn && item.metadata.isbn === b.metadata?.isbn) ||
      (norm(b.title) === norm(item.title) &&
        norm(b.author) === norm(item.author)),
  )
}
const genreAliases: Record<string, string> = {
  romantasy: 'fantasy romance',
  'romantic fantasy': 'fantasy romance',
  'fantasy fiction': 'fantasy',
  'romance fiction': 'romance',
  'love stories': 'romance',
  krimi: 'detective and mystery stories',
  psychologie: 'psychology',
  geschichte: 'history',
  biografie: 'biography',
  wissenschaft: 'science',
  abenteuer: 'adventure stories',
  philosophie: 'philosophy',
  sachbuch: 'nonfiction',
  'science-fiction': 'science fiction',
}
function genreKey(value: string) {
  const key = value.toLowerCase().trim()
  return Object.hasOwn(genreAliases, key) ? genreAliases[key] : key
}
function languageKey(value?: string) {
  const key = norm(value)
  return ['de', 'deutsch', 'german', 'deu', 'ger'].includes(key ?? '')
    ? 'de'
    : ['en', 'english', 'englisch', 'eng'].includes(key ?? '')
      ? 'en'
      : key
}
export function rank(items: Result[], data: ReadingData) {
  const p = data.preferences ?? {}
  const history = data.books.filter(
    (b) =>
      !b.isExample &&
      ['read', 'wishlist', 'want', 'reading'].includes(b.status),
  )
  const preferredLanguage = p.language?.[0]
  return items
    .filter(
      (i) =>
        i.author &&
        (!preferredLanguage || languageKey(i.language) === preferredLanguage) &&
        !known(data.books, i) &&
        !p.hidden?.includes(i.metadata.work),
    )
    .map((item) => {
      const subjects = item.subjects.flatMap((s) => [
        genreKey(s),
        ...s.split(/[,;:]/).map(genreKey),
      ])
      if (subjects.includes('fantasy romance'))
        subjects.push('fantasy', 'romance')
      const genre = p.genres?.find((g) => subjects.includes(genreKey(g)))
      const author = p.authors?.find((a) =>
        item.author.split(', ').some((name) => norm(name) === norm(a)),
      )
      let affinity =
        (genre ? 6 : 0) +
        (author ? 6 : 0) +
        (p.likes?.includes(item.metadata.work) ? 4 : 0)
      let similar = ''
      let best = 0
      let languageBonus = 0
      for (const book of history) {
        const same = norm(book.author) === norm(item.author)
        const common = bookGenres(book).some((g) =>
          subjects.includes(genreKey(g)),
        )
        const weight = book.status === 'read' ? (book.rating ?? 3) - 2 : 1
        const match = ((same ? 3 : 0) + (common ? 2 : 0)) * weight
        affinity += match
        languageBonus = Math.max(
          languageBonus,
          book.language &&
            languageKey(book.language) === languageKey(item.language)
            ? 0.25
            : 0,
        )
        if (book.status === 'read' && match > best) {
          best = match
          similar = book.title
        }
      }
      return {
        item,
        score: affinity + languageBonus,
        affinity,
        similar,
        genre,
        author,
      }
    })
    .sort((a, b) => b.score - a.score)
}

export function discoveryQuery(input: string, data: ReadingData) {
  const q = input.trim()
  const value = q.replaceAll('"', '')
  const p = data.preferences
  const author =
    p?.authors?.some((a) => norm(a) === norm(q)) ||
    data.books.some((b) => norm(b.author) === norm(q))
  const genre =
    p?.genres?.some((g) => genreKey(g) === genreKey(q)) ||
    data.books.some((b) =>
      bookGenres(b).some((g) => genreKey(g) === genreKey(q)),
    )
  const term = author
    ? 'author:"' + value + '"'
    : genre
      ? 'subject:"' + genreKey(value) + '"'
      : q
  const language = p?.language?.[0]
  return language
    ? '(' + term + ') AND language:' + (language === 'de' ? 'ger' : 'eng')
    : term
}

export function recommendationRows(items: Result[], data: ReadingData) {
  const ranked = rank(items, data)
  const rows: [string, typeof ranked][] = [
    ['Für dich empfohlen', []],
    ['Weil du dieses Buch gelesen hast', []],
    ['Basierend auf deinen Lieblingsgenres', []],
    ['Weitere Bücher deiner Lieblingsautoren', []],
    ['Entdecke etwas Neues', []],
  ]
  const seen = new Set<string>()
  const authors = new Set(data.books.map((b) => norm(b.author)))
  for (const entry of ranked) {
    const { item, affinity, author, genre, similar } = entry
    const ids = [
      item.metadata.work,
      item.metadata.isbn,
      JSON.stringify([norm(item.title), norm(item.author)]),
    ].filter(Boolean)
    if (ids.some((id) => seen.has(id)) || affinity < 0) continue
    ids.forEach((id) => seen.add(id))
    if (affinity === 0 && authors.has(norm(item.author))) continue
    const group =
      affinity === 0
        ? 4
        : rows[0][1].length < 3
          ? 0
          : author
            ? 3
            : genre
              ? 2
              : similar
                ? 1
                : 0
    const list = rows[group][1]
    if (list.length < 6) {
      list.push(entry)
      if (group === 4) authors.add(norm(item.author))
    }
  }
  return rows.filter(([, books]) => books.length)
}
