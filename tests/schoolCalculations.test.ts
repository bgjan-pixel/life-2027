import assert from 'node:assert/strict'
import test from 'node:test'
import {
  calculateGroupAverage,
  calculateSubjectAverage,
  daysUntil,
  getNextHoliday,
  getWeekPlan,
  learningMinutes,
  targetStatus,
  validateGrade,
} from '../src/lib/schoolCalculations.ts'
import type {
  GradeEntry,
  Holiday,
  LearningSession,
  Subject,
  TimetableEntry,
} from '../src/types/school'

function subject(overrides: Partial<Subject> = {}): Subject {
  return {
    id: 'subject',
    name: 'Mathematik',
    shortName: 'MA',
    color: '#D4DDF0',
    icon: 'Book',
    gradingSystem: 'grades',
    schoolYear: '2026/27',
    term: '1',
    weightingMode: 'equal',
    isArchived: false,
    createdAt: '2026-08-01',
    updatedAt: '2026-08-01',
    ...overrides,
  }
}

function grade(
  value: number,
  overrides: Partial<GradeEntry> = {},
): GradeEntry {
  return {
    id: crypto.randomUUID(),
    subjectId: 'subject',
    value,
    date: '2027-01-10',
    performanceType: 'Schulaufgabe',
    weight: 1,
    schoolYear: '2026/27',
    term: '1',
    createdAt: '2027-01-10',
    ...overrides,
  }
}

test('beide Notensysteme werden getrennt validiert', () => {
  assert.equal(validateGrade(1, 'grades'), true)
  assert.equal(validateGrade(6, 'grades'), true)
  assert.equal(validateGrade(7, 'grades'), false)
  assert.equal(validateGrade(0, 'points'), true)
  assert.equal(validateGrade(15, 'points'), true)
  assert.equal(validateGrade(16, 'points'), false)
})

test('gewichteter Durchschnitt berücksichtigt Faktoren', () => {
  const result = calculateSubjectAverage(
    subject(),
    [grade(2, { weight: 1 }), grade(4, { weight: 3 })],
  )
  assert.equal(result, 3.5)
})

test('prozentuale Gruppen werden ohne doppelte Gewichtung berechnet', () => {
  const result = calculateGroupAverage(
    [
      grade(2, { group: 'Schriftlich' }),
      grade(4, { group: 'Schriftlich' }),
      grade(1, { group: 'Mündlich' }),
    ],
    'grades',
    [
      { name: 'Schriftlich', percentage: 60 },
      { name: 'Mündlich', percentage: 40 },
    ],
  )
  assert.equal(result, 2.2)
})

test('fehlende Noten werden nicht als null gewertet', () => {
  assert.equal(calculateSubjectAverage(subject(), []), null)
})

test('Halbjahresfilter trennt Schuljahr und Halbjahr', () => {
  const result = calculateSubjectAverage(subject(), [
    grade(2),
    grade(5, { term: '2' }),
    grade(6, { schoolYear: '2027/28' }),
  ])
  assert.equal(result, 2)
})

test('Notenzielstatus berücksichtigt bessere Schulnoten und Punkte', () => {
  assert.equal(targetStatus(2, 2, 'grades'), 'Ziel erreicht')
  assert.equal(targetStatus(11, 12, 'points'), 'Auf dem Weg')
  assert.equal(targetStatus(9, 12, 'points'), 'Noch nicht erreicht')
})

test('Lernzeitfilter summiert nur passende Tage', () => {
  const sessions: LearningSession[] = [
    {
      id: '1',
      subjectId: 'subject',
      date: '2027-01-10',
      durationMinutes: 45,
      createdAt: '',
    },
    {
      id: '2',
      subjectId: 'subject',
      date: '2027-01-11',
      durationMinutes: 30,
      createdAt: '',
    },
  ]
  assert.equal(
    learningMinutes(sessions, '2027-01-10', '2027-01-10'),
    45,
  )
})

test('A-/B-Wochen und Wochentag werden korrekt gefiltert', () => {
  const entries: TimetableEntry[] = [
    {
      id: 'a',
      subjectId: 'subject',
      weekday: 1,
      startTime: '08:00',
      endTime: '08:45',
      week: 'A',
      createdAt: '',
    },
    {
      id: 'both',
      subjectId: 'subject',
      weekday: 1,
      startTime: '09:00',
      endTime: '09:45',
      week: 'both',
      createdAt: '',
    },
  ]
  assert.deepEqual(
    getWeekPlan(entries, new Date(2027, 0, 4), 'A').map(
      (item) => item.id,
    ),
    ['a', 'both'],
  )
  assert.deepEqual(
    getWeekPlan(entries, new Date(2027, 0, 4), 'B').map(
      (item) => item.id,
    ),
    ['both'],
  )
})

test('Ferienzeiträume und verbleibende Tage sind korrekt', () => {
  const holidays: Holiday[] = [
    {
      id: 'holiday',
      name: 'Winterferien',
      startDate: '2027-02-10',
      endDate: '2027-02-20',
      isManual: true,
    },
  ]
  assert.equal(getNextHoliday(holidays, '2027-02-01')?.name, 'Winterferien')
  assert.equal(daysUntil('2027-02-10', '2027-02-01'), 9)
})
