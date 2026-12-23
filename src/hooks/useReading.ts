import { useEffect, useState } from 'react'
import { appStorage } from '../lib/storage'
import type { ReadingData } from '../types/reading'

const emptyData: ReadingData = { books: [], goals: [] }

export function useReading() {
  const [data, setData] = useState<ReadingData>(
    () => appStorage.loadReading() ?? emptyData,
  )

  useEffect(() => {
    if (appStorage.isBlocked()) return
    appStorage.saveReading(data)
  }, [data])

  return { data, setData }
}
