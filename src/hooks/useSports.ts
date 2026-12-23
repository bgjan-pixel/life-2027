import { useEffect, useState } from 'react'
import { defaultSportCategories } from '../data/defaultSportCategories'
import { appStorage } from '../lib/storage'
import type { SportActivity, SportCategory } from '../types/sport'

export function useSports() {
  const [categories, setCategories] = useState<SportCategory[]>(() => {
    const stored = appStorage.loadSportCategories()
    if (stored !== null) return stored
    return appStorage.isBlocked() ? [] : defaultSportCategories
  })
  const [activities, setActivities] = useState<SportActivity[]>(() =>
    appStorage.loadSportActivities() ?? [],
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
