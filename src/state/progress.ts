import { isProblemId, problemCount } from '../data/sheet'

export const statuses = ['Not Started', 'Attempted', 'Solved', 'Needs Revision'] as const
export type Status = typeof statuses[number]
export const intervals = [1, 3, 7, 14, 30]
export const legacyStorageKey = 'grind400.progress.v1'
export const storageKey = 'grind400.progress.v2'

export interface Review {
  step: number
  due: string
}

export interface Entry {
  status: Status
  bookmarked: boolean
  notes: string
  solvedAt?: string
  review?: Review
  reviewFrom?: Exclude<Status, 'Needs Revision'>
}

export interface Activity {
  id: number
  kind: 'attempted' | 'solved' | 'reviewed'
  at: string
  day: string
}

export interface Progress {
  version: 2
  lastOpened?: number
  entries: Record<number, Entry>
  activity: Activity[]
  settings: { theme: 'dark' | 'light'; goal: number; spaced: boolean }
}

export const blankEntry: Entry = { status: 'Not Started', bookmarked: false, notes: '' }
export const newProgress = (): Progress => ({
  version: 2, entries: {}, activity: [], settings: { theme: 'dark', goal: 3, spaced: false },
})

export function localDay(date: Date) {
  return [String(date.getFullYear()).padStart(4, '0'), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
}

export function moveDay(day: string, offset: number) {
  const date = new Date(day + 'T12:00:00Z')
  date.setUTCDate(date.getUTCDate() + offset)
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10)
}

export const lookup = (progress: Progress, id: number) => progress.entries[id] ?? blankEntry
export const isSolved = (entry: Entry) => Boolean(entry.solvedAt)
export const needsReview = (entry: Entry) => entry.status === 'Needs Revision' || Boolean(entry.review)

export function updateEntry(progress: Progress, id: number, patch: Partial<Entry>): Progress {
  if (!isProblemId(id)) return progress
  return { ...progress, entries: { ...progress.entries, [id]: { ...lookup(progress, id), ...patch } } }
}

function record(progress: Progress, id: number, kind: Activity['kind'], now: Date): Progress {
  const day = localDay(now)
  if (kind === 'solved' && progress.activity.some((event) => event.kind === kind && event.id === id && event.day === day)) return progress
  return { ...progress, activity: [...progress.activity, { id, kind, at: now.toISOString(), day }] }
}

export function setStatus(progress: Progress, id: number, status: Status, now = new Date()): Progress {
  const current = lookup(progress, id)
  if (current.status === status || !isProblemId(id)) return progress
  if (status === 'Needs Revision') {
    return updateEntry(progress, id, { status, reviewFrom: current.status === 'Needs Revision' ? current.reviewFrom : current.status, review: current.review ?? (progress.settings.spaced ? { step: 0, due: localDay(now) } : undefined) })
  }
  if (status === 'Solved') {
    if (isSolved(current)) return updateEntry(progress, id, { status, review: current.review, reviewFrom: undefined })
    const review = progress.settings.spaced ? { step: 0, due: moveDay(localDay(now), intervals[0]) } : undefined
    return record(updateEntry(progress, id, { status, solvedAt: now.toISOString(), review, reviewFrom: undefined }), id, 'solved', now)
  }
  const updated = updateEntry(progress, id, { status, solvedAt: undefined, review: undefined, reviewFrom: undefined })
  return status === 'Attempted' ? record(updated, id, 'attempted', now) : updated
}

export function completeReview(progress: Progress, id: number, now = new Date()): Progress {
  const current = lookup(progress, id)
  if (!needsReview(current)) return progress
  const step = current.review ? current.review.step + 1 : 0
  const review = progress.settings.spaced && step < intervals.length
    ? { step, due: moveDay(localDay(now), intervals[step]) }
    : undefined
  return record(updateEntry(progress, id, { status: isSolved(current) ? 'Solved' : 'Attempted', review, reviewFrom: undefined }), id, 'reviewed', now)
}

