import { lazy, Suspense, useCallback, useLayoutEffect, useRef, useState, type SetStateAction } from 'react'
import { Landing } from './features/Landing'
import { createDemo } from './state/demo'
import { useRoute } from './state/navigation'
import { useProgress } from './state/useProgress'
import type { Progress } from './state/progress'

const Workspace = lazy(() => import('./Workspace'))

export default function App() {
  const { page, params } = useRoute()
  const saved = useProgress()
  const [demo, setDemo] = useState<Progress>()
  const progress = demo ?? saved.progress
  const theme = progress.settings.theme
  const previousTheme = useRef(theme)
  const updateDemo = useCallback((update: SetStateAction<Progress>) => setDemo((previous) =>
    previous && (typeof update === 'function' ? update(previous) : update)), [])
  const setProgress = demo ? updateDemo : saved.setProgress
  const toggleTheme = () => setProgress((previous) => ({
    ...previous, settings: { ...previous.settings, theme: previous.settings.theme === 'dark' ? 'light' : 'dark' },
  }))

  useLayoutEffect(() => {
    const root = document.documentElement
    if (previousTheme.current !== theme) root.classList.add('theme-transition')
    previousTheme.current = theme
    root.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#09090b' : '#f6f7f4')
    const timer = window.setTimeout(() => root.classList.remove('theme-transition'), 250)
    return () => { window.clearTimeout(timer); root.classList.remove('theme-transition') }
  }, [theme])

  if (page === 'home') return <Landing theme={theme} onTheme={toggleTheme} />

  return <Suspense fallback={<p className="route-loading" role="status">Loading workspace…</p>}>
    <Workspace page={page} params={params} today={saved.today} progress={progress} setProgress={setProgress}
      replaceProgress={demo ? setProgress : saved.replaceProgress} storageIssue={demo ? undefined : saved.storageIssue}
      onTheme={toggleTheme} demo={Boolean(demo)}
      onDemo={() => setDemo(demo ? undefined : createDemo(saved.today, theme))} />
  </Suspense>
}
