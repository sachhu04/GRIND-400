import { describe, expect, it } from 'vitest'
import { difficulties, problems, topics } from '../data/catalog'
import { completionEstimate, summarize } from './metrics'
import { filterProblems, readFilters, searchMatches } from './filters'
import {
  completeReview, exportProgress, isSolved, localDay, lookup, moveDay, newProgress, parseProgress,
  setStatus, storageKey, streaks, toggleReview, updateEntry,
} from './progress'

import { revisionViews } from './revision'
import { exportNotes } from './notes'

const day = (value: string) => new Date(value + 'T12:00:00')

describe('PDF catalog', () => {
  it('contains all unique IDs and titles in source order', () => {
    expect(problems.map(({ id }) => id)).toEqual(Array.from({ length: 400 }, (_, index) => index + 1))
    expect(new Set(problems.map(({ title }) => title.toLowerCase())).size).toBe(400)
    expect(topics).toHaveLength(31)
    expect(topics.map(({ id }) => id)).toEqual([
      1, 16, 24, 29, 43, 47, 66, 87, 109, 129, 141, 159, 170, 191, 232, 244,
      254, 285, 301, 312, 323, 333, 343, 356, 363, 368, 377, 381, 390, 394, 399,
    ])
    expect(problems[79].title).toBe('Book Allocation Problem / Split Array Largest Sum')
    expect(problems[399].title).toBe('Count Primes')
  })

  it('stores recognized difficulties and HTTPS practice links', () => {
    for (const problem of problems) {
      expect(difficulties).toContain(problem.difficulty)
      expect(new Set(problem.links.map(({ url }) => url)).size).toBe(problem.links.length)
      for (const link of problem.links) expect(new URL(link.url).protocol).toBe('https:')
    }
  })
})

describe('search and filtering', () => {
  it('matches number, title and topic', () => {
    expect(searchMatches(problems[0], '#001')).toBe(true)
    expect(searchMatches(problems[0], 'find hashing')).toBe(true)
    expect(searchMatches(problems[0], '10')).toBe(false)
  })

  it('combines progress and catalog filters while preserving source data', () => {
    let progress = setStatus(newProgress(), 5, 'Solved', day('2025-04-05'))
    progress = updateEntry(progress, 5, { bookmarked: true })
    const filters = readFilters(new URLSearchParams({ q: 'sum', topic: 'Arrays & Hashing', difficulty: 'Easy', platform: 'LeetCode', status: 'Solved', bookmarked: '1', sort: 'Title' }))
    expect(filterProblems(filters, progress).map(({ id }) => id)).toEqual([5])
    expect(filterProblems(readFilters(new URLSearchParams({ status: 'Unsolved' })), progress)).toHaveLength(399)
    expect(problems[0].id).toBe(1)
  })
})

describe('progress and activity', () => {
  it('does not double count a problem solved twice on the same day', () => {
    const date = day('2025-04-07')
    let progress = setStatus(newProgress(), 1, 'Attempted', date)
    progress = setStatus(progress, 1, 'Solved', date)
    progress = setStatus(progress, 1, 'Not Started', date)
    progress = setStatus(progress, 1, 'Solved', date)
    progress = setStatus(progress, 1, 'Needs Revision', date)
    const summary = summarize(progress, '2025-04-07')
    expect(summary).toMatchObject({ solved: 1, remaining: 399, percent: .25, today: 1, current: 1, longest: 1, due: 1 })
    expect(summary.topics[0]).toMatchObject({ solved: 1, total: 15 })
    expect(isSolved(lookup(progress, 1))).toBe(true)
    expect(progress.activity.filter(({ kind }) => kind === 'solved')).toHaveLength(1)
  })

  it('keeps yesterday’s streak open and handles gaps and month changes', () => {
    const dates = ['2025-03-01', '2025-02-28', '2025-03-05', '2025-03-06', '2025-03-07', '2025-03-07']
    expect(streaks(dates, '2025-03-08')).toEqual({ current: 3, longest: 3 })
    expect(streaks(dates, '2025-03-09')).toEqual({ current: 0, longest: 3 })
  })
  it('uses local calendar days across midnight and advances through leap days', () => {
    const before = new Date(2024, 1, 29, 23, 59)
    const after = new Date(2024, 2, 1, 0, 1)
    const progress = setStatus(setStatus(newProgress(), 1, 'Solved', before), 2, 'Solved', after)
    expect(progress.activity.map(({ day }) => day)).toEqual(['2024-02-29', '2024-03-01'])
    expect(localDay(after)).toBe(moveDay(localDay(before), 1))
    expect(moveDay('2025-03-09', 1)).toBe('2025-03-10')
  })

  it('estimates using recent first solves and includes days with no solves', () => {
    let progress = setStatus(newProgress(), 1, 'Solved', day('2026-02-01'))
    progress = setStatus(progress, 2, 'Solved', day('2026-02-03'))
    progress = setStatus(progress, 1, 'Not Started', day('2026-02-04'))
    progress = setStatus(progress, 1, 'Solved', day('2026-02-04'))
    expect(completionEstimate(progress.activity, '2026-02-04', 6)).toBe('2026-02-16')
    expect(completionEstimate(progress.activity, '2026-04-01', 6)).toBeUndefined()
    expect(completionEstimate(progress.activity, '2026-02-04', 0)).toBeUndefined()
  })

})

