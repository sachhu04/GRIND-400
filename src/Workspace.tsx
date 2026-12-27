import { Check, X } from 'lucide-react'
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { Shell } from './components/Shell'
import { IconButton } from './components/ui'
import { problemById, problems } from './data/catalog'
import { Shortcuts } from './features/Shortcuts'
import type { ProblemActions } from './features/ProblemControls'
import { filterProblems, readFilters } from './state/filters'
import { summarize } from './state/metrics'
import { go, routeHref, type WorkspacePage } from './state/navigation'
import { completeReview, isSolved, lookup, setStatus, toggleReview, updateEntry, type Progress } from './state/progress'

const Analytics = lazy(() => import('./features/Analytics').then(({ Analytics }) => ({ default: Analytics })))
const Command = lazy(() => import('./features/Command').then(({ Command }) => ({ default: Command })))
const Overview = lazy(() => import('./features/Overview').then(({ Overview }) => ({ default: Overview })))
const ProblemDetail = lazy(() => import('./features/ProblemDetail').then(({ ProblemDetail }) => ({ default: ProblemDetail })))
const ProblemSheet = lazy(() => import('./features/Problems').then(({ ProblemSheet }) => ({ default: ProblemSheet })))
const Review = lazy(() => import('./features/Review').then(({ Review }) => ({ default: Review })))
const Settings = lazy(() => import('./features/Settings').then(({ Settings }) => ({ default: Settings })))

