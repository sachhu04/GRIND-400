import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname } from 'node:path'
import { after, before, test } from 'node:test'
import { chromium } from 'playwright'

const base = '/GRIND-400/'
const legacyKey = 'grind400.progress.v1'
const currentKey = 'grind400.progress.v2'
const initialProblem = 'Find All Numbers Disappeared in Array'
const dist = new URL('../dist/', import.meta.url)
const mime = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json',
}
const legacyBackup = {
  version: 1,
  entries: { 2: { status: 'Attempted', bookmarked: true, notes: 'Read Pascal’s recurrence.' } },
  activity: [],
  settings: { theme: 'light', goal: 5, spaced: false },
}

let server
let browser
let app
let workerRevision = 0

before(async () => {
  server = createServer(async (request, response) => {
    const { pathname } = new URL(request.url, 'http://localhost')
    if (!pathname.startsWith(base)) {
      response.writeHead(404).end()
      return
    }
    const path = pathname.slice(base.length) || 'index.html'
    try {
      const file = new URL(`./${path}`, dist)
      if (!file.href.startsWith(dist.href)) {
        response.writeHead(404).end()
        return
      }
      let body = await readFile(file)
      if (path === 'sw.js' && workerRevision) {
        body = body.toString().replace(/const cacheName = prefix \+ '([^']+)'/, `const cacheName = prefix + '$1-test-${workerRevision}'`)
      }
      response.writeHead(200, { 'Content-Type': mime[extname(path)] ?? 'application/octet-stream' }).end(body)
    } catch {
      response.writeHead(404).end()
    }
  })
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolve)
  })
  app = `http://127.0.0.1:${server.address().port}${base}`
  browser = await chromium.launch({ channel: process.env.GRIND_BROWSER_CHANNEL || undefined })
})

after(async () => {
  await browser?.close()
  if (server) await new Promise((resolve) => server.close(resolve))
})

async function visit(t, fragment = '', options) {
  const context = await browser.newContext(options)
  t.after(() => context.close())
  const page = await context.newPage()
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()) })
  if (fragment !== null) await page.goto(app + fragment)
  return { page, context, errors }
}

async function readyOffline(page) {
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller))
}

const file = (text) => ({ name: 'progress.json', mimeType: 'application/json', buffer: Buffer.from(text) })

