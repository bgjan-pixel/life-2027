import { useEffect, useState } from 'react'
import { appStorage } from '../lib/storage'
import type { Habit } from '../types/habit'

export function useHabits() {
  const [habits, setHabits] = useState<Habit[]>(() => {
    const stored = appStorage.loadHabits()
    if (stored !== null) return stored
    return []
  })

  useEffect(() => {
    if (appStorage.isBlocked()) return
    appStorage.saveHabits(habits)
  }, [habits])

  return { habits, setHabits }
}
