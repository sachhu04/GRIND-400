import { ArrowRight, ArrowUpRight, CalendarDays, Check, CircleCheck, Clock3, Flame, ListTodo, RotateCcw, Shuffle, Target } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { problemById, problemNumber, problems } from '../data/catalog'
import { openProblem, routeHref } from '../state/navigation'
import { completionEstimate, type summarize } from '../state/metrics'
import { isSolved, lookup, moveDay, solvedByDay, type Progress } from '../state/progress'
import { Button, Empty, PageHeading, ProgressBar } from '../components/ui'

type Summary = ReturnType<typeof summarize>

const formatDate = (day: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(undefined, options).format(new Date(day + 'T12:00:00'))
const shortDay = (day: string) => formatDate(day, { month: 'short', day: 'numeric' })

export function ActivityHeatmap({ progress, today }: { progress: Progress; today: string }) {
  const [selected, setSelected] = useState('')
  const [hovered, setHovered] = useState('')
  const cells = useRef<HTMLDivElement>(null)
  const days = useMemo(() => solvedByDay(progress.activity), [progress.activity])
  const weekday = (new Date(today + 'T12:00:00').getDay() + 6) % 7
  const weekCount = 32
  const start = moveDay(today, -((weekCount - 1) * 7 + weekday))
  const weeks = Array.from({ length: weekCount }, (_, column) => Array.from({ length: 7 }, (_, row) => moveDay(start, 7 * column + row)))
  const months = weeks.map((week, index) => {
    const month = week[0].slice(0, 7)
    return index === 0 || month !== weeks[index - 1][0].slice(0, 7)
      ? formatDate(week[0], { month: 'short' }) : ''
  })
  const total = weeks.flat().reduce((count, day) => count + (day <= today ? days.get(day)?.size ?? 0 : 0), 0)
  const active = selected && selected >= start && selected <= today ? selected : today
  const shown = hovered || selected
  return <section className="panel activity-panel" aria-labelledby="activity-title">
    <div className="panel-heading"><div><h2 id="activity-title">Practice activity</h2><p>{total} solves in the last {weekCount} weeks</p></div><CalendarDays size={19} className="muted" /></div>
    <div className="heatmap" role="group" aria-label="Daily solves. Use arrow keys to move between days." ref={cells}>
      <div className="heatmap-days" aria-hidden="true"><span>Mon</span><span>Wed</span><span>Fri</span></div>
      <div className="heatmap-weeks">
        {weeks.map((week, index) => <div className="heatmap-week" key={week[0]}>
          <span className="heatmap-month">{months[index]}</span>
          {week.map((day) => {
            const count = days.get(day)?.size ?? 0
            const className = `heatmap-cell level-${Math.min(count, 4)} ${day === today ? 'heatmap-today' : ''}`
            if (day > today) return <span key={day} className={`${className} heatmap-future`} aria-hidden="true" />
            return <button type="button" key={day} data-day={day} className={className} tabIndex={day === active ? 0 : -1}
              aria-label={`${shortDay(day)} · ${count} ${count === 1 ? 'solve' : 'solves'}`}
              onPointerEnter={() => setHovered(day)} onPointerLeave={() => setHovered('')}
              onFocus={() => setSelected(day)} onClick={() => setSelected(day)}
              onKeyDown={(event) => {
                const offset = ({ ArrowRight: 7, ArrowLeft: -7, ArrowDown: 1, ArrowUp: -1 } as Record<string, number>)[event.key]
                if (!offset) return
                event.preventDefault()
                const next = moveDay(day, offset)
                if (next >= start && next <= today) cells.current?.querySelector<HTMLButtonElement>(`[data-day="${next}"]`)?.focus()
              }} />
          })}
        </div>)}
      </div>
    </div>
    <div className="heatmap-footer"><span>{shown ? `${shortDay(shown)} · ${days.get(shown)?.size ?? 0} solved` : `${shortDay(start)} – ${shortDay(today)}`}</span><span className="heatmap-legend">Less
      {[0, 1, 2, 3, 4].map((value) => <i key={value} className={`heatmap-cell level-${value}`} />)} More</span>
    </div>
  </section>
}

export function RecentActivity({ progress }: { progress: Progress }) {
  const recent = [...progress.activity].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5)
  return <section className="panel recent-panel">
    <div className="panel-heading"><div><h2>Recent activity</h2><p>Your latest practice sessions</p></div><Clock3 size={18} className="muted" /></div>
    {recent.length ? <ul className="activity-list">{recent.map((event, index) => <li key={`${event.id}-${event.at}-${event.kind}-${index}`}>
      <span className="activity-icon">{event.kind === 'solved' ? <Check size={15} /> : <Clock3 size={15} />}</span>
      <button type="button" onClick={() => openProblem(event.id)}>{problemById.get(event.id)?.title}
        <small>{event.kind} · {shortDay(event.day)}</small>
      </button>
    </li>)}</ul> : <Empty icon={<Clock3 size={20} />} title="No activity yet">Attempt or solve a problem to see it here.</Empty>}
  </section>
}

export function TopicProgress({ summary }: { summary: Summary }) {
  return <section className="panel topics-panel">
    <div className="panel-heading"><div><h2>Topic progress</h2><p>{summary.topics.filter((topic) => topic.solved === topic.total).length} of {summary.topics.length} topics completed</p></div>
      <a className="text-link" href={routeHref('sheet')}>View sheet <ArrowUpRight size={15} /></a>
    </div>
    <div className="topic-progress-grid">{summary.topics.map(({ name, id, solved, total }) =>
      <a href={routeHref('sheet', new URLSearchParams({ topic: name }))} className="topic-progress-item" key={id}>
        <span className="topic-progress-label"><span>{name}</span><small>{solved}/{total}</small></span>
        <ProgressBar value={solved / total * 100} label={`${name} progress`} />
      </a>)}</div>
  </section>
}