export default function Workspace({ page, params, progress, setProgress, replaceProgress, today, storageIssue, onTheme, demo, onDemo }: {
  page: WorkspacePage
  params: URLSearchParams
  progress: Progress
  setProgress: Dispatch<SetStateAction<Progress>>
  replaceProgress: Dispatch<SetStateAction<Progress>>
  today: string
  storageIssue?: { message: string; savedCopy?: string }
  onTheme: () => void
  demo: boolean
  onDemo: () => void
}) {
  const [command, setCommand] = useState(false)
  const [shortcuts, setShortcuts] = useState(false)
  const [toast, setToast] = useState('')
  const timer = useRef<number | undefined>(undefined)
  const selected = problemById.get(Number(params.get('problem')))
  const selectedId = selected?.id
  const shuffling = (page === 'overview' || page === 'sheet') && params.get('shuffle') === '1'
  const shufflePool = () => page === 'sheet' ? filterProblems(readFilters(params), progress)
    : problems.filter(({ id }) => !isSolved(lookup(progress, id)))
  const lastShuffle = useRef<number | undefined>(undefined)
  const canShuffleAgain = shuffling && shufflePool().some(({ id }) => id !== selectedId)
  const showSummary = page === 'overview' || page === 'analytics'
  const summary = useMemo(() => showSummary ? summarize(progress, today) : undefined, [progress, showSummary, today])

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey || event.repeat) return
      const key = event.key.toLowerCase()
      if (key !== 'k' && key !== '/') return
      if (document.querySelector('.sidebar-mobile-open')) return
      if (document.querySelector('[role="dialog"]') && !(key === 'k' ? command : shortcuts)) return
      event.preventDefault()
      if (key === 'k' && !shortcuts) setCommand(!command)
      if (key === '/' && !command) setShortcuts(!shortcuts)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [command, shortcuts])

  useEffect(() => () => window.clearTimeout(timer.current), [])
  useEffect(() => { window.scrollTo(0, 0) }, [page])
  useEffect(() => {
    if (!selectedId) return
    setProgress((previous) => previous.lastOpened === selectedId ? previous : { ...previous, lastOpened: selectedId })
  }, [selectedId, setProgress])

  const notify = useCallback((message: string) => {
    setToast(message)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setToast(''), 3400)
  }, [])

  const currentRoute = useRef({ page, params })
  useEffect(() => { currentRoute.current = { page, params } }, [page, params])
  const openDetail = useCallback((id: number) => {
    const current = currentRoute.current
    const next = new URLSearchParams(current.params)
    next.set('problem', String(id))
    go(current.page, next)
  }, [])

  const actions = useMemo<ProblemActions>(() => ({
    open: openDetail,
    status: (id, status) => {
      const now = new Date()
      setProgress((previous) => setStatus(previous, id, status, now))
      notify(status === 'Solved' ? 'Problem marked solved.' : 'Status updated.')
    },
    bookmark: (id) => setProgress((previous) => updateEntry(previous, id, { bookmarked: !lookup(previous, id).bookmarked })),
    review: (id) => {
      const now = new Date()
      setProgress((previous) => toggleReview(previous, id, now))
    },
  }), [openDetail, notify, setProgress])

  const shuffle = () => {
    const exclude = shuffling ? selected?.id : lastShuffle.current
    const matches = shufflePool()
    const alternatives = matches.filter(({ id }) => id !== exclude)
    const pool = alternatives.length > 0 || shuffling ? alternatives : matches
    const problem = pool[Math.floor(Math.random() * pool.length)]
    if (!problem) return

    lastShuffle.current = problem.id
    const next = new URLSearchParams(params)
    next.set('problem', String(problem.id))
    next.set('shuffle', '1')
    const href = routeHref(page, next)
    if (shuffling) window.history.replaceState(window.history.state, '', href)
    else window.history.pushState({ grind400Shuffle: true }, '', href)
    window.dispatchEvent(new Event('hashchange'))
  }

  const closeDetail = () => {
    if (shuffling && window.history.state?.grind400Shuffle) {
      window.history.back()
      return
    }
    const next = new URLSearchParams(params)
    next.delete('problem')
    next.delete('shuffle')
    go(page, next, true)
  }

  const onReviewed = (id: number) => {
    const now = new Date()
    setProgress((previous) => completeReview(previous, id, now))
    notify('Revision completed.')
  }

  return <Shell page={page} theme={progress.settings.theme} onSearch={() => setCommand(true)} onTheme={onTheme} onShortcuts={() => setShortcuts(true)}>
    {demo && <div className="demo-banner"><p><strong>Demo mode</strong> · Changes are temporary.</p><button type="button" className="text-link" onClick={onDemo}>Exit demo</button></div>}
    {storageIssue && <p role="alert" className="storage-error">{storageIssue.message}</p>}
    <Suspense fallback={<p className="route-loading" role="status">Loading {page}…</p>}>
      <div className="route-content" key={page}>
      {page === 'overview' && summary && <Overview progress={progress} summary={summary} today={today} onShuffle={shuffle} />}
      {page === 'sheet' && <ProblemSheet progress={progress} params={params} actions={actions} onShuffle={shuffle} />}
      {page === 'revision' && <Review key="revision" progress={progress} today={today} actions={actions} onReviewed={onReviewed} />}
      {page === 'bookmarks' && <Review key="bookmarks" bookmarksOnly progress={progress} today={today} actions={actions} onReviewed={onReviewed} />}
      {page === 'analytics' && summary && <Analytics progress={progress} summary={summary} today={today} />}
      {page === 'settings' && <Settings progress={progress} setProgress={setProgress} replaceProgress={replaceProgress}
        notify={notify} savedCopy={storageIssue?.savedCopy} demo={demo} onDemo={onDemo} />}
      </div>
    </Suspense>
    {shortcuts && <Shortcuts onClose={() => setShortcuts(false)} />}
    <Suspense fallback={<p className="sr-only" role="status">Loading dialog…</p>}>
      {command && <Command onClose={() => setCommand(false)} onProblem={(id) => {
        setCommand(false)
        go('sheet', new URLSearchParams({ problem: String(id) }))
      }} />}
      {selected && !command && !shortcuts && <ProblemDetail problem={selected} entry={lookup(progress, selected.id)} actions={actions}
        shuffle={shuffling ? { canContinue: canShuffleAgain, run: shuffle } : undefined}
        onNotes={(id, notes) => setProgress((previous) => updateEntry(previous, id, { notes }))}
        onReviewed={onReviewed} onClose={closeDetail} />}
    </Suspense>
    <div className="toast-region" aria-live="polite">{toast && <div className="toast">
      <Check size={17} /><span>{toast}</span><IconButton label="Dismiss notification" onClick={() => setToast('')}><X size={15} /></IconButton>
    </div>}</div>
  </Shell>
}
