import { Bookmark, ChevronDown, ChevronRight, Code2, ExternalLink, FileText, Filter, Layers3, RotateCcw, Search, SearchX } from 'lucide-react'
import { memo, useState } from 'react'
import { difficulties, platforms, problemNumber, topics, type Problem } from '../data/catalog'
import { filterProblems, readFilters, sorts, type Filters } from '../state/filters'
import { go, routeHref } from '../state/navigation'
import { blankEntry, isSolved, lookup, needsReview, statuses, type Entry, type Progress, type Status } from '../state/progress'
import { Button, Empty, IconButton, PageHeading, ProgressBar } from '../components/ui'

export interface ProblemActions {
  open: (id: number) => void
  status: (id: number, status: Status) => void
  bookmark: (id: number) => void
  review: (id: number) => void
}

const initials: Record<string, string> = { LeetCode: 'LC', GeeksforGeeks: 'GfG', Code360: '360', takeUforward: 'TUF', InterviewBit: 'IB', NeetCode: 'NC', SPOJ: 'SJ', CSES: 'CS', LintCode: 'Lint', CodeBaobab: 'CB', 'Library Checker': 'YC' }

export function PracticeLinks({ problem, compact = false }: { problem: Problem; compact?: boolean }) {
  if (!problem.links.length) {
    const query = encodeURIComponent(`${problem.title} coding practice problem`)
    return <a className={`platform-link ${compact ? 'platform-compact' : ''}`} href={`https://www.google.com/search?q=${query}`}
      target="_blank" rel="noreferrer" title="Search fallback">
      <Search size={14} /><span className={compact ? 'sr-only' : ''}>Search fallback</span>
      <span className="sr-only"> for {problem.title}, opens in a new tab</span>
    </a>
  }
  const links = compact ? problem.links.slice(0, 1) : problem.links
  return <div className="platform-links">{links.map((link, index) => {
    const symbol = initials[link.platform]
    const platform = `${link.platform}${link.label ? ' · ' + link.label : ''}${link.premium ? ' (Premium)' : ''}`
    const style = compact ? 'platform-compact' : index === 0 ? 'platform-preferred' : ''
    return <a key={link.url} className={`platform-link ${style}`} href={link.url} target="_blank" rel="noreferrer"
      title={platform}>
      <b className={`platform-symbol platform-${symbol?.toLowerCase() ?? 'other'}`}>{symbol ?? <Code2 size={13} />}</b>
      <span className={compact ? 'sr-only' : ''}>{platform}</span>
      <span className="sr-only"> for {problem.title}, opens in a new tab</span><ExternalLink size={13} />
    </a>
  })}
    {compact && problem.links.length > 1 && <small className="more-platforms" title="More platforms in problem details">+{problem.links.length - 1}</small>}
  </div>
}

export function Difficulty({ value }: { value: Problem['difficulty'] }) {
  return <span className={`difficulty difficulty-${value.toLowerCase()}`}><i />{value}</span>
}

export function StatusSelect({ title, status, onChange }: { title: string; status: Status; onChange: (status: Status) => void }) {
  return <select aria-label={`Status for ${title}`} className={`status-select status-${status.toLowerCase().replace(' ', '-')}`}
    value={status} onChange={(event) => onChange(event.target.value as Status)}>
    {statuses.map((value) => <option key={value}>{value}</option>)}
  </select>
}

const ProblemRow = memo(function ProblemRow({ problem, entry, actions }: {
  problem: Problem
  entry: Entry
  actions: ProblemActions
}) {
  const { id, title, difficulty } = problem
  return <tr className="problem-row">
    <td><input className="solve-checkbox" type="checkbox" checked={isSolved(entry)} aria-label={`Solved: ${title}`}
      onChange={(event) => actions.status(id, event.target.checked ? 'Solved' : 'Not Started')} /></td>
    <td className="problem-id">{problemNumber(id)}</td>
    <th scope="row"><button className="problem-title" type="button" onClick={() => actions.open(id)}>{title}</button></th>
    <td><Difficulty value={difficulty} /></td>
    <td className="platform-col"><PracticeLinks problem={problem} compact /></td>
    <td className="status-col"><StatusSelect title={title} status={entry.status} onChange={(status) => actions.status(id, status)} /></td>
    <td><div className="row-actions">
      <IconButton label={`Notes for ${title}`} className={entry.notes ? 'is-active' : ''} onClick={() => actions.open(id)}><FileText size={16} /></IconButton>
      <IconButton label={`Revision for ${title}`} aria-pressed={needsReview(entry)} className={needsReview(entry) ? 'is-active' : ''} onClick={() => actions.review(id)}><RotateCcw size={16} /></IconButton>
      <IconButton label={`Bookmark ${title}`} aria-pressed={entry.bookmarked} className={entry.bookmarked ? 'is-active' : ''} onClick={() => actions.bookmark(id)}>
        <Bookmark size={16} fill={entry.bookmarked ? 'currentColor' : 'none'} />
      </IconButton>
    </div></td>
  </tr>
})

