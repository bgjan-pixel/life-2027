import {createTracker} from '../src/lib/trackerModel.ts'
import {arrange,columns,identity as cardKey,intersects,screenFor} from '../src/lib/grid.ts'
import {corrected,dayCount,recordDay,calculateHabitStreaks} from '../src/lib/habitDays.ts'
import {calculateHabitProgress} from '../src/lib/habitCalculations.ts'
import {habitStatistics} from '../src/lib/statistics.ts'

import { syntheticData } from './syntheticData.ts'
import {editFrequency,frequencyForDate} from '../src/lib/frequency.ts'
import {getScheduledDates} from '../src/lib/taskRecurrence.ts'
import {schedule,mark,pending,quiet,before} from '../src/lib/alerts.ts'
import {initialPrefs,type Rule,type Focus} from '../src/lib/personal.ts'
import {completeFocus,pauseFocus} from '../src/lib/focusTimer.ts'
import {bin,capture,changes,recover,type State} from '../src/lib/recovery.ts'
import {project,review,schoolWeek,calendarWeek,alternating} from '../src/lib/planner.ts'
import {standard,widget} from '../src/lib/personal.ts'
import {defaults,move,spaceSchema,type Note} from '../src/lib/personal.ts'
import {navigation,resolvePage,visibleActions} from '../src/lib/modules.ts'
import {timerState,saveFocus} from '../src/lib/focusTimer.ts'
import {iconInk} from '../src/lib/iconInk.ts'
import {sports} from '../src/data/templates.ts'
import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createLocalStorageAdapter,
  CURRENT_SCHEMA_VERSION,
} from '../src/lib/storage.ts'
import {
  CURRENT_STORAGE_KEY,
  LEGACY_STORAGE_KEYS,
} from '../src/lib/storage/persistence.ts'
import { migrateAppData } from '../src/lib/storage/migrations.ts'
import type { AppData } from '../src/lib/storage/schema.ts'

class MemoryStorage {
  readonly values = new Map<string, string>()
  failSetPrefixes: string[] = []
  failGetPrefixes: string[] = []

  get length(): number {
    return this.values.size
  }

  key(index: number): string | null {
    return [...this.values.keys()][index] ?? null
  }

  getItem(key: string): string | null {
    if (this.failGetPrefixes.some((prefix) => key.startsWith(prefix))) {
      throw new Error('Storage unavailable')
    }
    return this.values.get(key) ?? null
  }

  setItem(key: string, value: string): void {
    if (this.failSetPrefixes.some((prefix) => key.startsWith(prefix))) {
      throw new Error('Storage full')
    }
    this.values.set(key, value)
  }

  removeItem(key: string): void {
    this.values.delete(key)
  }
}

function seedLegacy(storage: MemoryStorage, data: AppData): void {
  storage.setItem(
    LEGACY_STORAGE_KEYS.habits,
    JSON.stringify(data.habits),
  )
  storage.setItem(
    LEGACY_STORAGE_KEYS.tasks,
    JSON.stringify(data.tasks),
  )
  storage.setItem(
    LEGACY_STORAGE_KEYS.taskCategories,
    JSON.stringify(data.taskCategories),
  )
  storage.setItem(
    LEGACY_STORAGE_KEYS.sportCategories,
    JSON.stringify(data.sportCategories),
  )
  storage.setItem(
    LEGACY_STORAGE_KEYS.sportActivities,
    JSON.stringify(data.sportActivities),
  )
  storage.setItem(
    LEGACY_STORAGE_KEYS.school,
    JSON.stringify(data.school),
  )
  storage.setItem(
    LEGACY_STORAGE_KEYS.reading,
    JSON.stringify(data.reading),
  )
}

test('migriert bisherige LocalStorage-Daten mit Sicherung', () => {
  const storage = new MemoryStorage()
  const data = syntheticData()
  seedLegacy(storage, data)

  const adapter = createLocalStorageAdapter(storage)
  const status = adapter.initialize()

  assert.equal(status.state, 'ready')
  assert.equal(status.schemaVersion, CURRENT_SCHEMA_VERSION)
  assert.ok(storage.getItem(CURRENT_STORAGE_KEY))
  assert.ok(
    [...storage.values.keys()].some((key) =>
      key.startsWith('life-2027.migration-backup.v1.'),
    ),
  )

  const migrated = adapter.loadData()
  assert.deepEqual(migrated?.habits[0].frequencyHistory, data.habits[0].frequencyHistory)
  assert.deepEqual(migrated?.tasks[0].completionHistory, data.tasks[0].completionHistory)
  assert.equal(migrated?.school.grades[0].examId, 'exam-a')
  assert.equal(migrated?.school.exams[0].linkedGradeId, 'grade-a')
  assert.deepEqual(migrated?.reading.books[0].progressHistory, data.reading.books[0].progressHistory)
})

test('wiederholte Migration erzeugt keine doppelte Einträge', () => {
  const data = syntheticData()
  data.habits[0].entries.push('2027-01-01')
  data.tasks[0].completionHistory.push({
    occurrenceDate: '2027-01-11',
    completedAt: '2027-01-12T12:00:00.000Z',
  })
  data.reading.books[0].progressHistory.push({
    id: 'progress-b',
    page: 30,
    date: '2027-01-15',
    createdAt: '2027-01-16T10:00:00.000Z',
  })

  const once = migrateAppData(data, 1)
  const twice = migrateAppData(once, 1)

  assert.equal(once.habits[0].entries.length, 2)
  assert.equal(once.tasks[0].completionHistory.length, 1)
  assert.equal(once.reading.books[0].progressHistory.length, 1)
  assert.deepEqual(twice, once)
})

test('bewusst leere Daten werden nicht durch Beispiele ersetzt', () => {
  const storage = new MemoryStorage()
  storage.setItem(LEGACY_STORAGE_KEYS.habits, '[]')
  storage.setItem(LEGACY_STORAGE_KEYS.sportCategories, '[]')

  const adapter = createLocalStorageAdapter(storage)
  adapter.initialize()

  assert.deepEqual(adapter.loadHabits(), [])
  assert.deepEqual(adapter.loadSportCategories(), [])
})

test('beschädigtes JSON sperrt Speicher und bleibt unverändert', () => {
  const storage = new MemoryStorage()
  const raw = '{invalid'
  storage.setItem(CURRENT_STORAGE_KEY, raw)
  const adapter = createLocalStorageAdapter(storage)

  adapter.initialize()

  assert.equal(adapter.getStatus().state, 'invalid')
  assert.equal(adapter.loadData(), null)
  adapter.saveHabits([])
  assert.equal(storage.getItem(CURRENT_STORAGE_KEY), raw)
})