test('solves, annotates, bookmarks, reviews, and resumes through a reload', async (t) => {
  const { page, errors } = await visit(t, '#/settings')
  await page.getByLabel('Daily solving goal').fill('2')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await page.getByRole('checkbox', { name: 'Spaced repetition' }).check()
  await page.getByRole('link', { name: 'Problem Sheet', exact: true }).first().click()
  await page.getByRole('button', { name: initialProblem, exact: true }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('combobox').selectOption('Attempted')
  await dialog.getByRole('button', { name: 'Mark solved' }).click()
  await dialog.getByRole('button', { name: 'Bookmark', exact: true }).click()
  await dialog.getByRole('textbox', { name: 'Personal notes' }).pressSequentially('Check duplicate values.')
  await page.reload()
  assert.equal(await dialog.getByRole('textbox', { name: 'Personal notes' }).inputValue(), 'Check duplicate values.')
  assert.equal(await dialog.getByRole('combobox').inputValue(), 'Solved')
  assert.equal(await dialog.getByRole('button', { name: 'Bookmarked', exact: true }).getAttribute('aria-pressed'), 'true')
  await dialog.getByRole('button', { name: 'Close dialog' }).click()
  await page.getByRole('link', { name: 'Overview', exact: true }).click()
  await page.getByRole('progressbar', { name: 'Daily solving target' }).waitFor()
  assert.equal(await page.getByRole('progressbar', { name: 'Daily solving target' }).getAttribute('aria-valuenow'), '1')
  assert.equal(await page.getByRole('progressbar', { name: 'Daily solving target' }).getAttribute('aria-valuemax'), '2')
  assert.ok(await page.getByText('Estimated finish').isVisible())
  await page.getByRole('button', { name: 'Resume last problem' }).click()
  await page.getByRole('dialog', { name: initialProblem }).waitFor()
  await dialog.getByRole('button', { name: 'Complete revision' }).click()
  await page.waitForFunction((key) => JSON.parse(localStorage.getItem(key)).entries[1].review?.step === 1, currentKey)
  const progress = JSON.parse(await page.evaluate((key) => localStorage.getItem(key), currentKey))
  assert.equal(progress.entries[1].review.step, 1)
  assert.deepEqual(progress.activity.map(({ kind }) => kind), ['attempted', 'solved', 'reviewed'])
  assert.deepEqual(errors, [])
})

test('validates imports before confirmation, exports JSON and Markdown, and confirms reset', async (t) => {
  const { page, errors } = await visit(t, '#/settings')
  const upload = page.locator('input[type=file]')
  await upload.setInputFiles(file('{'))
  await page.getByRole('alert').filter({ hasText: 'not valid JSON' }).waitFor()
  await upload.setInputFiles(file(JSON.stringify({ ...legacyBackup, version: 99 })))
  await page.getByRole('alert').filter({ hasText: 'version 1 or 2' }).waitFor()
  assert.equal(await page.evaluate((key) => localStorage.getItem(key), currentKey), null)
  await upload.setInputFiles(file(JSON.stringify(legacyBackup)))
  const confirm = page.getByRole('dialog', { name: 'Replace your progress?' })
  await confirm.getByRole('button', { name: 'Cancel' }).click()
  assert.equal(await page.evaluate((key) => localStorage.getItem(key), currentKey), null)
  await upload.setInputFiles(file(JSON.stringify(legacyBackup)))
  await confirm.getByRole('button', { name: 'Import progress' }).click()
  await page.getByText('Progress imported.').waitFor()
  const markdownPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export notes' }).click()
  const markdown = await markdownPromise
  assert.equal(markdown.suggestedFilename(), 'grind-400-notes.md')
  assert.match(await readFile(await markdown.path(), 'utf8'), /#002 · Pascal Triangle\n\nRead Pascal’s recurrence/)
  const jsonPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export', exact: true }).click()
  const backup = JSON.parse(await readFile(await (await jsonPromise).path(), 'utf8'))
  assert.deepEqual(backup, { ...legacyBackup, version: 2 })
  await page.getByRole('button', { name: 'Reset progress', exact: true }).click()
  const reset = page.getByRole('dialog', { name: 'Reset progress?' })
  await reset.getByRole('button', { name: 'Cancel' }).click()
  assert.equal(await page.getByRole('button', { name: 'Export notes' }).isEnabled(), true)
  await page.getByRole('button', { name: 'Reset progress', exact: true }).click()
  await reset.getByRole('button', { name: 'Reset progress', exact: true }).click()
  await page.getByText('Progress reset.').waitFor()
  assert.equal(await page.getByRole('button', { name: 'Export notes' }).isEnabled(), false)
  assert.equal(await page.getByLabel('Daily solving goal').inputValue(), '5')
  assert.deepEqual(errors, [])
})

test('migrates existing browser progress and isolates edits made in demo mode', async (t) => {
  const { page, context } = await visit(t, null)
  await context.addInitScript(({ key, value }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value))
  }, { key: legacyKey, value: legacyBackup })
  await page.goto(app + '#/settings')
  assert.equal(await page.getByLabel('Daily solving goal').inputValue(), '5')
  await page.getByRole('button', { name: 'Try demo mode' }).click()
  await page.getByText('Changes are temporary.', { exact: false }).waitFor()
  await page.getByRole('link', { name: 'Overview', exact: true }).click()
  await page.getByRole('button', { name: 'Resume last problem' }).click()
  await page.getByRole('dialog').getByRole('textbox', { name: 'Personal notes' }).fill('Demo-only note.')
  await page.getByRole('dialog').getByRole('button', { name: 'Close dialog' }).click()
  await page.getByRole('button', { name: 'Exit demo', exact: true }).click()
  assert.equal(await page.evaluate((key) => localStorage.getItem(key), currentKey), null)
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Bookmarks' }).click()
  await page.getByRole('heading', { name: 'Bookmarks', exact: true }).waitFor()
  await page.getByRole('button', { name: 'Pascal Triangle', exact: true }).click()
  assert.equal(await page.getByRole('textbox', { name: 'Personal notes' }).inputValue(), 'Read Pascal’s recurrence.')
  assert.equal(JSON.parse(await page.evaluate((key) => localStorage.getItem(key), currentKey)).version, 2)
  assert.deepEqual(JSON.parse(await page.evaluate((key) => localStorage.getItem(key), legacyKey)), legacyBackup)
})

