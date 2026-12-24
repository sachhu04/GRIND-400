import source from './problems.json'
import metadata from './practice.json'

export const difficulties = ['Easy', 'Medium', 'Hard', 'Unknown'] as const
export type Difficulty = typeof difficulties[number]

export interface PracticeLink {
  platform: string
  url: string
  label?: string
  premium?: boolean
}

export interface Practice {
  difficulty: Difficulty
  links: PracticeLink[]
}

export interface Problem extends Practice {
  id: number
  title: string
  topic: string
}

export const problems: Problem[] = source.map((item) => ({
  ...item,
  ...((metadata as Record<string, Practice>)[item.id] ?? { difficulty: 'Unknown', links: [] }),
}))

export const problemById = new Map(problems.map((problem) => [problem.id, problem]))
const grouped = new Map<string, Problem[]>()
for (const problem of problems) {
  const items = grouped.get(problem.topic)
  if (items) items.push(problem)
  else grouped.set(problem.topic, [problem])
}
export const topics = Array.from(grouped, ([name, items]) => ({ name, items, id: items[0].id }))
export const platforms = [...new Set(problems.flatMap((problem) => problem.links.map((link) => link.platform)))].sort()
export const problemNumber = (id: number) => String(id).padStart(3, '0')
