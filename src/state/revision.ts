import { problems, type Problem } from '../data/catalog'
import { lookup, needsReview, type Entry, type Progress } from './progress'

type RevisionItem = { problem: Problem; entry: Entry }
const priority = (entry: Entry) => entry.status === 'Needs Revision' ? 0 : 1

export function revisionViews(progress: Progress, today: string) {
  const entries = problems.map((problem): RevisionItem => ({ problem, entry: lookup(progress, problem.id) }))
  return {
    'Revision queue': entries.filter(({ entry }) => needsReview(entry)).sort((a, b) =>
      (a.entry.review?.due ?? today).localeCompare(b.entry.review?.due ?? today)
      || priority(a.entry) - priority(b.entry) || a.problem.id - b.problem.id),
    Attempted: entries.filter(({ entry }) => entry.status === 'Attempted'),
    Bookmarks: entries.filter(({ entry }) => entry.bookmarked),
    Notes: entries.filter(({ entry }) => entry.notes.trim()),
  }
}
