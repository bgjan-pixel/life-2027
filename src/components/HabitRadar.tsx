import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
} from 'recharts'
import type { HabitPeriod, HabitProgress } from '../types/habit'

interface HabitRadarProps {
  data: HabitProgress[]
  period?: HabitPeriod
  onPeriodChange?: (period: HabitPeriod) => void
}

export function HabitRadar({ data, period, onPeriodChange }: HabitRadarProps) {
  const chartData = data.map((item) => ({
    habit: item.habit.name,
    value: item.percentage,
  }))

  return (
    <section className="card radar-card">
      <div className="card-heading">
        <div>
          <p className="eyebrow">{period ? 'Main-Habits' : 'Habit-Radar'}</p>
          <h2>Mein Fortschritt</h2>
        </div>
        {onPeriodChange && (
          <div className="segmented-control" aria-label="Zeitraum">
            {(['week', 'month', 'year'] as HabitPeriod[]).map((item) => (
              <button
                key={item}
                type="button"
                className={period === item ? 'active' : ''}
                onClick={() => onPeriodChange(item)}
              >
                {item === 'week'
                  ? 'Woche'
                  : item === 'month'
                    ? 'Monat'
                    : 'Jahr'}
              </button>
            ))}
          </div>
        )}
      </div>

      {chartData.length > 0 ? (
        <div className="radar-chart" aria-label="Radar-Diagramm der Habits">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={chartData} outerRadius="72%">
              <PolarGrid stroke="#D4C5E2" />
              <PolarRadiusAxis
                angle={90}
                domain={[0, 100]}
                ticks={[20, 40, 60, 80, 100]}
                tick={{ fill: '#78668E', fontSize: 11 }}
                axisLine={false}
              />
              <PolarAngleAxis
                dataKey="habit"
                tick={{ fill: '#51435F', fontSize: 12, fontWeight: 600 }}
              />
              <Radar
                dataKey="value"
                stroke="#78668E"
                strokeWidth={2}
                fill="#D4C5E2"
                fillOpacity={0.55}
                animationDuration={500}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="empty-state">
          Markiere Habits als Main-Habit, um sie hier zu sehen.
        </div>
      )}
    </section>
  )
}

export default HabitRadar
