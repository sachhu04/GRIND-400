import { ArrowRight, Bookmark, Check, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { Button, Empty, PageHeading } from '../components/ui'
import { problemNumber, problems } from '../data/catalog'
import { routeHref } from '../state/navigation'
import { lookup, needsReview, type Progress } from '../state/progress'
import { Difficulty, type ProblemActions } from './Problems'

const views = ['Revision queue', 'Attempted', 'Bookmarks', 'Notes'] as const
type View = typeof views[number]

export function Review({ bookmarksOnly = false, progress, today, actions, onReviewed }: {
  bookmarksOnly?: boolean
  progress: Progress
  today: string
  actions: ProblemActions
  onReviewed: (id: number) => void
}) {
  const [view, setView] = useState<View>('Revision queue')
  const current = bookmarksOnly ? 'Bookmarks' : view
  const entries = problems.map((problem) => ({ problem, entry: lookup(progress, problem.id) }))
  const collections = {
    'Revision queue': entries.filter(({ entry }) => needsReview(entry)).sort((a, b) => (a.entry.review?.due ?? '').localeCompare(b.entry.review?.due ?? '')),
    Attempted: entries.filter(({ entry }) => entry.status === 'Attempted'),
    Bookmarks: entries.filter(({ entry }) => entry.bookmarked),
    Notes: entries.filter(({ entry }) => entry.notes.trim()),
  }
  const filtered = collections[current]

  return <>
    <PageHeading title={bookmarksOnly ? 'Bookmarks' : 'Revision'} subtitle={bookmarksOnly ? 'The problems you want to keep close.' : 'Revisit problems, review notes, and see what’s due.'}
      actions={<a className="button button-default" href={routeHref('sheet')}>Problem sheet <ArrowRight size={16} /></a>} />
    {!bookmarksOnly && <div className="view-switch" role="group" aria-label="Revision views">{views.map((item) =>
      <Button key={item} aria-pressed={item === view} tone="quiet" onClick={() => setView(item)}>{item} <small>{collections[item].length}</small></Button>
    )}</div>}
    <section className="panel review-panel" aria-label={current}>
      {!filtered.length ? <Empty icon={current === 'Bookmarks' ? <Bookmark size={22} /> : <RotateCcw size={22} />}
        title={`No ${current === 'Revision queue' ? 'problems queued' : current === 'Attempted' ? 'attempted problems' : current.toLowerCase()} yet`}>
        {current === 'Revision queue' ? 'Mark a problem for revision to find it here.' : 'Use the problem sheet to update your workspace.'}
      </Empty> : filtered.map(({ problem, entry }) => <article className="review-row" key={problem.id}>
        <span className="problem-id">{problemNumber(problem.id)}</span>
        <div className="review-copy"><button type="button" className="problem-title" onClick={() => actions.open(problem.id)}>{problem.title}</button>
          <div className="review-meta"><Difficulty value={problem.difficulty} /><span>{entry.status}</span>
            {entry.solvedAt && <span>Last solved {new Date(entry.solvedAt).toLocaleDateString()}</span>}
            {entry.review && <span className={entry.review.due <= today ? 'review-due' : ''}>Due {entry.review.due}</span>}
          </div>
          {entry.notes && <p className="review-note">{entry.notes}</p>}
        </div>
        {needsReview(entry) && <Button onClick={() => onReviewed(problem.id)}><Check size={16} /> Complete revision</Button>}
      </article>)}
    </section>
  </>
}