export function toggleReview(progress: Progress, id: number, now = new Date()): Progress {
  const entry = lookup(progress, id)
  if (!needsReview(entry)) return setStatus(progress, id, 'Needs Revision', now)
  const status = entry.status !== 'Needs Revision' ? entry.status
    : isSolved(entry) ? 'Solved' : entry.reviewFrom === 'Not Started' ? 'Not Started' : 'Attempted'
  return updateEntry(progress, id, { status, review: undefined, reviewFrom: undefined })
}

export function solvedByDay(activity: Activity[]) {
  const days = new Map<string, Set<number>>()
  for (const event of activity) {
    if (event.kind !== 'solved') continue
    const ids = days.get(event.day) ?? new Set()
    ids.add(event.id)
    days.set(event.day, ids)
  }
  return days
}

export function streaks(days: Iterable<string>, today: string) {
  const sorted = [...new Set(days)].filter((day) => day <= today).sort()
  let longest = 0
  let run = 0
  let previous = ''
  for (const day of sorted) {
    run = previous === moveDay(day, -1) ? run + 1 : 1
    longest = Math.max(run, longest)
    previous = day
  }
  return { current: previous === today || previous === moveDay(today, -1) ? run : 0, longest }
}

const object = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const stamp = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value
const dayString = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && moveDay(value, 0) === value

function validReview(value: unknown): boolean {
  return object(value) && typeof value.step === 'number' && Number.isInteger(value.step)
    && value.step >= 0 && value.step < intervals.length && dayString(value.due)
}

export function parseProgress(raw: string): Progress {
  const data: unknown = JSON.parse(raw)
  if (!object(data) || (data.version !== 1 && data.version !== 2) || !object(data.entries) || !object(data.settings) || !Array.isArray(data.activity)) {
    throw new Error('Choose a version 1 or 2 GRIND 400 progress file.')
  }
  const lastOpened = data.version === 2 ? data.lastOpened : undefined
  if (lastOpened !== undefined && !isProblemId(lastOpened)) throw new Error('The progress file contains an invalid last opened problem.')
  const { theme, goal, spaced } = data.settings
  if ((theme !== 'dark' && theme !== 'light') || typeof goal !== 'number' || !Number.isInteger(goal) || goal < 1 || goal > problemCount || typeof spaced !== 'boolean') {
    throw new Error('The progress file contains invalid settings.')
  }
  for (const [id, entry] of Object.entries(data.entries)) {
    if (String(Number(id)) !== id || !isProblemId(Number(id)) || !object(entry) || !statuses.includes(entry.status as Status)
      || typeof entry.bookmarked !== 'boolean' || typeof entry.notes !== 'string' || entry.notes.length > 10000
      || (entry.solvedAt !== undefined && !stamp(entry.solvedAt)) || (entry.review !== undefined && !validReview(entry.review))
      || (entry.reviewFrom !== undefined && (entry.status !== 'Needs Revision' || !statuses.slice(0, 3).includes(entry.reviewFrom as Status)))
      || (entry.status === 'Solved' && !entry.solvedAt)
      || ((entry.status === 'Not Started' || entry.status === 'Attempted') && entry.solvedAt)) {
      throw new Error('The progress file contains an invalid problem record.')
    }
  }
  for (const event of data.activity) {
    if (!object(event) || !isProblemId(event.id)
      || !['attempted', 'solved', 'reviewed'].includes(event.kind as string) || !stamp(event.at) || !dayString(event.day)) {
      throw new Error('The progress file contains an invalid activity record.')
    }
  }
  return { version: 2, ...(lastOpened === undefined ? {} : { lastOpened }), entries: data.entries as Progress['entries'], activity: data.activity as Activity[], settings: { theme, goal, spaced } }
}

export const exportProgress = (progress: Progress) => JSON.stringify(progress, null, 2)
