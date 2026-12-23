// Opens the app without a connection. Files come from the cache and are refreshed in the background.
const APP = 'app-v1', PHOTOS = 'fotos-v1'
const FILES = ['./', 'app.css', 'app.js', 'katalog.js', 'suche.js', 'mengen.js', 'icons.js', 'rezept.js', 'fotos.js', 'fotos.json', 'manifest.webmanifest', 'app-icons/180.png', 'app-icons/192.png']
self.addEventListener('install', e => e.waitUntil(caches.open(APP).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())))
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => ![APP, PHOTOS].includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim())))

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET') return
  if (url.origin === location.origin) {
    const key = e.request.mode === 'navigate' ? './' : e.request
    e.respondWith(caches.open(APP).then(async cache => {
      const kept = await cache.match(key)
      const fresh = fetch(e.request.mode === 'navigate' ? './' : e.request, { cache: 'no-cache' }).then(r => { if (r.ok) return cache.put(key, r.clone()).then(() => r); return r })
      if (!kept) return fresh
      e.waitUntil(fresh.catch(() => {}))
      return kept
    }))
  } else if (url.hostname === 'images.openfoodfacts.org') {
    e.respondWith(caches.open(PHOTOS).then(async cache => {
      const kept = await cache.match(e.request)
      if (kept) return kept
      const r = await fetch(e.request)
      if (r.ok) {
        await cache.put(e.request, r.clone())
        const keys = await cache.keys()
        if (keys.length > 300) await Promise.all(keys.slice(0, keys.length - 300).map(k => cache.delete(k)))
      }
      return r
    }))
  }
})
