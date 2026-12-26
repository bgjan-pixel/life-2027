import type {
  Habit,
  HabitFrequency,
  HabitFrequencyHistory,
} from '../types/habit'
export function frequencyForDate(habit: Pick<Habit,'frequencyHistory'>, date: string): HabitFrequency {
  let best: HabitFrequencyHistory | undefined,
    first: HabitFrequencyHistory | undefined
  for (const change of habit.frequencyHistory) {
    if (!first || change.fromDate < first.fromDate) first = change
    if (change.fromDate <= date && (!best || change.fromDate >= best.fromDate))
      best = change
  }
  return best?.frequency ?? first?.frequency ?? { type: 'daily' }
}
export function editFrequency(
  habit: Habit | undefined,
  startDate: string,
  frequency: HabitFrequency,
  today: string,
) {
  const history = [...(habit?.frequencyHistory ?? [])]
  if (!history.length) return [{ fromDate: startDate, frequency }]
  const fromDate = today > startDate ? today : startDate
  if (
    habit &&
    JSON.stringify(frequencyForDate(habit, fromDate)) !==
      JSON.stringify(frequency)
  )
    history.push({ fromDate, frequency })
  return history
}
