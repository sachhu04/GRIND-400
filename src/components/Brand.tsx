import { Terminal } from 'lucide-react'
import { routeHref } from '../state/navigation'

export function Brand({ onClick }: { onClick?: () => void }) {
  return <a className="brand" href={routeHref('home')} onClick={onClick}>
    <span className="brand-mark"><Terminal size={20} strokeWidth={2.7} /></span>
    <span className="brand-title">GRIND <span>400</span><small>DSA PRACTICE</small></span>
    <span className="sr-only"> home</span>
  </a>
}
