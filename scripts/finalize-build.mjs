import { createHash } from 'node:crypto'
import { copyFile, readFile, readdir, writeFile } from 'node:fs/promises'

const dist = new URL('../dist/', import.meta.url)
const worker = await readFile(new URL('offline-worker.js', import.meta.url), 'utf8')
const files = [
  'index.html', 'favicon.svg', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'overview.webp',
  'fonts/space-grotesk.woff2', 'fonts/jetbrains-mono.woff2',
  ...(await readdir(new URL('assets/', dist))).sort().map((file) => `assets/${file}`),
]
const hash = createHash('sha256').update(worker)
for (const file of files) hash.update(file).update(await readFile(new URL(file, dist)))
const revision = hash.digest('hex').slice(0, 16)

await writeFile(new URL('sw.js', dist), worker
  .replace('__BUILD_REVISION__', revision)
  .replace("['__BUILD_FILES__']", JSON.stringify(files)))
await copyFile(new URL('../docs/overview.png', import.meta.url), new URL('social-preview.png', dist))
