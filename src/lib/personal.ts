import { z } from 'zod'
export const areaIds = [
  'school',
  'sport',
  'habits',
  'reading',
  'tasks',
  'notes',
  'statistics',
] as const
export const actionIds = [
  'task',
  'training',
  'note',
  'book',
  'habit',
  'exam',
  'homework',
  'grade',
  'learning',
  'timer',
] as const
export type Area = (typeof areaIds)[number]
export type Action = (typeof actionIds)[number]
const unique = (values: string[]) => new Set(values).size === values.length
const areas = z.array(z.enum(areaIds)).refine(unique)
const note = z
  .object({
    id: z.string().uuid(),
    title: z.string(),
    text: z.string(),
    color: z.string().regex(/^#[0-9a-f]{6}$/i),
    icon: z.string(),
    category: z.string(),
    pinned: z.boolean(),
    favorite: z.boolean(),
    archived: z.boolean(),
    deletedAt: z.iso.datetime().optional(),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
    revision: z.number().int().nonnegative(),
    items: z
      .array(
        z
          .object({
            id: z.string().uuid(),
            text: z.string(),
            done: z.boolean(),
          })
          .strict(),
      )
      .refine((a) => unique(a.map((i) => i.id))),
  })
  .strict()
export const spaceSchema = z
  .object({
    order: areas,
    hidden: areas,
    favorites: areas,
    actions: z.array(z.enum(actionIds)).max(4).refine(unique),
    notes: z.array(note).refine((a) => unique(a.map((n) => n.id))),
    revision: z.number().int().nonnegative(),
  })
  .strict()
export const ownerSchema = z.union([z.literal('guest'), z.string().uuid()])
export type Space = z.infer<typeof spaceSchema>
export type Note = z.infer<typeof note>
export function defaults(): Space {
  return {
    order: [...areaIds],
    hidden: [],
    favorites: [],
    actions: ['task', 'training', 'note'],
    notes: [],
    revision: 0,
  }
}
export function ordered(space: Space) {
  return [...new Set([...space.order, ...areaIds])].sort(
    (a, b) =>
      Number(space.favorites.includes(b)) - Number(space.favorites.includes(a)),
  )
}
export function move<T>(items: T[], index: number, delta: number) {
  const result = [...items]
  const to = index + delta
  if (index >= 0 && index < items.length && to >= 0 && to < items.length)
    result.splice(to, 0, ...result.splice(index, 1))
  return result
}
export function toggle<T>(items: T[], id: T) {
  return items.includes(id) ? items.filter((v) => v !== id) : [...items, id]
}
