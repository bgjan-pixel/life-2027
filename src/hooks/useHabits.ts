import { useEffect, useState } from 'react'
import { exampleHabits } from '../data/exampleHabits'
import { appStorage } from '../lib/storage'
import type { Habit } from '../types/habit'

export function useHabits() {
  const [habits, setHabits] = useState<Habit[]>(() => {
    const stored = appStorage.loadHabits()
    return stored.length > 0 || appStorage.isBlocked()
      ? stored
      : exampleHabits
  })

  useEffect(() => {
    if (appStorage.isBlocked()) return
    appStorage.saveHabits(habits)
  }, [habits])

  return { habits, setHabits }
}
