import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { moveDay, solvedByDay, type Progress } from '../state/progress'

export default function WeeklyChart({ progress, today }: { progress: Progress; today: string }) {
  const counts = solvedByDay(progress.activity)
  const weekday = (new Date(today + 'T12:00:00').getDay() + 6) % 7
  const format = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })
  const data = Array.from({ length: 8 }, (_, index) => {
    const start = moveDay(today, -weekday - (7 - index) * 7)
    const count = Array.from({ length: 7 }, (_, day) => moveDay(start, day))
      .reduce((total, day) => total + (day <= today ? counts.get(day)?.size ?? 0 : 0), 0)
    return { week: format.format(new Date(start + 'T12:00:00')), count }
  })
  return <div className="weekly-chart">
    <ResponsiveContainer width="100%" height={224} minWidth={0}>
      <BarChart data={data} margin={{ top: 12, right: 12, left: -22, bottom: 4 }}>
        <CartesianGrid stroke="var(--border)" vertical={false} />
        <XAxis dataKey="week" tick={{ fill: 'var(--muted)', fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={14} />
        <YAxis allowDecimals={false} domain={[0, (maximum: number) => Math.max(maximum, 4)]}
          tick={{ fill: 'var(--muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
        <Tooltip cursor={{ fill: 'var(--surface-hover)' }} contentStyle={{ background: 'var(--surface)', borderColor: 'var(--border)', borderRadius: 8 }}
          itemStyle={{ color: 'var(--text)' }} />
        <Bar dataKey="count" name="Problems solved" fill="var(--accent)" radius={[4, 4, 0, 0]} maxBarSize={26} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
    <ul className="sr-only" aria-label="Problems solved by week">{data.map(({ week, count }) => <li key={week}>{week}: {count}</li>)}</ul>
  </div>
}
