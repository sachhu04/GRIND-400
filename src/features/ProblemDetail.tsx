import { Bookmark, Check, RotateCcw, Shuffle } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Button, Modal } from '../components/ui'
import { problemNumber, type Problem } from '../data/catalog'
import { isSolved, needsReview, type Entry } from '../state/progress'
import { Difficulty, PracticeLinks, StatusSelect, type ProblemActions } from './ProblemControls'

export function ProblemDetail({ problem, entry, actions, onClose, onNotes, onReviewed, shuffle }: {
  problem: Problem
  entry: Entry
  actions: ProblemActions
  onClose: () => void
  onNotes: (id: number, notes: string) => void
  onReviewed: (id: number) => void
  shuffle?: { canContinue: boolean; run: () => void }
}) {
  const noteField = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    const field = noteField.current
    if (field && document.activeElement !== field) field.value = entry.notes
  }, [entry.notes, problem.id])
  const schedule = entry.review ? `Due ${entry.review.due}` : 'Marked for revision'
  return <Modal open onClose={onClose} title={problem.title} description={`#${problemNumber(problem.id)} · ${problem.topic}`}>
    <div className="detail-content">
      {shuffle && <div className="detail-shuffle">
        <span className="sr-only" aria-live="polite">{problem.title}</span>
        <span className="muted">{shuffle.canContinue ? 'Random practice' : 'No other unsolved problems'}</span>
        <Button onClick={shuffle.run} disabled={!shuffle.canContinue}><Shuffle size={16} /> Shuffle again</Button>
      </div>}
      <div className="detail-state detail-changing" key={problem.id}><Difficulty value={problem.difficulty} />
        <StatusSelect title={problem.title} status={entry.status} onChange={(value) => actions.status(problem.id, value)} />
      </div>
      <section className="detail-section detail-changing" key={`practice-${problem.id}`}><h3>Practice</h3><PracticeLinks problem={problem} /></section>
      <div className="detail-buttons">
        <Button tone={isSolved(entry) ? 'default' : 'primary'} onClick={() => actions.status(problem.id, isSolved(entry) ? 'Not Started' : 'Solved')}>
          <Check size={16} />{isSolved(entry) ? 'Undo solve' : 'Mark solved'}
        </Button>
        <Button aria-pressed={entry.bookmarked} onClick={() => actions.bookmark(problem.id)}><Bookmark size={16} /> {entry.bookmarked ? 'Bookmarked' : 'Bookmark'}</Button>
        <Button aria-pressed={needsReview(entry)} onClick={() => actions.review(problem.id)}><RotateCcw size={16} /> {needsReview(entry) ? 'Remove revision' : 'Mark for revision'}</Button>
      </div>
      {needsReview(entry) && <div className="detail-review"><span>{schedule}</span><Button onClick={() => onReviewed(problem.id)}>Complete revision</Button></div>}
      {entry.solvedAt && <p className="muted detail-date">Last solved {new Date(entry.solvedAt).toLocaleDateString()}</p>}
      <label className="notes-field"><span>Personal notes</span>
        <textarea ref={noteField} key={problem.id} defaultValue={entry.notes} maxLength={10000} aria-describedby="notes-help"
          onChange={(event) => onNotes(problem.id, event.target.value)} placeholder="Approach, edge cases, or what to revisit…" rows={4} />
      </label>
      <p id="notes-help" className="muted detail-note-help">Notes save as you type.</p>
    </div>
  </Modal>
}
