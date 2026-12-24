import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { exportProgress, newProgress, setStatus, storageKey } from './state/progress'

describe('workspace interactions', () => {
  beforeEach(() => {
    window.localStorage.clear()
    window.history.replaceState(null, '', '#/sheet')
    window.scrollTo = vi.fn()
  })

  it('opens the landing at the root and preserves progress across workspace navigation', async () => {
    window.history.replaceState(null, '', window.location.pathname)
    render(<App />)
    expect(screen.getByRole('heading', { name: '400 problems. One goal.' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'How progress works' })).toBeTruthy()

    await act(async () => { window.location.hash = screen.getByRole('link', { name: 'Browse problems' }).getAttribute('href') ?? '' })
    const name = 'Find All Numbers Disappeared in Array'
    fireEvent.click(await screen.findByRole('checkbox', { name: `Solved: ${name}` }))

    await act(async () => { window.location.hash = screen.getByRole('link', { name: /grind 400.*home/i }).getAttribute('href') ?? '' })
    const start = await screen.findByRole('link', { name: 'Start practicing' })
    await act(async () => { window.location.hash = start.getAttribute('href') ?? '' })
    expect(await screen.findByRole('heading', { name: 'Practice overview' })).toBeTruthy()
    expect(JSON.parse(window.localStorage.getItem(storageKey) ?? '{}').entries[1].status).toBe('Solved')
  })

  it('retains solved status and a bookmark after remounting', async () => {
    const { unmount } = render(<App />)
    const name = 'Find All Numbers Disappeared in Array'
    fireEvent.click(await screen.findByRole('checkbox', { name: `Solved: ${name}` }))
    fireEvent.click(screen.getByRole('button', { name: `Bookmark ${name}` }))
    expect(JSON.parse(window.localStorage.getItem(storageKey) ?? '{}').entries[1].status).toBe('Solved')
    unmount()
    render(<App />)
    expect((await screen.findByRole('checkbox', { name: `Solved: ${name}` }) as HTMLInputElement).checked).toBe(true)
    expect(screen.getByRole('button', { name: `Bookmark ${name}` }).getAttribute('aria-pressed')).toBe('true')
  })

  it('opens a numeric search result with Ctrl+K and Enter', async () => {
    render(<App />)
    await screen.findByRole('heading', { name: 'Problem sheet' })
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
    const search = await screen.findByRole('searchbox', { name: 'Search all problems' })
    fireEvent.change(search, { target: { value: '#400' } })
    fireEvent.keyDown(search, { key: 'Enter' })
    await waitFor(() => expect(screen.getByRole('dialog', { name: 'Count Primes' })).toBeTruthy())
    expect(window.location.hash).toBe('#/sheet?problem=400')
  })

  it('shuffles on the overview and excludes the previously shown problem', async () => {
    window.history.replaceState(null, '', '#/overview')
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Random problem' }))
    const first = await screen.findByRole('dialog')
    await waitFor(() => expect(window.location.hash).toMatch(/^#\/overview\?problem=\d+&shuffle=1$/))
    const firstTitle = first.querySelector('h2')?.textContent
    fireEvent.click(screen.getByRole('button', { name: 'Shuffle again' }))
    await waitFor(() => expect(screen.getByRole('dialog').querySelector('h2')?.textContent).not.toBe(firstTitle))

    const secondTitle = screen.getByRole('dialog').querySelector('h2')?.textContent
    fireEvent.click(screen.getByRole('button', { name: 'Close dialog' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(window.location.hash).toBe('#/overview')
    fireEvent.click(await screen.findByRole('button', { name: 'Random problem' }))
    await screen.findByRole('dialog')
    expect(screen.getByRole('dialog').querySelector('h2')?.textContent).not.toBe(secondTitle)
  })

  it('saves notes before the problem dialog is closed', async () => {
    window.history.replaceState(null, '', '#/sheet?problem=1')
    const { unmount } = render(<App />)
    fireEvent.change(await screen.findByRole('textbox', { name: 'Personal notes' }), { target: { value: 'Try the in-place approach.' } })
    fireEvent.click(screen.getByRole('button', { name: 'Close dialog' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    unmount()
    window.history.replaceState(null, '', '#/sheet?problem=1')
    render(<App />)
    expect((await screen.findByRole('textbox', { name: 'Personal notes' }) as HTMLTextAreaElement).value).toBe('Try the in-place approach.')
  })

  it('merges a new edit with a newer snapshot from another tab', async () => {
    render(<App />)
    await screen.findByRole('heading', { name: 'Problem sheet' })
    const latest = setStatus(newProgress(), 1, 'Solved')
    window.localStorage.setItem(storageKey, exportProgress(latest))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Solved: Pascal Triangle' }))
    const saved = JSON.parse(window.localStorage.getItem(storageKey) ?? '{}')
    expect(saved.entries[1].status).toBe('Solved')
    expect(saved.entries[2].status).toBe('Solved')
  })

  it('keeps an unreadable progress copy in storage when the user edits their progress', async () => {
    window.localStorage.setItem(storageKey, 'unreadable data')
    render(<App />)
    const checkbox = await screen.findByRole('checkbox', { name: 'Solved: Pascal Triangle' }) as HTMLInputElement
    fireEvent.click(checkbox)
    expect(checkbox.checked).toBe(true)
    expect((await screen.findByRole('alert')).textContent).toContain('Export a backup')
    expect(window.localStorage.getItem(storageKey)).toBe('unreadable data')
  })

  it('shows a friendly error for an invalid import and leaves progress intact', async () => {
    window.history.replaceState(null, '', '#/settings')
    const saved = exportProgress(setStatus(newProgress(), 1, 'Solved'))
    window.localStorage.setItem(storageKey, saved)
    render(<App />)
    await screen.findByRole('heading', { name: 'Settings' })
    const invalid = new File(['{"version":2}'], 'invalid.json', { type: 'application/json' })
    await act(async () => fireEvent.change(screen.getByLabelText('Import progress file'), { target: { files: [invalid] } }))
    expect(screen.getByRole('alert').textContent).toContain('version 1')
    expect(window.localStorage.getItem(storageKey)).toBe(saved)
  })
})
