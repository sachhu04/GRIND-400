import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { legacyStorageKey, localDay, newProgress, parseProgress, storageKey, type Progress } from './progress'

type StorageIssue = { message: string; savedCopy?: string }
type Snapshot = { raw: string | null; progress: Progress; dirty: boolean; readable: boolean }

const blockedMessage = 'Browser storage is unavailable. Export your current progress before leaving.'
const unreadableMessage = 'Saved progress could not be read. Export a backup from Settings before leaving. You can also download the original data there.'

function readRaw() {
  return window.localStorage.getItem(storageKey) ?? window.localStorage.getItem(legacyStorageKey)
}

function readInitialProgress() {
  let raw = null
  try {
    raw = readRaw()
    return { raw, progress: raw === null ? newProgress() : parseProgress(raw) }
  } catch {
    const issue: StorageIssue = raw === null ? { message: blockedMessage } : { message: unreadableMessage, savedCopy: raw }
    return { raw, progress: newProgress(), issue }
  }
}

export function useProgress() {
  const [initial] = useState(readInitialProgress)
  const [progress, setSnapshot] = useState(initial.progress)
  const [storageIssue, setStorageIssue] = useState(initial.issue)
  const [today, setToday] = useState(() => localDay(new Date()))
  const latest = useRef<Snapshot>({
    raw: initial.raw, progress: initial.progress, dirty: false, readable: initial.issue?.savedCopy === undefined,
  })
  const pending = useRef<{ update: SetStateAction<Progress>; replace: boolean }[]>([])
  const locking = useRef(false)

  const save = useCallback((update: SetStateAction<Progress>, replace = false) => {
    setToday(localDay(new Date()))
    const cached = latest.current
    let raw = cached.raw
    let base = cached.progress
    let readable = cached.readable
    let issue: StorageIssue | undefined
    try {
      raw = readRaw()
      if (raw === cached.raw) {
        if (!readable) issue = { message: unreadableMessage, savedCopy: raw ?? undefined }
      } else {
        try {
          const saved = raw === null ? newProgress() : parseProgress(raw)
          readable = true
          if (cached.dirty) {
            issue = { message: 'Saved progress changed in another tab while these edits were unsaved. Export a backup before leaving.', savedCopy: raw ?? undefined }
          } else {
            base = saved
          }
        } catch {
          readable = false
          issue = { message: unreadableMessage, savedCopy: raw ?? undefined }
        }
      }
    } catch {
      issue = { message: blockedMessage }
    }
    const next = typeof update === 'function' ? update(base) : update
    if (next === cached.progress && raw === cached.raw && issue === undefined && !cached.dirty && !replace) return
    setSnapshot(next)
    if (replace || !issue) {
      try {
        const serialized = JSON.stringify(next)
        window.localStorage.setItem(storageKey, serialized)
        latest.current = { raw: serialized, progress: next, dirty: false, readable: true }
        setStorageIssue(undefined)
        return
      } catch {
        issue = { message: blockedMessage }
      }
    }
    latest.current = {
      raw: cached.dirty ? cached.raw : raw, progress: next, dirty: true,
      readable: cached.dirty ? cached.readable : readable,
    }
    setStorageIssue(issue)
  }, [])

  const flush = useCallback(() => {
    for (const { update, replace } of pending.current.splice(0)) save(update, replace)
  }, [save])

  const persist = useCallback((update: SetStateAction<Progress>, replace = false) => {
    if (!navigator.locks) {
      save(update, replace)
      return
    }
    setSnapshot(update)
    setToday(localDay(new Date()))
    pending.current.push({ update, replace })
    if (locking.current) return
    locking.current = true
    // LocalStorage reads and writes are synchronous but the pair needs a cross-tab lock.
    const commit = () => {
      locking.current = false
      flush()
    }
    void navigator.locks.request(storageKey, commit).catch(commit)
  }, [flush, save])
  const setProgress = useCallback<Dispatch<SetStateAction<Progress>>>((update) => persist(update), [persist])
  const replaceProgress = useCallback<Dispatch<SetStateAction<Progress>>>((update) => persist(update, true), [persist])

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== storageKey && event.key !== legacyStorageKey && event.key !== null) return
      if (latest.current.dirty || pending.current.length) return
      let raw = null
      try {
        if (event.storageArea !== window.localStorage) return
        raw = readRaw()
        if (raw === latest.current.raw) return
        const next = raw === null ? newProgress() : parseProgress(raw)
        latest.current = { raw, progress: next, dirty: false, readable: true }
        setSnapshot(next)
        setStorageIssue(undefined)
      } catch {
        setStorageIssue(raw === null ? { message: blockedMessage } : { message: unreadableMessage, savedCopy: raw })
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  useEffect(() => {
    // The page may close before a queued lock is granted. Persist any remaining edits while storage is still available.
    window.addEventListener('pagehide', flush)
    return () => window.removeEventListener('pagehide', flush)
  }, [flush])

  useEffect(() => {
    const refresh = () => setToday(localDay(new Date()))
    const timer = window.setInterval(refresh, 15000)
    window.addEventListener('focus', refresh)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', refresh)
    }
  }, [])

  return { progress, setProgress, replaceProgress, storageIssue, today }
}