test('unbekannte Schema-Version wird nicht überschrieben', () => {
  const storage = new MemoryStorage()
  const raw = JSON.stringify({
    schemaVersion: 999,
    updatedAt: '2027-01-01T00:00:00.000Z',
    data: {},
  })
  storage.setItem(CURRENT_STORAGE_KEY, raw)
  const adapter = createLocalStorageAdapter(storage)

  adapter.initialize()

  assert.equal(adapter.getStatus().state, 'unknown-version')
  assert.equal(storage.getItem(CURRENT_STORAGE_KEY), raw)
})

test('Speicherfehler werden sichtbar und blockieren weitere Schreibvorgänge', () => {
  const storage = new MemoryStorage()
  storage.failSetPrefixes.push(CURRENT_STORAGE_KEY)
  const adapter = createLocalStorageAdapter(storage)

  adapter.saveHabits([])

  assert.equal(adapter.getStatus().state, 'blocked')
  assert.equal(adapter.loadData(), null)
})

test('Speicherstatus-Abonnements erhalten Fehlerstatusänderungen', () => {
  const storage = new MemoryStorage()
  storage.failSetPrefixes.push(CURRENT_STORAGE_KEY)
  const adapter = createLocalStorageAdapter(storage)
  const statuses: ReturnType<typeof adapter.getStatus>[] = []

  const unsubscribe = adapter.subscribeStatus(() => {
    statuses.push(adapter.getStatus())
  })
  adapter.saveHabits([])

  assert.equal(statuses.length > 0, true)
  assert.equal(statuses.at(-1)?.state, 'blocked')
  assert.equal(statuses.at(-1)?.issue?.code, 'storage-unavailable')
  assert.equal(adapter.getStatus(), adapter.getStatus())

  unsubscribe()
})

test('Export und anschließender Import erhalten alle historischen Daten', () => {
  const sourceStorage = new MemoryStorage()
  const source = createLocalStorageAdapter(sourceStorage)
  source.saveData(syntheticData())
  const text = source.exportData()

  const targetStorage = new MemoryStorage()
  const target = createLocalStorageAdapter(targetStorage)
  const preview = target.previewImport(text)
  target.importData(text)

  assert.equal(preview.schemaVersion, CURRENT_SCHEMA_VERSION)
  assert.deepEqual(target.loadData(), source.loadData())
  assert.equal(
    target.loadData()?.tasks[0].completionHistory[0].occurrenceDate,
    '2027-01-11',
  )
})

test('ungültige Backup-Dateien werden abgelehnt', () => {
  const adapter = createLocalStorageAdapter(new MemoryStorage())

  assert.throws(() => adapter.previewImport('{invalid'))
  assert.throws(() =>
    adapter.previewImport(
      JSON.stringify({
        schemaVersion: 999,
        exportedAt: '2027-01-01T00:00:00.000Z',
        data: {},
      }),
    ),
  )
  assert.throws(() =>
    adapter.previewImport(
      JSON.stringify({
        schemaVersion: CURRENT_SCHEMA_VERSION,
        exportedAt: '2027-01-01T00:00:00.000Z',
        data: { habits: 'ungültig' },
      }),
    ),
  )
})

test('fehlgeschlagener Import lässt aktuelle Daten unverändert', () => {
  const storage = new MemoryStorage()
  const adapter = createLocalStorageAdapter(storage)
  adapter.saveData(syntheticData())
  const currentRaw = storage.getItem(CURRENT_STORAGE_KEY)
  const text = adapter.exportData()

  storage.failSetPrefixes.push(CURRENT_STORAGE_KEY)
  assert.throws(() => adapter.importData(text))
  assert.equal(storage.getItem(CURRENT_STORAGE_KEY), currentRaw)
})

test('fehlgeschlagene Sicherung verhindert Datenexport', () => {
  const storage = new MemoryStorage()
  const adapter = createLocalStorageAdapter(storage)
  adapter.saveData(syntheticData())
  storage.failSetPrefixes.push('life-2027.export-backup.v2.')

  assert.throws(() => adapter.exportData())
  assert.equal(adapter.getStatus().state, 'blocked')
})

test('fehlgeschlagene Migration lässt ursprüngliche Daten unverändert', () => {
  const storage = new MemoryStorage()
  const data = syntheticData()
  seedLegacy(storage, data)
  const original = storage.getItem(LEGACY_STORAGE_KEYS.habits)
  storage.failSetPrefixes.push(CURRENT_STORAGE_KEY)

  const adapter = createLocalStorageAdapter(storage)
  adapter.initialize()

  assert.equal(adapter.getStatus().state, 'blocked')
  assert.equal(storage.getItem(LEGACY_STORAGE_KEYS.habits), original)
})

test('v2 sichert den Originaltext vor dem Upgrade und bewahrt laufende Timer',()=>{
 const storage=new MemoryStorage()
 const data=syntheticData()
 const updatedAt='2027-01-01T10:00:00.000Z'
 data.school.timer={subjectId:'subject-a',running:true,startedAt:updatedAt,accumulatedSeconds:15}
 const raw=JSON.stringify({schemaVersion:2,updatedAt,data})
 storage.setItem(CURRENT_STORAGE_KEY,raw)
 storage.failSetPrefixes=['life-2027.migration-backup.v2.']
 assert.equal(createLocalStorageAdapter(storage).isBlocked(),true)
 assert.equal(storage.getItem(CURRENT_STORAGE_KEY),raw)
 storage.failSetPrefixes=[]
 const loaded=createLocalStorageAdapter(storage).loadData()!
 assert.deepEqual(loaded.school.timer,{...data.school.timer,mode:'stopwatch'})
 assert.ok([...storage.values.values()].includes(raw))
 assert.equal(timerState(loaded.school.timer!,Date.parse(updatedAt)+60000).studied,75)
})

test('Lernphasen deckeln die echte Lernzeit und Pausen zählen nicht mit',()=>{
 const data=syntheticData().school
 const time=Date.parse('2027-01-01T10:00:00Z')
 for(const [mode,minutes,rest] of [['pomodoro',25,5],['deep',50,10],['custom',7,2]] as const){
 const timer={subjectId:'subject-a',running:true,startedAt:new Date(time).toISOString(),mode,focusMinutes:7,breakMinutes:2,accumulatedSeconds:0}
 const inside=timerState(timer,time+minutes*60000+1000)
 assert.equal(inside.onBreak,true)
 assert.equal(inside.studied,minutes*60)
 const end=time+(minutes+rest+80)*60000
 assert.ok(timerState(timer,end).finished)
 const next=saveFocus({...data,timer},end,'focus')
 assert.equal(next.learningSessions.at(-1)?.durationMinutes,minutes)
 assert.equal(saveFocus(next,end,'focus2'),next)
 assert.equal(timerState({...timer,running:false,accumulatedSeconds:25},end).studied,25)
 }
})

