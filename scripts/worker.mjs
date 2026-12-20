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
writeFileSync(
  'dist/sw.js',
  `
const version="gft-${hash.digest('hex').slice(0, 16)}"
const paths=${JSON.stringify(paths)}
self.addEventListener('install',event=>event.waitUntil(caches.open(version).then(cache=>cache.addAll(paths))))
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('gft-')&&k!==version).map(k=>caches.delete(k))))))
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url)
 if(url.origin!==location.origin||event.request.method!=='GET')return
 const path=url.pathname==='/'?'/index.html':url.pathname
 if(paths.includes(path))event.respondWith(caches.open(version).then(cache=>cache.match(path)).then(hit=>hit||fetch(event.request)))
})
`,
)
