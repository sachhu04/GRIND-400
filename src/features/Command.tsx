import { ArrowDown, ArrowUp, CornerDownLeft, Search } from 'lucide-react'
import { useRef, useState } from 'react'
import { Modal } from '../components/ui'
import { problemNumber, problems } from '../data/catalog'
import { searchMatches } from '../state/filters'

export function Command({ onClose, onProblem }: { onClose: () => void; onProblem: (id: number) => void }) {
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const matches = problems.filter((problem) => searchMatches(problem, query)).slice(0, 8)
  return <Modal open onClose={onClose} title="Find a problem" description="Search all 400 problems by title, topic, or number." className="command" initialFocus={input}>
    <label className="search-field command-search"><Search size={18} /><input ref={input} type="search" aria-label="Search all problems"
      aria-controls="command-results" placeholder="Type to search…" value={query} onChange={(event) => { setQuery(event.target.value); setSelected(0) }}
      onKeyDown={(event) => {
        if (!matches.length) return
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault()
          setSelected((selected + (event.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length)
        }
        if (event.key === 'Enter') { event.preventDefault(); onProblem(matches[selected].id) }
      }} /></label>
    <span className="sr-only" role="status">{matches[selected]?.title}</span>
    <div id="command-results" className="command-results">{matches.map((problem, index) =>
      <button type="button" key={problem.id} className={index === selected ? 'selected' : ''} onMouseEnter={() => setSelected(index)} onClick={() => onProblem(problem.id)}>
        <span className="problem-id">{problemNumber(problem.id)}</span><span>{problem.title}<small>{problem.topic}</small></span><CornerDownLeft size={15} />
      </button>
    )}{!matches.length && <p role="status">No problems match your search.</p>}</div>
    <div className="command-hints"><span><kbd><ArrowUp size={12} /></kbd> <kbd><ArrowDown size={12} /></kbd> Navigate</span><span><kbd>Enter</kbd> Open</span><span><kbd>Esc</kbd> Close</span></div>
  </Modal>
}