test('Sportvorlagen, kontrastreiche Symbolfarbe und Archiv bleiben kompatibel',()=>{
 assert.equal(sports.length,43)
 assert.equal(new Set(sports.map(s=>s.name)).size,43)
 assert.equal(iconInk('#F8F6FB'),'#15101b')
 assert.equal(iconInk('#15101b'),'#ffffff')
 const storage=new MemoryStorage()
 const data=syntheticData()
 data.sportCategories.push({id:'mine',name:'Aktivität',color:'#F8F6FB',icon:'Bike',isStandard:false,archived:true})
 createLocalStorageAdapter(storage).saveData(data)
 assert.deepEqual(createLocalStorageAdapter(storage).loadSportCategories(),data.sportCategories)
})

test('v2-Import erhält das Abschlussdatum und v3 exportiert Sportarchiv und Timermodus',()=>{
 const data=syntheticData()
 const adapter=createLocalStorageAdapter(new MemoryStorage())
 const exportedAt='2026-12-25T10:00:00.000Z'
 const migrated=adapter.previewImport(JSON.stringify({schemaVersion:2,exportedAt,data})).data
 assert.deepEqual(migrated.reading,data.reading)
 assert.equal(migrated.school.timer?.mode,'stopwatch')
 migrated.school.timer={...migrated.school.timer!,mode:'custom',focusMinutes:41,breakMinutes:8,topic:'Übung'}
 migrated.sportCategories[0].archived=true
 adapter.saveData(migrated)
 assert.deepEqual(adapter.previewImport(adapter.exportData()).data,migrated)
})

test('Navigation, Favoriten und Aktionen folgen demselben Profil',()=>{
 const s=defaults()
 assert.deepEqual(visibleActions(s),['task','training','note'])
 s.actions.push('book')
 for(const actions of [[...s.actions,'grade'],['task','task']])assert.equal(spaceSchema.safeParse({...s,actions}).success,false)
 s.hidden=['sport','tasks']
 s.favorites=['notes']
 assert.deepEqual(visibleActions(s),['note','book'])
 assert.equal(navigation(s)[1].id,'notes')
 assert.equal(resolvePage('tasks',s),'dashboard')
 assert.equal(resolvePage('school',s),'school')
 assert.equal(resolvePage('settings',s),'settings')
 s.hidden=[]
 assert.deepEqual(visibleActions(s),s.actions)
 assert.deepEqual(move(s.actions,1,-1),['training','task','note','book'])
})
test('Notizen samt Checkliste und Einstellungen bleiben im Profil, auch bei Import und Reset',()=>{
 const disk=new MemoryStorage()
 const repo=createLocalStorageAdapter(disk)
 const a=crypto.randomUUID(),b=crypto.randomUUID()
 const now=new Date().toISOString()
 const note:Note={id:crypto.randomUUID(),color:'#abcdef',icon:'Book',title:'Test',text:'Fiktiv',category:'Probe',pinned:true,favorite:true,archived:true,createdAt:now,updatedAt:now,revision:1,items:[{id:crypto.randomUUID(),text:'Test',done:true}]}
 const first=defaults()
 first.notes.push(note)
 first.hidden=['tasks']
 repo.saveData({...syntheticData(),spaces:{[a]:first}},a)
 const backup=repo.exportData(a)
 assert.equal(repo.loadData(b)?.spaces,undefined)
 assert.equal(repo.exportData(b).includes(note.id),false)
 assert.throws(()=>repo.previewImport(backup,b))
 repo.saveData({...syntheticData(),spaces:{[b]:defaults()}},b)
 repo.saveHabits([])
 assert.deepEqual(createLocalStorageAdapter(disk).loadData(a)?.spaces?.[a],first)
 repo.resetData(a)
 assert.equal(repo.loadData(a)?.spaces,undefined)
 repo.importData(backup,a)
 assert.deepEqual(repo.loadData(a)?.spaces?.[a],first)
 assert.deepEqual(repo.loadData(b)?.spaces?.[b],defaults())
})
test('Ein veralteter Tab kann neuere Notizen nicht ersetzen',()=>{
 const disk=new MemoryStorage()
 const repo=createLocalStorageAdapter(disk),other=createLocalStorageAdapter(disk)
 const data=syntheticData()
 repo.saveData(data)
 other.initialize()
 repo.saveData({...data,spaces:{guest:{...defaults(),revision:1}}})
 assert.throws(()=>other.saveData({...data,spaces:{guest:defaults()}}))
 assert.equal(createLocalStorageAdapter(disk).loadData()?.spaces?.guest.revision,1)
})

test('Persönliche Änderungen lassen neuere Tracker aus einem zweiten Tab intakt',()=>{
 const disk=new MemoryStorage()
 const repo=createLocalStorageAdapter(disk),other=createLocalStorageAdapter(disk)
 repo.saveData(syntheticData())
 other.initialize()
 repo.saveHabits([])
 other.saveSpace('guest',{...defaults(),revision:1})
 assert.deepEqual(createLocalStorageAdapter(disk).loadHabits(),[])
})

test('Schema 5 erhält das Layout bei Migration, Profilwechsel und Wiederherstellung',()=>{
 const disk=new MemoryStorage(), repo=createLocalStorageAdapter(disk)
 const space={...defaults(),layout:[widget('pins'),...standard],onboarded:true,theme:'Rosé' as const,mode:'Dunkel' as const}
 assert.equal(spaceSchema.safeParse({...space,layout:[...standard,...standard]}).success,false)
 repo.saveData({...migrateAppData(syntheticData(),4),spaces:{guest:space}})
 const backup=repo.exportData()
 repo.resetData()
 repo.importData(backup)
 assert.deepEqual(repo.loadData()?.spaces?.guest,space)
})

