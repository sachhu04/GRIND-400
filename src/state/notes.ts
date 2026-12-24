import { problemNumber, problems } from '../data/catalog'
import { lookup, type Progress } from './progress'

export function exportNotes(progress: Progress) {
  const sections = problems.flatMap((problem) => {
    const notes = lookup(progress, problem.id).notes.trim()
    return notes ? [`## #${problemNumber(problem.id)} · ${problem.title}\n\n${notes}`] : []
  })
  return sections.length ? ['# GRIND 400 notes', ...sections].join('\n\n') + '\n' : ''
}
