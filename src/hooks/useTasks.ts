import { useEffect, useState } from 'react'
import { appStorage } from '../lib/storage'
import type { Task, TaskCategory } from '../types/task'

export function useTasks() {
  const [tasks, setTasks] = useState<Task[]>(
    () => appStorage.loadTasks() ?? [],
  )
  const [categories, setCategories] = useState<TaskCategory[]>(() =>
    appStorage.loadCategories() ?? [],
  )

  useEffect(() => {
    if (appStorage.isBlocked()) return
    appStorage.saveTasks(tasks)
  }, [tasks])

  useEffect(() => {
    if (appStorage.isBlocked()) return
    appStorage.saveCategories(categories)
  }, [categories])

  return { tasks, setTasks, categories, setCategories }
}
