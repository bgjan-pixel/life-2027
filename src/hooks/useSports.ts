import { useEffect, useState } from 'react'

import { appStorage } from '../lib/storage'
import type { SportActivity, SportCategory } from '../types/sport'

export function useSports() {
  const [categories, setCategories] = useState<SportCategory[]>(() => {
    const stored = appStorage.loadSportCategories()
    if (stored !== null) return stored
    return []
  })
  const [activities, setActivities] = useState<SportActivity[]>(
    () => appStorage.loadSportActivities() ?? [],
  )

  useEffect(() => {
    if (appStorage.isBlocked()) return
    appStorage.saveSportCategories(categories)
  }, [categories])

  useEffect(() => {
    if (appStorage.isBlocked()) return
    appStorage.saveSportActivities(activities)
  }, [activities])

  return { categories, setCategories, activities, setActivities }
}