test('opens the overview, sheet, and notes offline after installing from the landing page', async (t) => {
  const { page, context, errors } = await visit(t)
  await readyOffline(page)
  await context.setOffline(true)
  await page.goto(app + '#/sheet?problem=1')
  let dialog = page.getByRole('dialog', { name: initialProblem })
  await dialog.getByRole('textbox', { name: 'Personal notes' }).fill('Saved offline.')
  await dialog.getByRole('button', { name: 'Mark solved' }).click()
  await page.reload()
  dialog = page.getByRole('dialog', { name: initialProblem })
  assert.equal(await dialog.getByRole('textbox', { name: 'Personal notes' }).inputValue(), 'Saved offline.')
  assert.equal(await dialog.getByRole('combobox').inputValue(), 'Solved')
  await dialog.getByRole('button', { name: 'Close dialog' }).click()
  await page.getByRole('link', { name: 'Overview', exact: true }).click()
  await page.getByRole('heading', { name: 'Practice overview' }).waitFor()
  assert.deepEqual(errors, [])
})

test('updates a waiting service worker without changing saved data', async (t) => {
  const { page } = await visit(t, '#/sheet?problem=1')
  await readyOffline(page)
  await page.getByRole('textbox', { name: 'Personal notes' }).fill('Keep through update.')
  await page.getByRole('button', { name: 'Close dialog' }).click()
  workerRevision++
  await page.evaluate(async () => (await navigator.serviceWorker.ready).update())
  const update = page.getByRole('button', { name: 'Reload to update' })
  await update.waitFor()
  await Promise.all([page.waitForEvent('load'), update.click()])
  await page.getByRole('button', { name: initialProblem, exact: true }).click()
  assert.equal(await page.getByRole('textbox', { name: 'Personal notes' }).inputValue(), 'Keep through update.')
})

test('uses the browser’s local day for solves on either side of midnight', async (t) => {
  const { page } = await visit(t, null, { timezoneId: 'America/Los_Angeles' })
  await page.clock.setFixedTime(new Date('2026-03-08T07:59:00Z'))
  await page.goto(app + '#/sheet')
  await page.getByRole('checkbox', { name: `Solved: ${initialProblem}` }).check()
  await page.clock.setFixedTime(new Date('2026-03-08T08:01:00Z'))
  await page.getByRole('checkbox', { name: 'Solved: Pascal Triangle' }).check()
  await page.getByRole('link', { name: 'Overview', exact: true }).click()
  const activity = JSON.parse(await page.evaluate((key) => localStorage.getItem(key), currentKey)).activity
  assert.deepEqual(activity.map(({ day }) => day), ['2026-03-07', '2026-03-08'])
  await page.getByRole('link', { name: 'Current streak 2 days' }).waitFor()
})

