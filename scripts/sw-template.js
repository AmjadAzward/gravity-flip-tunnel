const version = 'gft-__VERSION__'
const paths = ['__FILES__']

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(version)
      await cache.addAll(paths.map((path) => new Request(path, { cache: 'reload' })))
      await self.skipWaiting()
    })(),
  )
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      await self.clients.claim()
      const names = await caches.keys()
      await Promise.all(
        names
          .filter((name) => name.startsWith('gft-') && name !== version)
          .map((name) => caches.delete(name)),
      )
    })(),
  )
})
async function navigate(request) {
  // Check for new HTML on launch. Preserve the complete cached build for offline starts.
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 3000)
  try {
    const response = await fetch(request, { cache: 'no-cache', signal: controller.signal })
    if (response.ok) return response
  } catch {
    // No usable network response.
  } finally {
    clearTimeout(timeout)
  }
  const cache = await caches.open(version)
  return (await cache.match('/index.html')) || Response.error()
}
self.addEventListener('fetch', (event) => {
  const request = event.request
  const url = new URL(request.url)
  if (url.origin !== location.origin || request.method !== 'GET') return
  if (request.mode === 'navigate' && ['/', '/index.html'].includes(url.pathname)) {
    event.respondWith(navigate(request))
  } else if (paths.includes(url.pathname)) {
    event.respondWith(
      caches
        .open(version)
        .then((cache) => cache.match(url.pathname))
        .then((hit) => hit || fetch(request)),
    )
  }
})