const options = [
  { key: 'topic', label: 'All topics', values: topics.map(({ name }) => name) },
  { key: 'difficulty', label: 'All difficulties', values: [...difficulties] },
  { key: 'platform', label: 'All platforms', values: [...platforms, 'Search fallback'] },
  { key: 'status', label: 'All statuses', values: [...statuses, 'Unsolved'] },
  { key: 'sort', label: 'Sheet order', values: sorts.slice(1) },
] as const

export function ProblemSheet({ progress, params, actions }: { progress: Progress; params: URLSearchParams; actions: ProblemActions }) {
  const filters = readFilters(params)
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const [showFilters, setShowFilters] = useState(false)
  const active = Boolean(filters.q || filters.topic || filters.difficulty || filters.platform || filters.status || filters.bookmarked || filters.review)
  const result = filterProblems(filters, progress)
  const groups = topics.flatMap(({ name, items }, index) => {
    const matching = result.filter((problem) => problem.topic === name)
    if (!matching.length) return []
    return [{ name, items, matching, open: expanded[name] ?? (active || index === 0) }]
  })

  function change(key: keyof Filters, value: string | boolean) {
    const next = new URLSearchParams(params)
    next.delete('problem')
    if (value) next.set(key, typeof value === 'boolean' ? '1' : value)
    else next.delete(key)
    setExpanded({})
    go('sheet', next, key === 'q')
  }

  return <>
    <PageHeading title="Problem sheet" subtitle="400 problems in the original GRIND 400 sequence." actions={
      <a className="button button-default" href={routeHref('bookmarks')}><Bookmark size={16} /> Bookmarks</a>
    } />
    <section className="panel sheet-controls" aria-label="Problem filters">
      <div className="sheet-search-row">
        <label className="search-field"><Search size={17} />
          <input type="search" aria-label="Filter problems by title or number" placeholder="Search by title, topic, or number…" maxLength={150}
            value={filters.q} onChange={(event) => change('q', event.target.value)} />
        </label>
        <Button aria-expanded={showFilters} aria-controls="sheet-filters" onClick={() => setShowFilters(!showFilters)}><Filter size={15} /> Filters <ChevronDown size={14} /></Button>
      </div>
      <div id="sheet-filters" className="sheet-filter-grid" hidden={!showFilters}>
        {options.map(({ key, label, values }) => <label key={key}>
          <span>{key === 'sort' ? 'Sort within topics' : key.charAt(0).toUpperCase() + key.slice(1)}</span>
          <select aria-label={key === 'sort' ? 'Sort within topics' : key.charAt(0).toUpperCase() + key.slice(1)} value={filters[key]} onChange={(event) => change(key, event.target.value)}>
            <option value="">{label}</option>{values.map((value) => <option key={value}>{value}</option>)}
          </select>
        </label>)}
        <label className="sheet-check"><input type="checkbox" checked={filters.bookmarked} onChange={(event) => change('bookmarked', event.target.checked)} /> Bookmarked</label>
        <label className="sheet-check"><input type="checkbox" checked={filters.review} onChange={(event) => change('review', event.target.checked)} /> Marked for revision</label>
      </div>
    </section>
    <div className="sheet-toolbar"><span aria-live="polite"><Layers3 size={15} /> {result.length} {result.length === 1 ? 'problem' : 'problems'} · {groups.length} {groups.length === 1 ? 'topic' : 'topics'}</span>
      <div>{active && <Button tone="quiet" onClick={() => { setExpanded({}); go('sheet') }}>Clear filters</Button>}
        {!!groups.length && <Button tone="quiet" onClick={() => {
          const next = groups.some((group) => !group.open)
          setExpanded(Object.fromEntries(groups.map(({ name }) => [name, next])))
        }}>{groups.some((group) => !group.open) ? 'Expand all' : 'Collapse all'}</Button>}</div>
    </div>
    <section className="panel sheet-table" aria-label="Problems">
      {groups.length ? <table>
        <thead><tr><th scope="col"><span className="sr-only">Solved</span><span aria-hidden="true">✓</span></th><th scope="col">#</th>
          <th scope="col">Problem</th><th scope="col">Difficulty</th><th scope="col" className="platform-col">Practice</th>
          <th scope="col" className="status-col">Status</th><th scope="col" className="action-col"><span className="sr-only">Actions</span></th></tr></thead>
        {groups.map(({ name, items, matching, open }) => {
          const done = items.filter(({ id }) => isSolved(lookup(progress, id))).length
          const percent = done / items.length * 100
          return <tbody key={name}>
            <tr className="topic-row"><th colSpan={7} scope="rowgroup">
              <button type="button" className="topic-toggle" aria-expanded={open} onClick={() => setExpanded({ ...expanded, [name]: !open })}>
                {open ? <ChevronDown size={17} /> : <ChevronRight size={17} />}
                <span>{name}</span><span className="topic-count">{done}/{items.length}</span>
                <span className="topic-meter"><ProgressBar value={percent} label={`${name} completion`} /></span>
                <span className="topic-percent">{Math.round(percent)}%</span>
              </button>
            </th></tr>
            {open && matching.map((problem) => <ProblemRow key={problem.id} problem={problem} entry={progress.entries[problem.id] ?? blankEntry} actions={actions} />)}
          </tbody>
        })}
      </table> : <Empty icon={<SearchX size={21} />} title="No matching problems">Try another search or clear the filters.</Empty>}
    </section>
  </>
}
