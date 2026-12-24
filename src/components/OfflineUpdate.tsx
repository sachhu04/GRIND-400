import { useEffect, useState } from 'react'
import { Button } from './ui'

export function OfflineUpdate() {
  const [update, setUpdate] = useState<{ apply: () => void }>()
  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
    const workers = navigator.serviceWorker
    let mounted = true
    let registration: ServiceWorkerRegistration | undefined
    let hadController = Boolean(workers.controller)
    let requested = false
    let installing: ServiceWorker | null = null

    const announce = () => {
      const waiting = registration?.waiting
      if (waiting && hadController && mounted) {
        setUpdate({ apply: () => {
          requested = true
          waiting.postMessage('activate-update')
        } })
      }
    }
    const watchInstall = () => {
      installing?.removeEventListener('statechange', announce)
      installing = registration?.installing ?? null
      installing?.addEventListener('statechange', announce)
    }
    const onController = () => {
      if (requested) window.location.reload()
      else if (hadController) setUpdate({ apply: () => window.location.reload() })
      hadController = true
    }
    const check = () => {
      if (!document.hidden) void registration?.update().catch(() => undefined)
    }

    workers.addEventListener('controllerchange', onController)
    document.addEventListener('visibilitychange', check)
    const timer = window.setInterval(check, 30 * 60 * 1000)
    const base = new URL(import.meta.env.BASE_URL, document.baseURI)
    void workers.register(new URL('sw.js', base), { updateViaCache: 'none' }).then((result) => {
      if (!mounted) return
      registration = result
      announce()
      watchInstall()
      result.addEventListener('updatefound', watchInstall)
    }).catch(() => undefined)

    return () => {
      mounted = false
      workers.removeEventListener('controllerchange', onController)
      document.removeEventListener('visibilitychange', check)
      registration?.removeEventListener('updatefound', watchInstall)
      installing?.removeEventListener('statechange', announce)
      window.clearInterval(timer)
    }
  }, [])

  return update && <aside className="update-banner" aria-label="Application update">
    <p role="status">A new version of GRIND 400 is ready.</p>
    <Button onClick={update.apply}>Reload to update</Button>
  </aside>
}
