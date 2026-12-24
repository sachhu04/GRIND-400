import {
  ArrowUpRight, Bookmark, ChartNoAxesCombined, ChevronRight, Github, LayoutDashboard, ListTodo, Menu, Moon,
  PanelLeftClose, PanelLeftOpen, RotateCcw, Search, Settings2, Sun, X,
} from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { routeHref, type WorkspacePage } from '../state/navigation'
import { Brand } from './Brand'
import { IconButton } from './ui'

const routes = [
  { id: 'overview', title: 'Overview', icon: LayoutDashboard },
  { id: 'sheet', title: 'Problem Sheet', icon: ListTodo },
  { id: 'revision', title: 'Revision', icon: RotateCcw },
  { id: 'bookmarks', title: 'Bookmarks', icon: Bookmark },
  { id: 'analytics', title: 'Analytics', icon: ChartNoAxesCombined },
  { id: 'settings', title: 'Settings', icon: Settings2 },
] as const

const shortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'

export function Shell({ page, theme, onTheme, onSearch, children }: {
  page: WorkspacePage
  theme: 'dark' | 'light'
  onTheme: () => void
  onSearch: () => void
  children: ReactNode
}) {
  const [compact, setCompact] = useState(false)
  const [mobile, setMobile] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!mobile) return
    closeButton.current?.focus()
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobile(false)
        menuButton.current?.focus()
      }
    }
    const media = window.matchMedia('(min-width: 761px)')
    const handleResize = (event: MediaQueryListEvent) => { if (event.matches) setMobile(false) }
    media.addEventListener('change', handleResize)
    window.addEventListener('keydown', close)
    return () => {
      media.removeEventListener('change', handleResize)
      window.removeEventListener('keydown', close)
    }
  }, [mobile])

  const closeMenu = () => {
    setMobile(false)
    menuButton.current?.focus()
  }

  return <div className={`shell ${compact ? 'shell-compact' : ''}`}>
    <a className="skip" href="#main" onClick={(event) => {
      event.preventDefault()
      document.getElementById('main')?.focus()
    }}>Skip to content</a>
    {mobile && <button className="nav-scrim" aria-label="Close navigation" tabIndex={-1} onClick={closeMenu} />}
    <aside id="sidebar" className={`sidebar ${mobile ? 'sidebar-mobile-open' : ''}`}>
      <div className="sidebar-top">
        <Brand onClick={() => setMobile(false)} />
        <button ref={closeButton} className="button button-quiet icon-button mobile-close" type="button" aria-label="Close navigation" onClick={closeMenu}><X size={19} /></button>
      </div>
      <nav className="navigation" aria-label="Main navigation">
        <div className="nav-label">Workspace</div>
        {routes.map(({ id, title, icon: Icon }, index) => <div key={id}>
          {index === 5 && <div className="nav-label nav-label-secondary">Preferences</div>}
          <a className="nav-link" aria-current={page === id ? 'page' : undefined} href={routeHref(id)}
            title={compact ? title : undefined} onClick={() => setMobile(false)}>
            <Icon size={18} strokeWidth={1.8} /><span>{title}</span>{page === id && <i />}
          </a>
        </div>)}
      </nav>
      <div className="sidebar-footer">
        <a className="nav-link repo" href="https://github.com/sachhu04/GRIND-400" target="_blank" rel="noreferrer" title="GitHub repository">
          <Github size={18} strokeWidth={1.8} /><span>GitHub Repository</span><ArrowUpRight size={14} className="repo-arrow" />
        </a>
        <div className="sidebar-footnote"><span className="local-dot" /> Progress saved locally</div>
      </div>
    </aside>
    <div className="workspace" inert={mobile}>
      <div className="topbar">
        <div className="breadcrumbs">
          <button ref={menuButton} className="button button-quiet icon-button mobile-menu" type="button" aria-label="Open navigation" aria-expanded={mobile} aria-controls="sidebar" onClick={() => setMobile(true)}><Menu size={20} /></button>
          <IconButton label={compact ? 'Expand sidebar' : 'Collapse sidebar'} className="sidebar-toggle" onClick={() => setCompact(!compact)}>
            {compact ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </IconButton>
          <span className="top-divider" /><a href={routeHref('overview')}>Workspace</a><ChevronRight size={13} /><span>{routes.find(({ id }) => id === page)?.title}</span>
        </div>
        <div className="top-actions">
          <button className="search-trigger" type="button" onClick={onSearch} aria-label={`Search problems ${shortcut}`} aria-keyshortcuts="Control+K Meta+K">
            <Search size={16} /><span>Search problems</span><kbd>{shortcut}</kbd>
          </button>
          <IconButton label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} onClick={onTheme}>
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </IconButton>
        </div>
      </div>
      <main id="main" tabIndex={-1}>{children}</main>
    </div>
  </div>
}
