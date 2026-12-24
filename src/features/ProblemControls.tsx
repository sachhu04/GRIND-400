import { Code2, ExternalLink, Search } from 'lucide-react'
import type { Problem } from '../data/catalog'
import { statuses, type Status } from '../state/progress'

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
  const ordered = [...problem.links].sort((a, b) => Number(Boolean(a.premium)) - Number(Boolean(b.premium)))
  const links = compact ? ordered.slice(0, 1) : ordered
  return <div className="platform-links">{links.map((link, index) => {
    const symbol = initials[link.platform]
    const access = link.premium ? 'Premium' : 'Free practice'
    const platform = `${link.platform}${link.label ? ' · ' + link.label : ''} (${access})`
    const style = compact ? 'platform-compact' : index === 0 ? 'platform-preferred' : ''
    return <a key={link.url} className={`platform-link ${style}`} href={link.url} target="_blank" rel="noreferrer"
      title={platform}>
      <b className={`platform-symbol platform-${symbol?.toLowerCase() ?? 'other'}`}>{symbol ?? <Code2 size={13} />}</b>
      <span className={compact ? 'sr-only' : ''}>{link.platform}{link.label && ` · ${link.label}`} <small className="practice-access">{access}</small></span>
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