export function Overview({ progress, summary, today, onShuffle }: { progress: Progress; summary: Summary; today: string; onShuffle: () => void }) {
  const next = problems.find((problem) => !isSolved(lookup(progress, problem.id)))
  const resume = progress.lastOpened ? problemById.get(progress.lastOpened) : next
  const estimate = completionEstimate(progress.activity, today, summary.remaining)
  const goal = progress.settings.goal
  const segments = Math.min(goal, 12)
  const completedSegments = Math.min(segments, Math.floor(summary.today / goal * segments))
  const metrics = [
    { label: 'Problems remaining', value: summary.remaining, unit: '', icon: ListTodo, color: 'neutral', href: routeHref('sheet', new URLSearchParams({ status: 'Unsolved' })) },
    { label: 'Current streak', value: summary.current, unit: summary.current === 1 ? 'day' : 'days', icon: Flame, color: 'amber', href: routeHref('analytics') },
    { label: 'Longest streak', value: summary.longest, unit: summary.longest === 1 ? 'day' : 'days', icon: CircleCheck, color: 'green', href: routeHref('analytics') },
    { label: 'Revision backlog', value: summary.review, unit: '', icon: RotateCcw, color: 'violet', href: routeHref('revision') },
  ]
  return <>
    <PageHeading title="Practice overview" subtitle="400 Problems. One Goal." actions={<>
      <Button onClick={onShuffle}
        disabled={!next}><Shuffle size={16} /> Random problem</Button>
      <Button tone="primary" disabled={!resume} onClick={() => { if (resume) openProblem(resume.id) }}>
        {progress.lastOpened ? 'Resume last problem' : summary.solved ? 'Continue solving' : 'Start solving'} <ArrowRight size={17} />
      </Button>
    </>} />
    <div className="overview-grid">
      <section className="panel completion-panel">
        <div className="panel-heading"><div><h2>Overall progress</h2><p>Across {summary.topics.length} topics</p></div><span className="completion-icon"><CircleCheck size={19} /></span></div>
        <div className="completion-body">
          <div className="completion-copy"><div className="completion-numbers"><strong>{summary.solved}</strong><span> / {summary.total}</span></div><p>Problems solved</p>
            <div className="difficulty-strip">
              {summary.difficulty.filter(({ total }) => total > 0).map(({ name, total, solved }) => <a key={name} className={`difficulty difficulty-${name.toLowerCase()}`} href={routeHref('sheet', new URLSearchParams({ difficulty: name }))}>
                <i /><span>{name}</span><b>{solved}/{total}</b>
              </a>)}
            </div>
          </div>
          <div className="completion-ring" role="img" aria-label={`${summary.percent.toFixed(1)} percent complete`}>
            <svg viewBox="0 0 124 124" aria-hidden="true">
              <circle cx="62" cy="62" r="55" className="ring-ticks" />
              <circle cx="62" cy="62" r="46" className="ring-track" />
              <circle cx="62" cy="62" r="46" className="ring-fill" pathLength="1"
                style={{ strokeDasharray: `${Math.max(summary.percent / 100, 0.001)} 1` }} />
            </svg>
            <span><strong>{summary.percent % 1 ? summary.percent.toFixed(1).replace(/\.0$/, '') : summary.percent}%</strong><small>Complete</small></span>
          </div>
        </div>
        {estimate && <p className="completion-estimate">Estimated finish <time dateTime={estimate}>{formatDate(estimate, { month: 'short', day: 'numeric', year: 'numeric' })}</time></p>}
        <div className="next-row">
          <span className="next-icon"><ArrowRight size={17} /></span>
          {next ? <button type="button" onClick={() => openProblem(next.id)}><small>Next up · #{problemNumber(next.id)}</small><span>{next.title}</span></button>
            : <span className="next-done">All 400 problems solved</span>}
          {next && <button type="button" className="next-arrow" aria-label="Open next problem" onClick={() => openProblem(next.id)}><ArrowUpRight size={17} /></button>}
        </div>
      </section>
      <section className="panel daily-panel">
        <div className="panel-heading"><div><h2>Daily target</h2><p>{formatDate(today, { weekday: 'short', month: 'short', day: 'numeric' })}</p></div><span className="daily-icon"><Target size={19} /></span></div>
        <div className="daily-count"><strong>{summary.today}</strong><span> / {goal}</span></div>
        <p>Problems solved today</p>
        <div className="goal-segments" role="progressbar" aria-valuemin={0} aria-valuemax={goal}
          aria-valuenow={Math.min(goal, summary.today)} aria-label="Daily solving target">
          {Array.from({ length: segments }, (_, index) => <i key={index} className={index < completedSegments ? 'filled' : ''} />)}
        </div>
        <div className="daily-footer"><span>{summary.today >= goal ? 'Goal reached' : `${goal - summary.today} to go`}</span><a href={routeHref('settings')}>Edit goal <ArrowUpRight size={14} /></a></div>
      </section>
    </div>
    <div className="metrics">{metrics.map(({ label, value, unit, icon: Icon, color, href }) => <a className="panel metric" href={href} key={label}>
      <span className={`metric-icon ${color}`}><Icon size={17} /></span><span className="metric-label">{label}</span>
      <span className="metric-value">{value}{unit && <small> {unit}</small>}</span>
    </a>)}</div>
    <div className="overview-grid activity-grid"><ActivityHeatmap progress={progress} today={today} /><RecentActivity progress={progress} /></div>
    <TopicProgress summary={summary} />
  </>
}