test('Kalender projiziert Serien, doppelte Tage, A/B-Wochen und Ferien ohne Trainingsbuchung',()=>{
 const d=syntheticData(),s=defaults()
 s.weekAnchor='2027-01-11'
 s.events=[{id:crypto.randomUUID(),title:'Plan',date:'2027-01-11',end:'2027-01-12',time:'11:15',repeat:'daily',training:true,category:'Test',priority:'medium',revision:1,updatedAt:new Date().toISOString()}]
 d.school.timetable=[{id:'slot',weekday:1,week:'A',subjectId:'subject-a',startTime:'08:00',endTime:'09:00',createdAt:new Date().toISOString()}]
 d.school.holidays=[]
 const range={start:'2027-01-11',end:'2027-01-18'}
 const rows=project(d,s,range)
 assert.equal(rows.filter(r=>r.kind==='event').length,8)
 assert.equal(rows.filter(r=>r.kind==='task').length,2)
 assert.equal(rows.filter(r=>r.kind==='timetable').length,1)
 assert.equal(schoolWeek(new Date(2027,0,18),s),'B')
 d.school.holidays=[{name:'Frei',id:'h',startDate:range.start,endDate:range.end,isManual:true}]
 assert.ok(!project(d,s,range).some(r=>r.kind==='timetable'))
 assert.ok(review(d,s,range.start,new Date(2027,0,19)).includes('1 Training · 45 min'))
 s.hidden=['sport','school']
 assert.ok(!project(d,s).some(v=>s.hidden.includes(v.area)))
 assert.ok(!project(d,s,range).some(v=>v.kind==='event'))
 const repo=createLocalStorageAdapter(new MemoryStorage())
 repo.saveData({...d,spaces:{guest:s}})
 assert.deepEqual(repo.previewImport(repo.exportData()).data.spaces?.guest.events,s.events)
})

const removedAt='2027-01-19T13:00:00.000Z'
function trashed(){
 const data=syntheticData()
 data.tasks.push({...data.tasks[0],source:undefined,subjectId:undefined,id:'regular',title:'Privat'})
 const after={...data,tasks:[],habits:[],sportActivities:[],reading:{...data.reading,books:[]}}
 const space=capture(data,after,defaults(),removedAt)
 space.notes=[{id:crypto.randomUUID(),title:'Notiz',text:'Probe',icon:'Book',color:'#abcdef',category:'Test',archived:true,favorite:true,pinned:false,revision:1,items:[],deletedAt:removedAt,createdAt:removedAt,updatedAt:removedAt}]
 space.events=[{id:crypto.randomUUID(),title:'Probe',date:'2027-01-11',end:'2027-01-11',training:false,priority:'medium',category:'Test',repeat:'weekly',revision:2,updatedAt:removedAt,deletedAt:removedAt}]
 return {data:after,space,original:data}
}
test('Sieben Papierkorbtypen ohne aktive Treffer, Serien- und Fortschrittsdaten bleiben vollständig',()=>{
 const s=trashed()
 const keys=bin(s).map(v=>v.key)
 assert.equal(keys.length,7)
 assert.deepEqual(project(s.data,s.space).filter(v=>v.kind!=='subject'&&v.kind!=='exam'),[])
 assert.ok(review(s.data,s.space,'2027-01-11',new Date(2027,0,20)).includes('0 Trainings · 0 min'))
 const restored=recover(s,keys,false,removedAt)
 assert.deepEqual(restored.data,s.original)
 assert.equal(restored.space.notes[0].archived,true)
 assert.equal(restored.space.events?.[0].deletedAt,undefined)
 assert.equal(bin(restored).length,0)
 assert.ok(review(restored.data,restored.space,'2027-01-11',new Date(2027,0,20)).includes('1 Training · 45 min'))
 assert.equal(project(restored.data,restored.space,{start:'2027-01-11',end:'2027-01-18'}).filter(v=>v.kind==='task').length,4)
})
test('Wiederherstellung ergänzt fehlende Referenzen und respektiert archivierte Kategorien',()=>{
 const s=trashed()
 s.data.sportCategories=[]
 s.data.school={...s.data.school,subjects:[]}
 s.data.taskCategories=[{...s.data.taskCategories[0],archived:true}]
 const result=recover(s,['task:task-a','training:sport-a'],false,removedAt)
 assert.deepEqual(result.data.sportCategories,s.original.sportCategories)
 assert.deepEqual(result.data.school.subjects,s.original.school.subjects)
 assert.equal(result.data.taskCategories[0].archived,true)
 assert.equal(bin(result).length,5)
 assert.throws(()=>recover({...s,data:s.original},['task:task-a'],false,removedAt),/ID/)
 assert.equal(bin(s).length,7)
})
test('Endgültiges Löschen verändert nur die Auswahl, auch bei erneutem Laden',()=>{
 const s=trashed(),disk=new MemoryStorage(),owner=crypto.randomUUID()
 const selected=recover(s,['task:task-a'],true,removedAt)
 assert.equal(bin(selected).length,6)
 const repo=createLocalStorageAdapter(disk)
 repo.commitProfile(owner,{...selected.data,spaces:{[owner]:selected.space}})
 assert.equal(repo.loadData()?.spaces,undefined)
 assert.equal(repo.exportData().includes('Testbuch'),false)
 const exported=repo.exportData(owner)
 assert.throws(()=>repo.importData(exported,crypto.randomUUID()))
 repo.resetData(owner)
 repo.importData(exported,owner)
 const space=createLocalStorageAdapter(disk).loadData(owner)!.spaces![owner]
 const state={data:selected.data,space}
 assert.equal(bin(state).length,6)
 const empty=recover(state,bin(state).map(v=>v.key),true,removedAt)
 assert.equal(bin(empty).length,0)
 assert.equal(empty.data.tasks.length,0)
 assert.equal(empty.space.notes.length,0)
 assert.equal(empty.space.events?.length,0)
})
test('Mehrere Rücknahmen lassen fremde Änderungen bestehen und blockieren veraltete Werte',()=>{
 const a:State={data:syntheticData(),space:defaults()}
 const b=structuredClone(a)
 b.data.tasks[0].completionHistory=[]
 const c=structuredClone(b)
 c.data.habits[0].entries=[]
 const t=changes(a,b)[0],h=changes(b,c)[0]
 assert.deepEqual(h.apply(t.apply(c)),a)
 assert.deepEqual(t.apply(h.apply(c)),a)
 const newer=structuredClone(c)
 newer.data.tasks[0].title='Neu'
 assert.throws(()=>t.apply(newer),/Neuerer/)
 const deleted=trashed()
 const undo=changes({data:deleted.original,space:defaults()},deleted).find(v=>v.key==='book:book-a')!
 const restored=undo.apply(deleted)
 assert.deepEqual(restored.data.reading,deleted.original.reading)
 assert.throws(()=>undo.apply(restored))
})
test('Schema 6 auf aktuelle Version, Schreibfehler und fremder Tab lassen den letzten intakten Bestand erhalten',()=>{
 const disk=new MemoryStorage(),s=trashed()
 disk.setItem(CURRENT_STORAGE_KEY,JSON.stringify({schemaVersion:6,updatedAt:removedAt,data:s.original}))
 const repo=createLocalStorageAdapter(disk),other=createLocalStorageAdapter(disk)
 repo.initialize();other.initialize()
 assert.equal(JSON.parse(disk.getItem(CURRENT_STORAGE_KEY)!).schemaVersion,CURRENT_SCHEMA_VERSION)
 assert.ok([...disk.values.keys()].some(k=>k.includes('migration-backup.v6.')))
 repo.commitProfile('guest',{...s.data,spaces:{guest:s.space}})
 assert.throws(()=>other.commitProfile('guest',s.original))
 const before=disk.getItem(CURRENT_STORAGE_KEY)
 disk.failSetPrefixes=[CURRENT_STORAGE_KEY]
 assert.throws(()=>repo.commitProfile('guest',s.original))
 assert.equal(disk.getItem(CURRENT_STORAGE_KEY),before)
})

