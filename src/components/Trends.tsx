import {
  Line,
  Bar,
  Area,
  ComposedChart,
  ResponsiveContainer,
  Tooltip,
  CartesianGrid,
  XAxis,
  YAxis,
  ReferenceLine,
} from 'recharts'
import { aggregate, type Points } from '../lib/metrics'
import { Fragment } from 'react'
import { fmt } from '../lib/analytics'
type LineData = {
  rows: Points
  name: string
  color: string
  average?: number | null
}
export function Trends({
  lines,
  unit,
  target,
  labels,
  chart,
}: {
  lines: LineData[]
  unit: string
  target?: boolean
  labels?: boolean
  chart: string
}) {
  const rows = lines[0].rows
  const step = Math.ceil(rows.length / 366) || 1
  const data = []
  for (let i = 0; i < rows.length; i += step) {
    const point: Record<string, string | number | null> = { date: rows[i].date }
    lines.forEach(({ rows }, j) => {
      const slice = rows.slice(i, i + step)
      for (const k of ['value', 'target', 'upper'] as const) {
        const vals = slice.flatMap((p) => (p[k] === null ? [] : [p[k]]))
        point[k + j] =
          k === 'value'
            ? aggregate(vals, 'mean')
            : vals.every((v) => v === vals[0]) && vals.length === slice.length
              ? vals[0]
              : null
      }
    })
    data.push(point)
  }
  return (
    <>
      {step > 1 && <small>Ø erfasster Tage in Blöcken zu {step} Tagen</small>}
      <div
        className="metric-plot"
        role="group"
        aria-label={'Verlauf in ' + unit}
      >
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <ComposedChart
            data={data}
            margin={{ top: 22, right: 14, left: 0, bottom: 0 }}
          >
            <CartesianGrid vertical={false} stroke="var(--line)" />
            <XAxis
              dataKey="date"
              minTickGap={20}
              tickFormatter={(d) =>
                String(d)
                  .split('-')
                  .reverse()
                  .slice(0, rows.length > 365 ? 3 : 2)
                  .join('.')
              }
              stroke="var(--ink)"
            />
            <YAxis
              width={47}
              stroke="var(--ink)"
              domain={
                unit === 'Punkte / 100' || unit === '%' ? [0, 100] : [0, 'auto']
              }
            />
            <Tooltip
              labelFormatter={(d) => String(d).split('-').reverse().join('.')}
              contentStyle={{
                background: 'var(--surface)',
                borderRadius: 12,
                borderColor: 'var(--line)',
              }}
              formatter={(v) => fmt(Number(v)) + ' ' + unit}
            />
            {lines.map(({ name, color, average }, i) => {
              const props = {
                dataKey: 'value' + i,
                name,
                stroke: color,
                isAnimationActive: false,
                label: labels
                  ? {
                      position: 'top' as const,
                      fill: 'var(--ink)',
                      formatter: (v: unknown) =>
                        v == null ? '' : fmt(Number(v)),
                    }
                  : false,
              }
              const dot = { r: data.length > 40 ? 1.5 : 3 }
              return (
                <Fragment key={i}>
                  {average != null && (
                    <ReferenceLine
                      y={average}
                      stroke={color}
                      strokeDasharray="7 4"
                    />
                  )}
                  {target &&
                    ['target', 'upper'].map((k) => (
                      <Line
                        key={k}
                        type="stepAfter"
                        dataKey={k + i}
                        name={
                          name + (k === 'target' ? ' · Ziel' : ' · Obergrenze')
                        }
                        stroke={color}
                        strokeDasharray="2 4"
                        dot={false}
                        isAnimationActive={false}
                      />
                    ))}
                  {chart === 'bar' ? (
                    <Bar {...props} fill={color} radius={[5, 5, 0, 0]} />
                  ) : chart === 'area' ? (
                    <Area
                      {...props}
                      fill={color}
                      fillOpacity={0.14}
                      dot={dot}
                    />
                  ) : (
                    <Line
                      {...props}
                      strokeWidth={2.5}
                      dot={dot}
                      connectNulls={false}
                    />
                  )}
                </Fragment>
              )
            })}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </>
  )
}
