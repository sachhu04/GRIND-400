import { PageHeading } from '../components/ui'
import type { Progress } from '../state/progress'
import type { summarize } from '../state/metrics'
import { ActivityHeatmap, RecentActivity, TopicProgress } from './Overview'

import WeeklyChart from './WeeklyChart'

export function Analytics({ progress, summary, today }: { progress: Progress; summary: ReturnType<typeof summarize>; today: string }) {
  return <>
    <PageHeading title="Analytics" subtitle="See your solving pace and where you’re making progress." />
    <div className="overview-grid activity-grid">
      <section className="panel chart-panel"><div className="panel-heading"><div><h2>Solving pace</h2><p>Problems solved per week · last 8 weeks</p></div></div>
        <WeeklyChart progress={progress} today={today} />
      </section>
      <section className="panel breakdown-panel"><div className="panel-heading"><div><h2>Difficulty breakdown</h2><p>Solved and remaining by level</p></div></div>
        {summary.difficulty.filter(({ total }) => total).map(({ name, total, solved }) =>
          <div className="breakdown-row" key={name}>
            <span className={`difficulty difficulty-${name.toLowerCase()}`}><i />{name}</span>
            <div className="breakdown-bar" aria-hidden="true"><span style={{ width: `${solved / total * 100}%` }} /></div>
            <span>{solved}/{total}</span>
          </div>
        )}
      </section>
    </div>
    <div className="overview-grid activity-grid"><ActivityHeatmap progress={progress} today={today} /><RecentActivity progress={progress} /></div>
    <TopicProgress summary={summary} />
  </>
}