test('Status, Archiv und Kategorien lassen sich auf den vorherigen Inhalt zurücksetzen',()=>{
 const s=trashed()
 const a:State={data:s.original,space:recover(s,bin(s).map(v=>v.key),false,removedAt).space}
 const b=structuredClone(a)
 b.data.reading.books[0].status='read'
 b.data.reading.books[0].completionDate='2027-01-19'
 b.data.taskCategories[0].archived=true
 b.data.sportCategories[0].archived=true
 b.space.notes[0].archived=false
 const history=changes(a,b)
 assert.equal(history.length,4)
 const restored=history.reduce((s,change)=>change.apply(s),b)
 assert.deepEqual(restored.data,a.data)
 assert.equal(restored.space.notes[0].archived,true)
 assert.ok(restored.space.notes[0].revision>b.space.notes[0].revision)
})

const moment=+new Date(2027,0,18,10,0)
const taskRule:Rule={id:'task-a',kind:'task',since:+new Date(2027,0,10),offsets:[0,5],clock:'10:00'}
test('Erinnerungen für Hausaufgaben folgen der Serie und überspringen abgeschlossene Vorkommen',()=>{
 const d=syntheticData(),s=defaults()
 s.rules=[taskRule]
 const rows=schedule(d,s,moment)
 assert.equal(rows[0].entry.date,'2027-01-18')
 assert.equal(pending(rows,moment).length,2)
 const sent=mark(s,rows.map(r=>r.key),{sent:moment})
 assert.equal(pending(schedule(d,sent,moment),moment).length,0)
 const delayed=mark(sent,[rows[0].key],{snooze:moment+300000,sent:undefined})
 assert.equal(pending(schedule(d,delayed,moment),moment).length,0)
 assert.equal(pending(schedule(d,delayed,moment+300000),moment+300000).length,1)
 assert.equal(d.tasks[0].dueDate,'2027-01-11')
 s.hidden=['school']
 assert.equal(schedule(d,s,moment).length,0)
 s.hidden=[]
 s.alerts={...initialPrefs,blocked:['task']}
 assert.equal(schedule(d,s,moment).length,0)
 s.alerts={...initialPrefs,muted:['school']}
 assert.equal(schedule(d,s,moment).length,0)
 assert.equal(schedule({...d,tasks:[]},{...s,alerts:initialPrefs},moment).length,0)
})
test('Einmalige Zeitpunkte kollidieren nicht mit relativen Erinnerungen, Ruhezeiten über Mitternacht',()=>{
 const d=syntheticData(),s=defaults()
 d.tasks[0].recurrence={type:'once'}
 d.tasks[0].dueDate='2027-01-18'
 s.rules=[{...taskRule,offsets:[0],custom:'2027-01-18T10:00'}]
 assert.equal(schedule(d,s,moment).length,1)
 assert.equal(schedule(d,mark(s,schedule(d,s,moment).map(v=>v.key),{removed:true}),moment).length,0)
 const p={...initialPrefs,from:'22:00',until:'07:00'}
 assert.ok(quiet(p,new Date(2027,0,18,23)))
 assert.ok(quiet(p,new Date(2027,0,19,6)))
 assert.ok(!quiet(p,new Date(2027,0,19,7)))
 assert.equal(new Date(before('2027-03-28','10:00',1440)).getHours(),10)
})
test('Historische Frequenzen, archivierte Habits und Kalender-Serien',()=>{
 const d=syntheticData(),s=defaults()
 const h=d.habits[0]
 h.frequencyHistory[1].frequency={type:'weekdays',weekdays:[1]}
 s.rules=[{...taskRule,kind:'habit',id:h.id,offsets:[0],since:+new Date(2027,0,1)}]
 const rows=schedule(d,s,moment)
 assert.equal(rows[0].entry.date,'2027-01-03')
 assert.ok(rows.some(v=>v.entry.date==='2027-01-18'))
 assert.ok(!rows.some(v=>v.entry.date==='2027-01-19'))
 h.isArchived=true
 assert.equal(schedule(d,s,moment).length,0)
 const event=trashed().space.events![0]
 s.events=[{...event,deletedAt:undefined}]
 s.rules=[{...taskRule,kind:'event',id:event.id,offsets:[0]}]
 assert.equal(pending(schedule(d,s,moment),moment).length,2)
 s.events[0].deletedAt=removedAt
 assert.equal(schedule(d,s,moment).length,0)
})
function focusFixture():Focus{return {id:crypto.randomUUID(),mode:'pomodoro',subjectId:'',running:true,startedAt:new Date(moment).toISOString(),accumulatedSeconds:0}}
test('Fokus ohne Schule, dauerhafte Pause und einmaliger Aufgabenabschluss',()=>{
 const d=syntheticData(),s=defaults(),t=focusFixture()
 s.hidden=['school']
 d.tasks[0].source=undefined
 s.focus=pauseFocus({...t,taskId:'task-a',occurrence:'2027-01-18'},moment+1600000,true)
 const disk=new MemoryStorage(),repo=createLocalStorageAdapter(disk)
 repo.saveData({...d,spaces:{guest:s}})
 const restored=createLocalStorageAdapter(disk).loadData()!.spaces!.guest
 const result=completeFocus({data:d,space:restored},t.id,moment+5000000,true)
 assert.equal(result.space.sessions![0].seconds,1500)
 assert.equal(result.space.sessions![0].rest,100)
 assert.equal(result.data.school.learningSessions.length,d.school.learningSessions.length)
 assert.equal(result.data.tasks[0].completionHistory.length,2)
 assert.equal(completeFocus(result,t.id,moment+6000000,true),result)
})
test('Explizite Fachzuordnung und allgemeiner Fokus bleiben getrennt',()=>{
 const data=syntheticData(),space=defaults()
 const t=focusFixture()
 space.focus=t
 const general=completeFocus({data,space},t.id,moment+90000,false)
 assert.equal(general.data.school.learningSessions.length,data.school.learningSessions.length)
 space.focus={...t,subjectId:'subject-a'}
 const study=completeFocus({data,space},t.id,moment+90000,false)
 assert.equal(study.data.school.learningSessions.length,data.school.learningSessions.length+1)
 assert.equal(study.data.school.learningSessions.at(-1)?.durationMinutes,2)
})
test('Schema 7 → 8 sichert Original, isoliert Fokus und exportiert Regeln samt Zustellstand',()=>{
 const disk=new MemoryStorage(),s=defaults()
 disk.setItem(CURRENT_STORAGE_KEY,JSON.stringify({schemaVersion:7,updatedAt:removedAt,data:syntheticData()}))
 const repo=createLocalStorageAdapter(disk)
 const d=repo.loadData()!
 assert.ok([...disk.values.keys()].some(k=>k.includes('migration-backup.v7.')))
 s.rules=[taskRule];s.focus=focusFixture()
 const state=mark(s,['test'],{read:true,sent:moment})
 repo.saveData({...d,spaces:{guest:state}})
 const text=repo.exportData()
 repo.resetData();repo.importData(text)
 assert.deepEqual(repo.loadData()?.spaces?.guest,state)
 assert.equal(repo.loadData(crypto.randomUUID())?.spaces,undefined)
 assert.equal(spaceSchema.safeParse({...s,focus:{...s.focus,startedAt:undefined}}).success,false)
 assert.equal(spaceSchema.safeParse({...s,rules:[taskRule,taskRule]}).success,false)
})