describe('spaced repetition', () => {
  it('schedules 1, 3, 7, 14 and 30-day intervals and clears the last review', () => {
    const initial = newProgress()
    initial.settings.spaced = true
    let progress = setStatus(initial, 1, 'Solved', day('2025-01-30'))
    expect(lookup(progress, 1).review?.due).toBe('2025-01-31')
    for (const [previous, next] of [
      ['2025-01-31', '2025-02-03'],
      ['2025-02-03', '2025-02-10'],
      ['2025-02-10', '2025-02-24'],
      ['2025-02-24', '2025-03-26'],
    ]) {
      progress = completeReview(progress, 1, day(previous))
      expect(lookup(progress, 1).review?.due).toBe(next)
    }
    progress = completeReview(progress, 1, day('2025-03-26'))
    expect(lookup(progress, 1).review).toBeUndefined()
    expect(summarize(progress, '2025-03-26')).toMatchObject({ solved: 1, review: 0, today: 0 })
  })

  it('handles manual revision without scheduling', () => {
    const date = day('2025-03-01')
    const queued = setStatus(newProgress(), 3, 'Needs Revision', date)
    expect(lookup(queued, 3).reviewFrom).toBe('Not Started')
    const reviewed = completeReview(queued, 3, date)
    expect(lookup(reviewed, 3)).toMatchObject({ status: 'Attempted', review: undefined })
  })
})

describe('backup and persistence', () => {
  it('round-trips a versioned export through LocalStorage', () => {
    let progress = setStatus(newProgress(), 5, 'Solved', day('2025-04-07'))
    progress = updateEntry(progress, 5, { notes: 'Use a map.', bookmarked: true })
    window.localStorage.setItem(storageKey, exportProgress(progress))
    expect(parseProgress(window.localStorage.getItem(storageKey) ?? '')).toEqual(progress)
    window.localStorage.removeItem(storageKey)
  })

  it('rejects invalid import versions, IDs, dates and payloads', () => {
    expect(() => parseProgress('{')).toThrow()
    expect(() => parseProgress('{"version":2}')).toThrow('version 1')
    expect(() => parseProgress('{"version":1,"settings":{"theme":"dark","goal":0,"spaced":false},"entries":{},"activity":[]}')).toThrow('settings')
    const initial = newProgress()
    initial.entries[401] = { status: 'Attempted', bookmarked: false, notes: '' }
    expect(() => parseProgress(exportProgress(initial))).toThrow('problem record')
    delete initial.entries[401]
    initial.activity = [{ id: 1, kind: 'solved', at: day('2025-01-01').toISOString(), day: '2025-02-31' }]
    expect(() => parseProgress(exportProgress(initial))).toThrow('activity record')
  })
})

it('orders revision by due day, places manual revisions first on ties, and respects future dates', () => {
  let progress = newProgress()
  progress.settings.spaced = true
  progress = setStatus(progress, 1, 'Solved', day('2026-02-02'))
  progress = setStatus(progress, 2, 'Needs Revision', day('2026-02-03'))
  progress = setStatus(progress, 3, 'Solved', day('2026-02-01'))
  progress = setStatus(progress, 4, 'Solved', day('2026-02-03'))
  expect(revisionViews(progress, '2026-02-03')['Revision queue'].map(({ problem }) => problem.id)).toEqual([3, 2, 1, 4])
  expect(lookup(toggleReview(progress, 2), 2).status).toBe('Not Started')
})

it('migrates a version 1 backup and preserves its activity and notes', () => {
  const original = setStatus(newProgress(), 1, 'Solved', day('2026-03-04'))
  const saved = updateEntry(original, 1, { notes: 'Check edge cases.' })
  expect(parseProgress(JSON.stringify({ ...saved, version: 1 }))).toEqual(saved)
  expect(parseProgress(exportProgress({ ...saved, lastOpened: 400 })).lastOpened).toBe(400)
  expect(() => parseProgress(exportProgress({ ...saved, lastOpened: 401 }))).toThrow('last opened')
  expect(exportNotes(saved)).toContain('## #001 · Find All Numbers Disappeared in Array\n\nCheck edge cases.')
})
