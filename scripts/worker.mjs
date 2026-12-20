import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const paths = [
  '/index.html',
  '/favicon.svg',
  '/icon-192.png',
  '/icon-512.png',
  '/manifest.webmanifest',
  ...readdirSync('dist/assets').map((name) => '/assets/' + name),
]
const hash = createHash('sha256')
for (const path of paths) hash.update(readFileSync('dist' + path))
const worker = readFileSync(new URL('./sw-template.js', import.meta.url), 'utf8')
hash.update(worker)
writeFileSync(
  'dist/sw.js',
  worker
    .replace('__VERSION__', hash.digest('hex').slice(0, 16))
    .replace("'__FILES__'", JSON.stringify(paths).slice(1, -1)),
)