test('Zwei Tabs gleichen Zustellstatus ab und können keinen veralteten Stand überschreiben',()=>{
 const disk=new MemoryStorage(),a=createLocalStorageAdapter(disk),b=createLocalStorageAdapter(disk)
 const data=syntheticData(),space=defaults()
 space.rules=[taskRule]
 a.saveData({...data,spaces:{guest:space}})
 b.initialize()
 const due=pending(schedule(data,space,moment),moment)
 const sent={...mark(space,due.map(n=>n.key),{sent:moment}),revision:1}
 a.commitProfile('guest',{...data,spaces:{guest:sent}})
 assert.throws(()=>b.commitProfile('guest',{...data,spaces:{guest:space}}))
 const latest=b.refreshNotices('guest')!
 assert.equal(pending(schedule(data,latest,moment),moment).length,0)
})

test('Alte Serien springen zum sichtbaren Zeitraum und behalten Monatsende und Intervall',()=>{
 assert.deepEqual(getScheduledDates({dueDate:'2000-01-31',recurrence:{type:'monthly'}},'2028-02-01','2028-03-31'),['2028-02-29','2028-03-31'])
 assert.deepEqual(getScheduledDates({dueDate:'2000-02-29',recurrence:{type:'yearly'}},'2027-01-01','2028-12-31'),['2027-02-28','2028-02-29'])
 assert.deepEqual(getScheduledDates({dueDate:'2027-03-21',recurrence:{type:'custom',unit:'days',interval:7}},'2027-03-27','2027-04-04'),['2027-03-28','2027-04-04'])
})
test('Alle lokalen Versionen 2 bis 10 erhalten Aufgaben, Habit-Historie, Noten und Lesefortschritt',()=>{
 for(let schemaVersion=2;schemaVersion<=CURRENT_SCHEMA_VERSION;schemaVersion++){
 const disk=new MemoryStorage(),data=syntheticData()
 const raw=JSON.stringify({schemaVersion,updatedAt:removedAt,data})
 disk.setItem(CURRENT_STORAGE_KEY,raw)
 const adapter=createLocalStorageAdapter(disk)
 const loaded=adapter.loadData()!
 assert.deepEqual(loaded.tasks,data.tasks)
 assert.deepEqual(loaded.habits,data.habits)
 assert.deepEqual(loaded.school.grades,data.school.grades)
 assert.deepEqual(loaded.reading,data.reading)
 if(schemaVersion<CURRENT_SCHEMA_VERSION)assert.ok([...disk.values.values()].includes(raw))
 }
})
test('Große Bibliothek und Aufgabenliste überstehen Export, Import und Papierkorb',()=>{
 const data=syntheticData(),disk=new MemoryStorage(),repo=createLocalStorageAdapter(disk)
 data.tasks=Array.from({length:1200},(_,i)=>({...data.tasks[0],id:'t'+i}))
 data.reading.books=Array.from({length:450},(_,i)=>({...data.reading.books[0],id:'b'+i}))
 const after={...data,tasks:data.tasks.slice(1)}
 const space=capture(data,after,defaults(),removedAt)
 repo.saveData({...after,spaces:{guest:space}})
 const backup=repo.exportData()
 repo.resetData()
 repo.importData(backup)
 const loaded=repo.loadData()!
 assert.equal(loaded.reading.books.length,450)
 assert.equal(loaded.tasks.length,1199)
 assert.equal(recover({data:loaded,space:loaded.spaces!.guest},['task:t0'],false,removedAt).data.tasks.length,1200)
})

test('Geändertes Startdatum bewahrt die Historie, neueste Frequenz desselben Tages gilt überall',()=>{
 const h=syntheticData().habits[0],original=structuredClone(h.frequencyHistory)
 h.frequencyHistory=editFrequency(h,'2026-12-01',{type:'weekdays',weekdays:[2]},'2027-01-10')
 assert.deepEqual(h.frequencyHistory.slice(0,2),original)
 assert.equal(frequencyForDate(h,'2027-01-09').type,'daily')
 assert.equal(frequencyForDate(h,'2027-01-10').type,'weekdays')
})

