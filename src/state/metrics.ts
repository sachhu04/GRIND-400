import { difficulties, problems, topics } from '../data/catalog'
import { isSolved, lookup, moveDay, needsReview, solvedByDay, streaks, type Activity, type Progress } from './progress'

export function summarize(progress: Progress, today: string) {
  const solved = problems.filter(({ id }) => isSolved(lookup(progress, id))).length
  const days = solvedByDay(progress.activity)
  return {
    total: problems.length,
    solved,
    remaining: problems.length - solved,
    percent: solved / problems.length * 100,
    today: days.get(today)?.size ?? 0,
    ...streaks(days.keys(), today),
    review: problems.filter(({ id }) => needsReview(lookup(progress, id))).length,
    due: problems.filter(({ id }) => {
      const entry = lookup(progress, id)
      return entry.review ? entry.review.due <= today : entry.status === 'Needs Revision'
    }).length,
    difficulty: difficulties.map((name) => {
      const items = problems.filter((problem) => problem.difficulty === name)
      return { name, total: items.length, solved: items.filter(({ id }) => isSolved(lookup(progress, id))).length }
    }),
    topics: topics.map(({ name, id, items }) => ({
      name, id, total: items.length, solved: items.filter((item) => isSolved(lookup(progress, item.id))).length,
    })),
  }
}

export function completionEstimate(activity: Activity[], today: string, remaining: number) {
  if (!remaining) return undefined
  const firstSolves = new Map<number, string>()
  for (const { id, day, kind } of activity) {
    if (kind !== 'solved' || day > today) continue
    const first = firstSolves.get(id)
    if (!first || day < first) firstSolves.set(id, day)
  }
  const start = moveDay(today, -27)
  const recent = [...firstSolves.values()].filter((day) => day >= start)
  if (!recent.length) return undefined
  const oldest = [...firstSolves.values()].sort()[0]
  const days = oldest < start ? 28 : (Date.parse(today) - Date.parse(oldest)) / 86400000 + 1
  return moveDay(today, Math.ceil(remaining * days / recent.length))
}
