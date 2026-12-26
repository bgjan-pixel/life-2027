import type { Box, Card } from './personal.ts'
export const columns = { desktop: 12, tablet: 6, phone: 4 }
export type Screen = keyof typeof columns
export const identity = (c: Card) => c.instance ?? c.id
export const screenFor = (width: number): Screen =>
  width >= 930 ? 'desktop' : width >= 560 ? 'tablet' : 'phone'
export function bounds(c: Card, screen: Screen) {
  const n = columns[screen]
  const chart = ['tasks', 'sport', 'radar', 'timer'].includes(c.id)
  return {
    minW: Math.min(
      n,
      chart ? (screen === 'tablet' ? 3 : 4) : screen === 'phone' ? 2 : 3,
    ),
    minH: chart ? 5 : 3,
    maxH: chart ? 20 : 16,
  }
}
export function normalize(c: Card, s: Screen, b: Box) {
  const { minW, minH, maxH } = bounds(c, s)
  const w = Math.min(columns[s], Math.max(minW, b.w))
  return {
    x: Math.max(0, Math.min(columns[s] - w, b.x)),
    y: Math.min(950, Math.max(0, b.y)),
    w,
    h: Math.max(minH, Math.min(maxH, b.h)),
  }
}
export function preset(c: Card, s: Screen) {
  const n = columns[s]
  return normalize(c, s, {
    x: 0,
    y: 0,
    w:
      s === 'phone'
        ? c.size === 'Klein'
          ? 2
          : 4
        : c.size === 'Groß'
          ? s === 'tablet'
            ? n
            : 8
          : c.size === 'Mittel'
            ? n / 2
            : Math.floor(n / 3),
    h: c.id === 'radar' ? 9 : c.id === 'year' ? 4 : c.size === 'Klein' ? 4 : 6,
  })
}
export function intersects(a: Box, b: Box) {
  return (
    a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
  )
}
// Reserve the active rectangle first. Place displaced cards in the nearest free row.
export function arrange(
  cards: Card[],
  s: Screen,
  active?: { key: string; box: Box },
  heights: Record<string, number> = {},
) {
  const placed = new Map<string, Box>()
  const rank = (c: Card) =>
    identity(c) === active?.key ? 0 : c.grid?.[s] ? 1 : 2
  for (const c of [...cards].sort((a, b) => rank(a) - rank(b))) {
    const key = identity(c)
    const saved = key === active?.key ? active.box : c.grid?.[s]
    const b = normalize(
      c,
      s,
      saved ?? {
        ...preset(c, s),
        ...(heights[key] ? { h: heights[key] } : {}),
      },
    )
    const others = [...placed.values()]
    if (others.some((a) => intersects(a, b))) {
      // Medium cards may fill a narrower gap until the user fixes a size.
      const widths =
        !saved && s === 'desktop' && c.size === 'Mittel' ? [b.w, 4] : [b.w]
      const rows = [...new Set([0, ...others.map((a) => a.y + a.h)])].sort(
        (a, b) => a - b,
      )
      search: for (const y of rows)
        for (const w of widths) {
          const xs = Array.from(
            { length: columns[s] - w + 1 },
            (_, x) => x,
          ).sort((a, d) => Math.abs(a - b.x) - Math.abs(d - b.x))
          for (const x of xs)
            if (!others.some((a) => intersects(a, { ...b, x, y, w }))) {
              Object.assign(b, { x, y, w })
              break search
            }
        }
    }
    placed.set(key, b)
  }
  return placed
}
