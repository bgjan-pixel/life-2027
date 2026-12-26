import type { Source } from './planner.ts'
import type { Removed } from './storage/schema.ts'
import type { Area, Space } from './personal.ts'

export type State = { data: Source; space: Space }
export type BinItem = { key: string; area: Area; title: string; date: string }
const identity = (kind: string, id: string) => kind + ':' + id
export function bin({ space, data }: State) {
  const items: BinItem[] = []
  for (const { deletedAt: date, row: r } of space.removed ?? []) {
    const key = identity(r.kind, r.value.id)
    switch (r.kind) {
      case 'task':
        items.push({
          date,
          key,
          area: r.value.source === 'school' ? 'school' : 'tasks',
          title: r.value.title,
        })
        break
      case 'habit':
        items.push({ date, key, area: 'habits', title: r.value.name })
        break
      case 'book':
        items.push({ date, key, area: 'reading', title: r.value.title })
        break
      case 'training':
        items.push({
          date,
          key,
          area: 'sport',
          title: [
            r.category?.name ??
              data.sportCategories.find((c) => c.id === r.value.categoryId)
                ?.name ??
              'Training',
            r.value.date,
            r.value.notes,
          ].join(' · '),
        })
        break
    }
  }
  for (const n of space.notes)
    if (n.deletedAt)
      items.push({
        date: n.deletedAt,
        key: identity('note', n.id),
        area: 'notes',
        title: n.title || n.text || n.items[0]?.text || 'Notiz',
      })
  for (const e of space.events ?? [])
    if (e.deletedAt)
      items.push({
        date: e.deletedAt,
        key: identity('event', e.id),
        area: 'calendar',
        title: e.title,
      })
  return items.sort((a, b) => b.date.localeCompare(a.date))
}
export function capture(
  before: Source,
  after: Source,
  space: Space,
  deletedAt: string,
): Space {
  const removed: Removed[] = []
  function missing<T extends { id: string }>(a: T[], b: T[]) {
    if (a === b) return []
    const ids = new Set(b.map((i) => i.id))
    return a.filter((i) => !ids.has(i.id))
  }
  for (const value of missing(before.tasks, after.tasks))
    removed.push({
      deletedAt,
      row: {
        kind: 'task',
        value,
        category: before.taskCategories.find((c) => c.id === value.categoryId),
        subject: before.school.subjects.find((c) => c.id === value.subjectId),
      },
    })
  for (const value of missing(before.habits, after.habits))
    removed.push({ deletedAt, row: { kind: 'habit', value } })
  for (const value of missing(before.sportActivities, after.sportActivities))
    removed.push({
      deletedAt,
      row: {
        kind: 'training',
        value,
        category: before.sportCategories.find((c) => c.id === value.categoryId),
      },
    })
  for (const value of missing(before.reading.books, after.reading.books))
    removed.push({ deletedAt, row: { kind: 'book', value } })
  if (!removed.length) return space
  if (
    removed.some((r) =>
      space.removed?.some(
        (v) => v.row.kind === r.row.kind && v.row.value.id === r.row.value.id,
      ),
    )
  )
    throw Error('Diese ID ist schon im Papierkorb.')
  return { ...space, removed: [...(space.removed ?? []), ...removed] }
}
function insert<T extends { id: string }>(rows: T[], value: T) {
  if (rows.some((r) => r.id === value.id))
    throw Error('ID bereits vergeben. Der Papierkorb bleibt unverändert.')
  return [...rows, value]
}
function linked<T extends { id: string }>(rows: T[], record?: T) {
  return record && !rows.some((v) => v.id === record.id)
    ? [...rows, record]
    : rows
}
export function recover(
  state: State,
  keys: string[],
  purge: boolean,
  now: string,
): State {
  const selected = new Set(keys)
  const data = { ...state.data },
    space = { ...state.space }
  space.removed = (space.removed ?? []).filter(({ row: r }) => {
    if (!selected.has(identity(r.kind, r.value.id))) return true
    if (!purge)
      switch (r.kind) {
        case 'task':
          data.tasks = insert(data.tasks, r.value)
          data.taskCategories = linked(data.taskCategories, r.category)
          data.school = {
            ...data.school,
            subjects: linked(data.school.subjects, r.subject),
          }
          break
        case 'habit':
          data.habits = insert(data.habits, r.value)
          break
        case 'training':
          data.sportActivities = insert(data.sportActivities, r.value)
          data.sportCategories = linked(data.sportCategories, r.category)
          break
        case 'book':
          data.reading = {
            ...data.reading,
            books: insert(data.reading.books, r.value),
          }
          break
      }
    return false
  })
  function restore<
    T extends {
      id: string
      deletedAt?: string
      revision: number
      updatedAt: string
    },
  >(items: T[], kind: string): T[] {
    return items.flatMap((v) =>
      !v.deletedAt || !selected.has(identity(kind, v.id))
        ? [v]
        : purge
          ? []
          : [
              {
                ...v,
                deletedAt: undefined,
                updatedAt: now,
                revision: v.revision + 1,
              },
            ],
    )
  }
  if(purge){
    // Keep anonymous completion facts for closed days, drop the original labels.
    if(space.plans)space.plans=space.plans.map(plan=>({
      ...plan,
      tasks:plan.tasks.map(t=>selected.has(identity('task',t.id))?{...t,title:'Gelöschte Aufgabe'}:t),
      habits:plan.habits.map(h=>{
        if(!selected.has(identity('habit',h.id)))return h
        const entries=new Set(h.entries)
        for(const d of space.habitDays??[])if(d.id===h.id&&d.created===h.createdAt){
          if(d.count)entries.add(d.date)
          else entries.delete(d.date)
        }
        return {...h,name:'Gelöschter Habit',entries:[...entries]}
      })
    }))
    if(space.habitDays)space.habitDays=space.habitDays.filter(d=>!selected.has(identity('habit',d.id)))
    space.rules=space.rules?.filter(r=>!selected.has(identity(r.kind,r.id)))
    if(space.notices)space.notices=Object.fromEntries(Object.entries(space.notices).filter(([key])=>{
      try{const [kind,id]=JSON.parse(key);return !selected.has(identity(kind,id))}catch{return true}
    }))
  }
  space.notes = restore(space.notes, 'note')
  if (space.events) space.events = restore(space.events, 'event')
  return { data, space }
}
type Change = { label: string; key: string; apply: (s: State) => State }
export const equal = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b)
export function changes(a: State, b: State): Change[] {
  const result: Change[] = []
  const changed=b.space.habitDays?.at(-1)
  if(changed&&a.space.habitDays!==b.space.habitDays){
    const same=(day:typeof changed)=>day.id===changed.id&&day.created===changed.created&&day.date===changed.date
    const old=a.space.habitDays?.find(same)
    if(!equal(old,changed))result.push({
      key:identity('habit',changed.id),label:'Habit geändert',
      apply(state){
        const days=state.space.habitDays??[]
        if(!equal(days.find(same),changed)||!state.data.habits.some(h=>h.id===changed.id&&h.createdAt===changed.created))
          throw Error('Neuerer Stand bleibt erhalten.')
        return {...state,space:{...state.space,habitDays:[...days.filter(d=>!same(d)),...(old?[old]:[])]}}
      }
    })
  }
  const previous = new Set(bin(a).map((v) => v.key))
  for (const item of bin(b))
    if (!previous.has(item.key))
      result.push({
        label: 'In den Papierkorb verschoben',
        key: item.key,
        apply: (s) => {
          if (!bin(s).some((v) => v.key === item.key && v.date === item.date))
            throw Error('Eintrag wurde bereits geändert.')
          return recover(s, [item.key], false, new Date().toISOString())
        },
      })
  function watch<T extends { id: string }>(
    kind: string,
    label: string,
    get: (s: State) => T[],
    put: (s: State, list: T[]) => State,
    match: (x: T, y: T) => boolean,
  ) {
    const old = get(a),
      next = get(b)
    if (old === next) return
    const byId = new Map(next.map((v) => [v.id, v]))
    for (const x of old) {
      const y = byId.get(x.id)
      if (!y || y === x || !match(x, y)) continue
      result.push({
        key: identity(kind, x.id),
        label,
        apply: (s) => {
          const rows = get(s)
          if (
            !equal(
              rows.find((i) => i.id === x.id),
              y,
            )
          )
            throw Error('Neuerer Stand bleibt erhalten.')
          return put(
            s,
            rows.map((i) => (i.id === x.id ? x : i)),
          )
        },
      })
    }
  }
  watch(
    'task',
    'Aufgabenstatus geändert',
    (s) => s.data.tasks,
    (s, tasks) => ({ ...s, data: { ...s.data, tasks } }),
    (x, y) => !equal(x.completionHistory, y.completionHistory),
  )
  watch(
    'habit',
    'Habit geändert',
    (s) => s.data.habits,
    (s, habits) => ({ ...s, data: { ...s.data, habits } }),
    (x, y) => !equal(x.entries, y.entries) || x.isArchived !== y.isArchived,
  )
  watch(
    'book',
    'Buchstatus geändert',
    (s) => s.data.reading.books,
    (s, books) => ({
      ...s,
      data: { ...s.data, reading: { ...s.data.reading, books } },
    }),
    (x, y) => x.status !== y.status || x.isArchived !== y.isArchived,
  )
  watch(
    'note',
    'Notizarchiv geändert',
    (s) => s.space.notes,
    (s, notes) => ({
      ...s,
      space: {
        ...s.space,
        notes: notes.map((n) => {
          const current = s.space.notes.find((v) => v.id === n.id)
          return current && current !== n
            ? {
                ...n,
                revision: current.revision + 1,
                updatedAt: new Date().toISOString(),
              }
            : n
        }),
      },
    }),
    (x, y) => x.archived !== y.archived && !y.deletedAt && !x.deletedAt,
  )
  for (const key of ['taskCategories', 'sportCategories'] as const)
    watch(
      key,
      'Kategorie geändert',
      (s) => s.data[key],
      (s, list) => ({ ...s, data: { ...s.data, [key]: list } }),
      (x, y) => x.archived !== y.archived,
    )
  return result
}
