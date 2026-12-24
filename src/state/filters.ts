import { difficulties, platforms, problemNumber, problems, topics, type Problem } from '../data/catalog'
import { isSolved, lookup, needsReview, statuses, type Progress } from './progress'

export const sorts = ['Sheet order', 'Title', 'Difficulty', 'Status'] as const
export type Filters = ReturnType<typeof readFilters>

export function readFilters(params: URLSearchParams) {
  const option = (key: string, values: readonly string[]) => {
    const value = params.get(key) ?? ''
    return values.includes(value) ? value : ''
  }
  return {
    q: (params.get('q') ?? '').slice(0, 150),
    topic: option('topic', topics.map(({ name }) => name)),
    difficulty: option('difficulty', difficulties),
    platform: option('platform', [...platforms, 'Search fallback']),
    status: option('status', [...statuses, 'Unsolved']),
    sort: option('sort', sorts),
    bookmarked: params.get('bookmarked') === '1',
    review: params.get('review') === '1',
  }
}

export function searchMatches(problem: Problem, query: string) {
  const normalized = query.toLowerCase().trim()
  if (/^#?\d{1,3}$/.test(normalized)) {
    return problem.id === Number(normalized.replace('#', ''))
  }
  const text = `${problemNumber(problem.id)} ${problem.title} ${problem.topic}`.toLowerCase()
  return normalized.split(/\s+/).every((token) => text.includes(token))
}

export function filterProblems(filters: Filters, progress: Progress) {
  const result = problems.filter((problem) => {
    const entry = lookup(progress, problem.id)
    return searchMatches(problem, filters.q)
      && (!filters.topic || problem.topic === filters.topic)
      && (!filters.difficulty || problem.difficulty === filters.difficulty)
      && (!filters.platform || (filters.platform === 'Search fallback'
        ? !problem.links.length : problem.links.some(({ platform }) => platform === filters.platform)))
      && (!filters.status || (filters.status === 'Unsolved' ? !isSolved(entry) : entry.status === filters.status))
      && (!filters.bookmarked || entry.bookmarked)
      && (!filters.review || needsReview(entry))
  })

  if (filters.sort === 'Title') result.sort((a, b) => a.title.localeCompare(b.title))
  if (filters.sort === 'Difficulty') result.sort((a, b) => difficulties.indexOf(a.difficulty) - difficulties.indexOf(b.difficulty))
  if (filters.sort === 'Status') result.sort((a, b) => statuses.indexOf(lookup(progress, a.id).status) - statuses.indexOf(lookup(progress, b.id).status))
  return result
}
