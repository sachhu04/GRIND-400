import { useEffect, useState } from 'react'

export const pages = ['overview', 'sheet', 'revision', 'bookmarks', 'analytics', 'settings'] as const
export type WorkspacePage = typeof pages[number]
export type Page = WorkspacePage | 'home'

export const modifierKey = /Mac|iPhone|iPad/.test(globalThis.navigator?.platform ?? '') ? '⌘' : 'Ctrl'

export function routeHref(page: Page, params = new URLSearchParams()) {
  const query = params.toString()
  return `#/${page === 'home' ? '' : page}${query ? '?' + query : ''}`
}

function readRoute() {
  const [name, query] = location.hash.slice(2).split('?')
  const page: Page = pages.find((value) => value === name) ?? 'home'
  return { page, params: new URLSearchParams(query) }
}

export function go(page: Page, params?: URLSearchParams, replace = false) {
  const href = routeHref(page, params)
  if (location.hash === href) return
  if (replace) {
    history.replaceState(null, '', href)
    window.dispatchEvent(new Event('hashchange'))
  } else {
    location.hash = href
  }
}

export const openProblem = (id: number) => go('sheet', new URLSearchParams({ problem: String(id) }))

export function useRoute() {
  const [route, setRoute] = useState(readRoute)
  useEffect(() => {
    const update = () => setRoute(readRoute())
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])
  return route
}
