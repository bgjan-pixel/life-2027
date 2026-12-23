import { useEffect, useState } from 'react'
import { appStorage } from '../lib/storage'
import type { SchoolData } from '../types/school'

const emptySchoolData: SchoolData = {
  subjects: [],
  grades: [],
  exams: [],
  learningSessions: [],
  timetable: [],
  holidays: [],
  timer: null,
}

export function useSchool() {
  const [data, setData] = useState<SchoolData>(
    () => appStorage.loadSchool() ?? emptySchoolData,
  )

  useEffect(() => {
    if (appStorage.isBlocked()) return
    appStorage.saveSchool(data)
  }, [data])

  return { data, setData }
}