test('keeps simultaneous edits from separate tabs', async (t) => {
  const { page, context } = await visit(t, '#/sheet')
  const other = await context.newPage()
  await other.goto(app + '#/sheet')
  const first = page.getByRole('checkbox', { name: `Solved: ${initialProblem}` })
  const second = other.getByRole('checkbox', { name: 'Solved: Pascal Triangle' })
  await Promise.all([first.click(), second.click()])
  for (const tab of [page, other]) {
    await tab.waitForFunction((key) => {
      const saved = JSON.parse(localStorage.getItem(key) ?? '{}')
      return saved.entries?.[1]?.status === 'Solved' && saved.entries?.[2]?.status === 'Solved'
    }, currentKey)
    await tab.locator('.solve-checkbox:checked').and(tab.getByRole('checkbox', { name: `Solved: ${initialProblem}` })).waitFor()
    await tab.locator('.solve-checkbox:checked').and(tab.getByRole('checkbox', { name: 'Solved: Pascal Triangle' })).waitFor()
  }
})

for (const [width, height] of [[320, 568], [390, 844], [768, 1024], [1440, 960]]) {
  test(`fits navigation, revision, filters and dialog at ${width} × ${height}`, async (t) => {
    const { page, errors } = await visit(t, '#/sheet', { viewport: { width, height }, reducedMotion: 'reduce' })
    const filter = page.getByRole('button', { name: 'Filters' })
    await filter.click()
    await page.getByRole('combobox', { name: 'Topic', exact: true }).selectOption('Arrays & Hashing')
    await page.getByRole('combobox', { name: 'Difficulty', exact: true }).selectOption('Easy')
    await page.getByRole('button', { name: 'Random problem' }).click()
    const dialog = page.getByRole('dialog')
    await dialog.waitFor()
    const first = await dialog.getByRole('heading', { level: 2 }).textContent()
    assert.equal(await dialog.getByText('Easy', { exact: true }).isVisible(), true)
    assert.match(await page.url(), /topic=Arrays\+%26\+Hashing/)
    await dialog.getByRole('button', { name: 'Shuffle again' }).click()
    await page.waitForFunction((title) => document.querySelector('[role=dialog] h2')?.textContent !== title, first)
    const rect = await dialog.boundingBox()
    assert.ok(rect.x >= 0 && rect.y >= 0 && rect.x + rect.width <= width && rect.y + rect.height <= height)
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    assert.equal(await page.getByRole('combobox', { name: 'Difficulty', exact: true }).inputValue(), 'Easy')
    await page.getByRole('button', { name: 'Keyboard shortcuts' }).click()
    await page.getByRole('dialog', { name: 'Keyboard shortcuts' }).waitFor()
    await page.keyboard.press('Escape')
    const searchShortcut = process.platform === 'darwin' ? 'Meta+k' : 'Control+k'
    await page.keyboard.press(searchShortcut)
    const search = page.getByRole('searchbox', { name: 'Search all problems' })
    await search.waitFor()
    assert.equal(await search.evaluate((element) => element === document.activeElement), true)
    await search.fill('#400')
    await search.press('Enter')
    await page.getByRole('dialog', { name: 'Count Primes' }).waitFor()
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    await page.getByRole('button', { name: 'Switch to light mode' }).click()
    for (const [route, heading] of [
      ['overview', 'Practice overview'], ['revision', 'Revision'], ['analytics', 'Analytics'], ['settings', 'Settings'], ['sheet', 'Problem sheet'],
    ]) {
      if (width <= 760) await page.getByRole('button', { name: 'Open navigation' }).click()
      const href = page.locator(`nav a[href="#/${route}"]`)
      await href.click()
      await page.getByRole('heading', { name: heading, exact: true }).waitFor()
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, route)
    }
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'light')
    assert.deepEqual(errors, [])
  })
}

test('renders landing metadata and copy without JavaScript', async (t) => {
  const { page } = await visit(t, '', { javaScriptEnabled: false })
  assert.equal(await page.getByRole('heading', { name: '400 problems. One goal.' }).isVisible(), true)
  assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'), 'https://sachhu04.github.io/GRIND-400/')
  const manifest = await page.request.get(app + 'manifest.webmanifest')
  assert.equal(manifest.ok(), true)
  const icons = (await manifest.json()).icons
  for (const { src } of icons) assert.equal((await page.request.get(app + src)).ok(), true)
})
