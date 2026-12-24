import { Check, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Shell } from './components/Shell'
import { IconButton } from './components/ui'
import { problemById, problems } from './data/catalog'
import { Analytics } from './features/Analytics'
import { Command } from './features/Command'
import { Landing } from './features/Landing'
import { Overview } from './features/Overview'
import { ProblemDetail } from './features/ProblemDetail'
import { ProblemSheet, type ProblemActions } from './features/Problems'
import { Review } from './features/Review'
import { Settings } from './features/Settings'
import { go, routeHref, useRoute } from './state/navigation'
import { completeReview, isSolved, lookup, needsReview, setStatus, summarize, updateEntry } from './state/progress'
import { useProgress } from './state/useProgress'

export default function App() {
  const { page, params } = useRoute()
  const { progress, setProgress, today, storageFailed } = useProgress()
  const [command, setCommand] = useState(false)
  const [toast, setToast] = useState('')
  const timer = useRef<number | undefined>(undefined)
  const selected = problemById.get(Number(params.get('problem')))
  const shuffling = page === 'overview' && params.get('shuffle') === '1'
  const lastShuffle = useRef<number | undefined>(undefined)
  const canShuffleAgain = shuffling && problems.some(({ id }) => id !== selected?.id && !isSolved(lookup(progress, id)))
  const summary = useMemo(() => summarize(progress, today), [progress, today])

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (page !== 'home' && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        if (!document.querySelector('[role="dialog"]') || command) setCommand(!command)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [command, page])

  useEffect(() => () => window.clearTimeout(timer.current), [])
  useEffect(() => {
    if (page === 'home' && window.location.hash === '#progress') {
      document.getElementById('progress')?.scrollIntoView()
    } else {
      window.scrollTo(0, 0)
    }
  }, [page])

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
      setProgress((previous) => setStatus(previous, id, status))
      notify(status === 'Solved' ? 'Problem marked solved.' : 'Status updated.')
    },
    bookmark: (id) => setProgress((previous) => updateEntry(previous, id, { bookmarked: !lookup(previous, id).bookmarked })),
    review: (id) => setProgress((previous) => {
      const entry = lookup(previous, id)
      return needsReview(entry)
        ? updateEntry(previous, id, {
          status: entry.status === 'Needs Revision' ? entry.reviewFrom ?? (isSolved(entry) ? 'Solved' : 'Attempted') : entry.status,
          review: undefined, reviewFrom: undefined,
        })
        : setStatus(previous, id, 'Needs Revision')
    }),
  }), [openDetail, notify, setProgress])

  const shuffle = () => {
    const unsolved = problems.filter(({ id }) => !isSolved(lookup(progress, id)))
    const exclude = shuffling ? selected?.id : lastShuffle.current
    const alternatives = unsolved.filter(({ id }) => id !== exclude)
    const pool = alternatives.length > 0 || shuffling ? alternatives : unsolved
    const problem = pool[Math.floor(Math.random() * pool.length)]
    if (!problem) return

    lastShuffle.current = problem.id
    const next = new URLSearchParams({ problem: String(problem.id), shuffle: '1' })
    const href = routeHref('overview', next)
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
    setProgress((previous) => completeReview(previous, id))
    notify('Revision completed.')
  }

  const toggleTheme = () => setProgress((previous) => ({
    ...previous, settings: { ...previous.settings, theme: previous.settings.theme === 'dark' ? 'light' : 'dark' },
  }))

  if (page === 'home') return <Landing theme={progress.settings.theme} onTheme={toggleTheme} />

  return <Shell page={page} theme={progress.settings.theme} onSearch={() => setCommand(true)} onTheme={toggleTheme}>
    {storageFailed && <p role="alert" className="storage-error">Local storage couldn’t save or load your progress. Export a backup from Settings before leaving.</p>}
    {page === 'overview' && <Overview progress={progress} summary={summary} today={today} onShuffle={shuffle} />}
    {page === 'sheet' && <ProblemSheet progress={progress} params={params} actions={actions} />}
    {page === 'revision' && <Review key="revision" progress={progress} today={today} actions={actions} onReviewed={onReviewed} />}
    {page === 'bookmarks' && <Review key="bookmarks" bookmarksOnly progress={progress} today={today} actions={actions} onReviewed={onReviewed} />}
    {page === 'analytics' && <Analytics progress={progress} summary={summary} today={today} />}
    {page === 'settings' && <Settings progress={progress} setProgress={setProgress} notify={notify} />}
    {command && <Command onClose={() => setCommand(false)} onProblem={(id) => {
      setCommand(false)
      go('sheet', new URLSearchParams({ problem: String(id) }))
    }} />}
    {selected && !command && <ProblemDetail problem={selected} entry={lookup(progress, selected.id)} actions={actions}
      shuffle={shuffling ? { canContinue: canShuffleAgain, run: shuffle } : undefined}
      onNotes={(id, notes) => setProgress((previous) => updateEntry(previous, id, { notes }))}
      onReviewed={onReviewed} onClose={closeDetail} />}
    <div className="toast-region" aria-live="polite">{toast && <div className="toast">
      <Check size={17} /><span>{toast}</span><IconButton label="Dismiss notification" onClick={() => setToast('')}><X size={15} /></IconButton>
    </div>}</div>
  </Shell>
}
