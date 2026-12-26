import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart, Tooltip,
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
        <><div className="radar-chart" aria-label="Radar-Diagramm der Habits">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={chartData} outerRadius="70%">
              <PolarGrid stroke="var(--grid)" />
              <PolarRadiusAxis
                tickFormatter={v=>v+'%'} angle={90}
                domain={[0, 100]}
                ticks={[20, 40, 60, 80, 100]}
                tick={{ fill: 'var(--chart)', fontSize: 12 }}
                axisLine={false}
              />
              <PolarAngleAxis
                dataKey="habit" tickFormatter={(name,index)=>name.length>6||data.length>8?String(index+1):name}
                tick={{ fill: 'var(--axis)', fontSize: 12, fontWeight: 600 }}
              />
              <Tooltip formatter={v=>[v+' %','Erfüllung']}/>
              <Radar
                dataKey="value"
                stroke="var(--chart)"
                strokeWidth={2}
                fill="var(--heat)"
                fillOpacity={0.32}
                isAnimationActive={false}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div><ol className="radar-key">{chartData.map((item,i)=><li key={i}>{item.habit} <strong>{item.value} %</strong></li>)}</ol></>
      ) : (
        <div className="empty-state">
          Markiere Habits als Main-Habit, um sie hier zu sehen.
        </div>
      )}
    </section>
  )
}

export default HabitRadar
