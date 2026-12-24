import { ArrowRight, ArrowUpRight, FolderSync, Github, Monitor, Moon, Sun, UsersRound } from 'lucide-react'
import { Brand } from '../components/Brand'
import { IconButton } from '../components/ui'
import { problemCount, topicCount } from '../data/sheet'
import { useEffect } from 'react'
import { routeHref } from '../state/navigation'
import './landing.css'

export function Landing({ theme, onTheme }: { theme: 'dark' | 'light'; onTheme: () => void }) {
  useEffect(() => {
    if (window.location.hash === '#progress') document.getElementById('progress')?.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [])
  return <div className="landing">
    <a className="skip" href="#main" onClick={(event) => {
      event.preventDefault()
      document.getElementById('main')?.focus()
    }}>Skip to content</a>

    <header className="landing-header">
      <div className="landing-wrap landing-nav">
        <Brand />
        <nav aria-label="Site navigation">
          <a className="landing-nav-link" href={routeHref('sheet')}>Problem sheet</a>
          <a className="landing-nav-link" href="#progress">How progress works</a>
          <IconButton label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} onClick={onTheme}>
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </IconButton>
          <a className="button button-default" href={routeHref('overview')}>Open workspace <ArrowUpRight size={15} /></a>
        </nav>
      </div>
    </header>

    <main id="main" className="landing-main" tabIndex={-1}>
      <section className="landing-wrap landing-hero" aria-labelledby="landing-title">
        <div className="landing-intro">
          <h1 id="landing-title">{problemCount} problems.{' '}<br /><em>One goal.</em></h1>
          <p>Prepare for software engineering interviews with {topicCount} data structures and algorithms topics. Follow the sheet in order and revisit the problems you want to practice again.</p>
          <div className="landing-actions">
            <a className="button button-primary" href={routeHref('overview')}>Start practicing <ArrowRight size={18} /></a>
            <a className="button button-default" href={routeHref('sheet')}>Browse problems</a>
          </div>
        </div>
        <figure className="landing-preview">
          <img src={`${import.meta.env.BASE_URL}overview.webp`} fetchPriority="high" width="1440" height="1000"
            alt="GRIND 400 dashboard showing topic progress, a daily target, streaks, and the practice activity calendar" />
        </figure>
      </section>

      <section id="progress" className="landing-progress" aria-labelledby="landing-progress-title">
        <div className="landing-wrap">
          <h2 id="landing-progress-title">How progress works</h2>
          <div className="landing-progress-grid">
            <article>
              <Monitor size={21} aria-hidden="true" />
              <h3>On this browser</h3>
              <p>Progress saves automatically for this site in your browser profile. It survives reloads and restarts. Clearing site data or closing a private session can erase it.</p>
            </article>
            <article>
              <FolderSync size={21} aria-hidden="true" />
              <h3>Across devices</h3>
              <p>Transfer is manual. Export a JSON backup from Settings and import it on the other device. An import replaces that browser’s saved progress.</p>
              <a className="text-link" href={routeHref('settings')}>Manage progress <ArrowUpRight size={15} /></a>
            </article>
            <article>
              <UsersRound size={21} aria-hidden="true" />
              <h3>Different people</h3>
              <p>Each person gets their own progress on their device. On a shared computer, use a separate browser profile for each person.</p>
            </article>
          </div>
        </div>
      </section>
    </main>

    <footer className="landing-wrap landing-footer">
      <span>GRIND 400</span>
      <a href="https://github.com/sachhu04/GRIND-400" target="_blank" rel="noreferrer"><Github size={17} /> GitHub <ArrowUpRight size={14} /></a>
    </footer>
  </div>
}