import {focusTotals} from '../src/lib/focusTimer.ts'
test('Fokuszeit bleibt nach später Bestätigung am Abschlusstag, auch im Export',()=>{
 const data=syntheticData(),space=defaults(),t=focusFixture()
 space.focus=pauseFocus({...t,subjectId:'subject-a',taskId:'task-a'},moment+1600000,true)
 const disk=new MemoryStorage(),repo=createLocalStorageAdapter(disk)
 repo.saveData({...data,spaces:{guest:space}})
 const restored=createLocalStorageAdapter(disk).loadData()!.spaces!.guest
 const result=completeFocus({data,space:restored},t.id,moment+86400000,false,crypto.randomUUID())
 assert.equal(result.data.school.learningSessions.at(-1)?.date,'2027-01-18')
 assert.equal(result.space.focus?.startedAt,new Date(moment+86400000).toISOString())
 assert.equal(result.space.focus?.endedAt,undefined)
 repo.saveData({...result.data,spaces:{guest:result.space}})
 const text=repo.exportData()
 repo.resetData();repo.importData(text)
 const sessions=repo.loadData()!.spaces!.guest.sessions
 assert.deepEqual(focusTotals(sessions,{start:'2027-01-18',end:'2027-01-18'}),{count:1,seconds:1500,rest:100,days:1,average:1500,linked:1500})
 assert.equal(focusTotals(sessions,{start:'2027-01-19',end:'2027-01-19'}).count,0)
})
test('Individueller Termin und relativer Hinweis desselben Kalendervorkommens erscheinen einmal',()=>{
 const d=syntheticData(),s=defaults()
 const event={...trashed().space.events![0],date:'2027-01-11',end:'2027-01-11',repeat:'weekly' as const,time:'10:00',deletedAt:undefined}
 s.events=[event]
 s.rules=[{...taskRule,kind:'event',id:event.id,custom:'2027-01-18T10:00',offsets:[0]}]
 const hits=schedule(d,s,moment).filter(v=>v.at===moment)
 assert.equal(hits.length,1)
 assert.equal(hits[0].entry.date,'2027-01-18')
 const old=mark(s,[JSON.stringify(['event',event.id,event.date,moment])],{sent:moment})
 assert.ok(!pending(schedule(d,old,moment),moment).some(v=>v.at===moment))
 const dismissed=mark(s,[JSON.stringify(['event',event.id,event.date,moment])],{removed:true})
 assert.ok(!schedule(d,dismissed,moment).some(v=>v.at===moment))
})
test('Einzelhinweis für weite Aufgabenintervalle verwendet das nächste echte Vorkommen',()=>{
 const d=syntheticData(),s=defaults()
 d.tasks[0].recurrence={type:'custom',interval:24,unit:'months'}
 s.rules=[{...taskRule,custom:'2027-01-18T10:00',offsets:[]}]
 assert.equal(schedule(d,s,moment)[0]?.entry.date,'2029-01-11')
})

test('Volles Browserprofil erlaubt geprüfte Dateirettung ohne Schreibzugriff und ohne fremde Profile',()=>{
 const disk=new MemoryStorage(),repo=createLocalStorageAdapter(disk)
 const owner=crypto.randomUUID(),s=defaults()
 s.focus=focusFixture()
 repo.saveData({...syntheticData(),spaces:{[owner]:s}},owner)
 const original=[...disk.values]
 let writes=0
 disk.setItem=()=>{writes++;throw new DOMException('quota','QuotaExceededError')}
 assert.throws(()=>repo.exportData(owner),/Speicher ist voll/)
 assert.equal(repo.getStatus().state,'blocked')
 const attempts=writes
 assert.equal(repo.previewImport(repo.exportSavedCopy(owner),owner).data.spaces?.[owner].focus?.id,s.focus.id)
 assert.equal(repo.previewImport(repo.exportSavedCopy()).data.spaces,undefined)
 assert.deepEqual([...disk.values],original)
 assert.equal(writes,attempts)
 assert.equal(repo.getStatus().state,'blocked')
})
test('Dateirettung lehnt fehlende, beschädigte und unbekannte Daten ab',()=>{
 const disk=new MemoryStorage(),repo=createLocalStorageAdapter(disk)
 assert.throws(()=>repo.exportSavedCopy())
 for(const text of ['{',JSON.stringify({schemaVersion:999,data:syntheticData()})]){
 disk.setItem(CURRENT_STORAGE_KEY,text)
 assert.throws(()=>repo.exportSavedCopy())
 assert.equal(disk.getItem(CURRENT_STORAGE_KEY),text)
 }
})

test('ISO-Woche, Referenzwoche und Modellwechsel über Jahresgrenze und Sommerzeit',()=>{
 const s=defaults(), d=syntheticData()
 d.school.holidays=[]
 d.school.timetable=[{id:'slot',weekday:1,week:'A',subjectId:'subject-a',startTime:'08:00',endTime:'09:00',createdAt:new Date().toISOString()}]
 assert.equal(alternating(s,d.school),true)
 s.weekAnchor='2026-12-30'
 assert.equal(calendarWeek(new Date(2027,0,1)),53)
 assert.equal(calendarWeek(new Date(2027,0,4)),1)
 assert.equal(schoolWeek(new Date(2027,0,4),s),'B')
 assert.equal(schoolWeek(new Date(2027,2,29),s),'B')
 const lessons=()=>project(d,s,{start:'2026-12-28',end:'2027-01-04'}).filter(v=>v.kind==='timetable')
 assert.equal(lessons().length,1)
 s.timetableMode='weekly'
 assert.equal(lessons().length,2)
 s.timetableMode='alternating'
 assert.equal(lessons().length,1)
 assert.equal(d.school.timetable[0].week,'A')
})
test('Profil und Wochenliste erhalten Freitext, Reihenfolge und Fortschritt über Dateiwiederherstellung',()=>{
 const repo=createLocalStorageAdapter(new MemoryStorage())
 const s=defaults()
 s.density='Großzügig'
 s.collapsed=true
 s.timetableMode='weekly'
 const goal={id:crypto.randomUUID(),text:'Übung',done:true}
 const week={goal:'Eins\nZwei',notes:'Notiz',good:'Gut',improve:'Mehr',next:'Morgen'}
 s.weeks={'2027-01-04':week,'2027-01-11':{...week,goals:move([goal,{...goal,id:crypto.randomUUID(),done:false}],1,-1)}}
 repo.saveData({...syntheticData(),spaces:{guest:s}})
 const file=repo.exportData()
 repo.resetData()
 repo.importData(file)
 assert.deepEqual(repo.loadData()?.spaces?.guest,s)
 assert.equal(spaceSchema.safeParse({...s,weeks:{'2027-01-04':{...week,goals:[goal,goal]}}}).success,false)
})

test('Altes Layout bleibt unverändert und räumliche Platzierung verdrängt kollidierende Karten',()=>{
 const old=structuredClone(standard)
 for(const width of [375,768,1280]){
  const screen=screenFor(width)
  const before=arrange(old,screen)
  if(screen==='desktop')assert.equal(before.get('sport')!.y,0)
  const target=before.get('tasks')!
  const after=arrange(old,screen,{key:'sport',box:target})
  assert.deepEqual(after.get('sport'),target)
  assert.notDeepEqual(after.get('tasks'),target)
  for(const [key,box] of after){
   assert.ok(box.x>=0&&box.y>=0&&box.x+box.w<=columns[screen])
   for(const [other,b] of after)if(other!==key)assert.equal(intersects(box,b),false)
  }
  assert.equal(after.size,standard.length)
 }
 assert.deepEqual(old,standard)
 assert.equal(arrange([], 'desktop').size,0)
})

