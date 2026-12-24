import { moveDay, solvedByDay, type Progress } from '../state/progress'

export default function WeeklyChart({ progress, today }: { progress: Progress; today: string }) {
  const counts = solvedByDay(progress.activity)
  const weekday = (new Date(today + 'T12:00:00').getDay() + 6) % 7
  const format = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })
  const data = Array.from({ length: 8 }, (_, index) => {
    const start = moveDay(today, -weekday - (7 - index) * 7)
    const count = Array.from({ length: 7 }, (_, day) => moveDay(start, day))
      .reduce((total, day) => total + (day <= today ? counts.get(day)?.size ?? 0 : 0), 0)
    return { start, label: format.format(new Date(start + 'T12:00:00')), count }
  })
  const step = Math.max(1, Math.ceil(Math.max(...data.map(({ count }) => count)) / 4))
  return <div className="weekly-chart">
    <div className="weekly-axis" aria-hidden="true">{[4, 3, 2, 1, 0].map((mark) => <span key={mark}>{mark * step}</span>)}</div>
    <ul className="weekly-bars" aria-label="Problems solved by week">
      {data.map(({ start, label, count }) => <li key={start} tabIndex={0} aria-label={`Week of ${label}, ${count} solved`}>
        <div className="weekly-track" aria-hidden="true">
          <span className="weekly-bar" style={{ height: `${count / (step * 4) * 100}%` }} />
          <span className="weekly-value">{count} solved</span>
        </div>
        <time aria-hidden="true" dateTime={start}>{label}</time>
      </li>)}
    </ul>
  </div>
}
