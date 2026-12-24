import { useCallback, useEffect, useLayoutEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { localDay, newProgress, parseProgress, storageKey, type Progress } from './progress'

function readInitialProgress() {
  try {
    const raw = window.localStorage.getItem(storageKey)
    return { progress: raw === null ? newProgress() : parseProgress(raw), raw, failed: false }
  } catch {
    return { progress: newProgress(), raw: null, failed: true }
  }
}

export function useProgress() {
  const [initial] = useState(readInitialProgress)
  const [progress, setSnapshot] = useState(initial.progress)
  const [storageFailed, setStorageFailed] = useState(initial.failed)
  const [today, setToday] = useState(() => localDay(new Date()))
  const latest = useRef({ raw: initial.raw, progress: initial.progress, unsaved: false })

  const readLatest = useCallback(() => {
    const cached = latest.current
    if (cached.unsaved) return cached.progress
    const raw = window.localStorage.getItem(storageKey)
    if (cached.raw === raw) return cached.progress
    if (raw === null) throw new Error('Browser progress was removed from storage.')
    const next = parseProgress(raw)
    latest.current = { raw, progress: next, unsaved: false }
    return next
  }, [])

  const setProgress = useCallback<Dispatch<SetStateAction<Progress>>>((update) => {
    let base = latest.current.progress
    try {
      // Apply an edit to the most recent snapshot even before a storage event arrives.
      base = readLatest()
    } catch {
      // Keep the in-memory copy available if the browser removed or blocked the saved data.
    }

    const next = typeof update === 'function' ? update(base) : update
    latest.current = { ...latest.current, progress: next, unsaved: true }
    setSnapshot(next)
    try {
      const raw = JSON.stringify(next)
      window.localStorage.setItem(storageKey, raw)
      latest.current = { raw, progress: next, unsaved: false }
      setStorageFailed(false)
    } catch {
      setStorageFailed(true)
    }
  }, [readLatest])

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== storageKey && event.key !== null) return
      if (latest.current.unsaved) return
      try {
        if (event.storageArea !== window.localStorage) return
        setSnapshot(readLatest())
        setStorageFailed(false)
      } catch {
        setStorageFailed(true)
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [readLatest])

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = progress.settings.theme
  }, [progress.settings.theme])

  useEffect(() => {
    const refresh = () => setToday(localDay(new Date()))
    const timer = window.setInterval(refresh, 15000)
    window.addEventListener('focus', refresh)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', refresh)
    }
  }, [])

  return { progress, setProgress, storageFailed, today }
}