test('Unabhängige Raster und Mengen bleiben in der Sicherung des aktiven Profils',()=>{
 const data=syntheticData(), h=data.habits[0], disk=new MemoryStorage(), repo=createLocalStorageAdapter(disk)
 const a=crypto.randomUUID(),b=crypto.randomUUID()
 const space=recordDay(defaults(),h,'2027-01-11',3,new Date(2027,0,20))
 space.layout=standard.map(c=>({...c,instance:cardKey(c),visible:c.id!=='year',settings:{title:'Eigener Titel'},grid:{phone:arrange(standard,'phone').get(c.id),desktop:arrange(standard,'desktop').get(c.id)}}))
 repo.saveData({...data,spaces:{[a]:space}},a)
 const backup=repo.exportData(a)
 assert.ok(!repo.exportData(b).includes('Eigener Titel'))
 assert.equal(dayCount(corrected(h,repo.loadData(b)?.spaces?.[b]??defaults()),'2027-01-11'),0)
 const target=createLocalStorageAdapter(new MemoryStorage())
 target.importData(backup,a)
 assert.deepEqual(target.loadData(a)?.spaces?.[a]?.layout,space.layout)
 assert.equal(dayCount(corrected(h,target.loadData(a)!.spaces![a]),'2027-01-11'),3)
})

test('Datum, Gültigkeit, historische Wochentage, Archiv und Rücknahme bleiben getrennt',()=>{
 const h={...syntheticData().habits[0],isArchived:true,frequencyHistory:[{fromDate:'2027-01-01',frequency:{type:'weekdays' as const,weekdays:[1]}},{fromDate:'2027-01-10',frequency:{type:'daily' as const}}]}
 const base=defaults(),now=new Date(2027,0,20)
 for(const date of ['2026-12-28','2027-01-05','2027-01-21','2027-02-31',''])assert.equal(recordDay(base,h,date,1,now),base)
 const s=recordDay(base,h,'2027-01-04',1,now)
 assert.equal(s.habitDays![0].changedAt,now.toISOString())
 const once=recordDay(s,h,'2027-01-04',1,now)
 assert.equal(once.habitDays!.length,1)
 const data=syntheticData()
 const action=changes({data,space:base},{data,space:s})[0]
 assert.equal(corrected(h,action.apply({data,space:s}).space).entries.includes('2027-01-04'),false)
 const removed=recordDay(once,corrected(h,once),'2027-01-04',undefined,now)
 assert.equal(dayCount(corrected(h,removed),'2027-01-04'),0)
 assert.throws(()=>action.apply({data,space:removed}))
})

test('Wochen-, Monats- und Jahresgrenzen, Mengen und Radar berechnen denselben korrigierten Stand',()=>{
 const h={...syntheticData().habits[0],entries:[],frequencyHistory:[{fromDate:'2027-01-01',frequency:{type:'weekly' as const,count:3}}]}
 const now=new Date(2028,0,3)
 const first=recordDay(defaults(),h,'2027-12-31',2,now)
 const updated=corrected(h,recordDay(first,h,'2028-01-02',1,now))
 const end=new Date(2028,0,2)
 assert.equal(calculateHabitProgress(updated,'week',end).completed,3)
 for(const period of ['month','year'] as const)assert.equal(calculateHabitProgress(updated,period,end).completed,1)
 const range={start:'2027-12-27',end:'2028-01-02'}
 assert.equal(habitStatistics([updated],range,now).perHabit[0].percentage,100)
 assert.equal(calculateHabitStreaks(updated,range,now).current,1)
 assert.equal(calculateHabitStreaks(corrected(h,first),range,now).current,0)
})

test('Schema 9 trennt Gast und zwei Konten inklusive Tracker, Modulquellen und Notfallkopie',()=>{
 const disk=new MemoryStorage()
 const guest=syntheticData(),a=crypto.randomUUID(),b=crypto.randomUUID()
 const raw=JSON.stringify({schemaVersion:8,updatedAt:new Date().toISOString(),data:guest})
 disk.setItem('life-2027.data.v2',raw)
 const repo=createLocalStorageAdapter(disk)
 assert.deepEqual(repo.loadData()?.habits,guest.habits)
 assert.ok([...disk.values.values()].includes(raw))
 assert.deepEqual(repo.loadData(a)?.habits,[])
 const sa=defaults()
 const t=createTracker('Schritte')
 t.name='Profil A Messreihe'
 t.entries=[{id:crypto.randomUUID(),value:123,date:'2026-04-04',note:'Nur Konto A',created:'2026-04-04T10:00:00Z',changed:'2026-04-04T10:00:00Z',zone:'Europe/Berlin'}]
 sa.trackers=[t]
 const personal=syntheticData()
 personal.tasks[0].title='Aufgabe nur in A'
 repo.saveData({...personal,spaces:{[a]:sa}},a)
 repo.saveData({...syntheticData(),spaces:{[b]:defaults()}},b)
 const backup=repo.exportData(a)
 for(const copy of [repo.exportData(b),repo.exportSavedCopy(b),repo.exportData(),repo.exportSavedCopy()]){
 assert.doesNotMatch(copy,/Nur Konto A|Profil A Messreihe|Aufgabe nur in A/)
 }
 assert.throws(()=>repo.importData(backup,b))
 assert.throws(()=>repo.importData(backup))
 assert.equal(createLocalStorageAdapter(disk).loadData(a)?.tasks[0].title,'Aufgabe nur in A')
 repo.resetData(b)
 assert.deepEqual(repo.loadData(a)?.spaces?.[a]?.trackers,[t])
 repo.resetData(a)
 assert.deepEqual(repo.loadData(a)?.habits,[])
 repo.importData(backup,a)
 assert.deepEqual(repo.loadData(a)?.spaces?.[a]?.trackers,[t])
 assert.deepEqual(repo.loadData()?.habits,guest.habits)
})

test('Schema 9 → 10 sichert Altbestand und isoliert Analysen bei Export und Import',()=>{
 const disk=new MemoryStorage(),data=syntheticData(),a=crypto.randomUUID(),b=crypto.randomUUID()
 const before=JSON.stringify({schemaVersion:9,updatedAt:removedAt,data})
 disk.setItem(CURRENT_STORAGE_KEY,before)
 const repo=createLocalStorageAdapter(disk)
 assert.deepEqual(repo.loadData()?.tasks,data.tasks)
 assert.ok([...disk.values.values()].includes(before))
 const profile=defaults()
 const v={...initial(),name:'Nur Analyse A'}
 profile.analytics={saved:[v],cards:['score']}
 repo.saveData({...data,spaces:{[a]:profile}},a)
 const copy=repo.exportData(a)
 assert.doesNotMatch(repo.exportData(b)+repo.exportSavedCopy(b)+repo.exportData(),/Nur Analyse A/)
 assert.throws(()=>repo.importData(copy,b))
 repo.resetData(a)
 repo.importData(copy,a)
 assert.deepEqual(repo.loadData(a)?.spaces?.[a]?.analytics,profile.analytics)
 assert.deepEqual(repo.loadData()?.tasks,data.tasks)
})
import {initial} from '../src/lib/analytics.ts'
