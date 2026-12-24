const scope = globalThis.registration.scope
const prefix = `grind400:${scope}:`
const cacheName = prefix + '__BUILD_REVISION__'
const files = ['__BUILD_FILES__']
const shell = new URL('index.html', scope).href
const assets = new Set(files.map((file) => new URL(file, scope).href))

globalThis.addEventListener('install', (event) => {
  event.waitUntil(globalThis.caches.open(cacheName).then((cache) =>
    cache.addAll(files.map((path) => new Request(new URL(path, scope), { cache: 'reload' })))))
})

globalThis.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const previous = (await globalThis.caches.keys()).filter((key) => key.startsWith(prefix) && key !== cacheName)
    // An open tab may still request a lazy-loaded chunk from the previous release.
    await Promise.all(previous.slice(0, -1).map((key) => globalThis.caches.delete(key)))
    await globalThis.clients.claim()
  })())
})

globalThis.addEventListener('message', (event) => {
  if (event.data === 'activate-update') event.waitUntil(globalThis.skipWaiting())
})

globalThis.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return
  const url = new URL(request.url)
  if (request.mode === 'navigate' && (url.href === scope || url.href === shell || url.pathname === new URL(scope).pathname)) {
    event.respondWith(fetch(request).catch(async () => {
      const cache = await globalThis.caches.open(cacheName)
      return await cache.match(shell) ?? Response.error()
    }))
  } else if (assets.has(request.url)) {
    event.respondWith((async () => {
      const cache = await globalThis.caches.open(cacheName)
      return await cache.match(request) ?? fetch(request)
    })())
  } else if (request.url.startsWith(new URL('assets/', scope).href)) {
    event.respondWith((async () => {
      const previous = (await globalThis.caches.keys()).filter((key) => key.startsWith(prefix) && key !== cacheName).at(-1)
      const cache = previous && await globalThis.caches.open(previous)
      return (cache && await cache.match(request)) || fetch(request)
    })())
  }
})
