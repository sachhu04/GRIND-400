import { moveDay, newProgress, setStatus, updateEntry, type Progress } from './progress'

export function createDemo(today: string, theme: Progress['settings']['theme']) {
  const initial = newProgress()
  let demo: Progress = { ...initial, settings: { ...initial.settings, theme, spaced: true } }
  for (let index = 0; index < 12; index++) {
    const day = moveDay(today, -Math.floor((11 - index) / 3))
    demo = setStatus(demo, index + 1, 'Solved', new Date(day + 'T12:00:00'))
  }
  demo = setStatus(demo, 13, 'Attempted', new Date(today + 'T12:00:00'))
  demo = setStatus(demo, 14, 'Needs Revision', new Date(today + 'T12:00:00'))
  demo = updateEntry(demo, 13, { bookmarked: true, notes: 'Try the in-place approach and check the all-negative case.' })
  return { ...demo, lastOpened: 13 }
}
