const SHELL = 'shell-v1'
const SITE = 'site-v1'
const KEEP = ['/offline.html', '/offline/offline.css', '/offline/offline.js', '/offline/anybody.woff2', '/offline/instrument-sans.woff2', '/Yuvaraj-Resume.pdf', '/iss.txt']

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(KEEP.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((all) => Promise.all(all.filter((k) => ![SHELL, SITE].includes(k)).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()))
})

async function page(request, url) {
  try {
    const res = await fetch(request)
    if (res.ok && url.pathname === '/') {
      const site = await caches.open(SITE)
      const old = await site.match('/')
      const text = await res.clone().text()
      if (old && (await old.text()) !== text) await Promise.all((await site.keys()).map((k) => site.delete(k)))
      await site.put('/', res.clone())
    }
    return res
  } catch {
    if (url.searchParams.has('saved')) {
      const saved = await caches.match('/')
      if (saved) return saved
    }
    return (await caches.match('/offline.html')) || Response.error()
  }
}

async function asset(request) {
  const hit = await caches.match(request)
  if (hit) return hit
  const res = await fetch(request)
  if (res.status === 200) (await caches.open(SITE)).put(request, res.clone())
  return res
}

async function kept(request, path) {
  try {
    const res = await fetch(request)
    if (res.ok) (await caches.open(SHELL)).put(path, res.clone())
    return res
  } catch {
    return (await caches.match(path)) || Response.error()
  }
}

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin || e.request.headers.has('range') || url.pathname.endsWith('.mp4')) return
  if (KEEP.includes(url.pathname)) e.respondWith(kept(e.request, url.pathname))
  else if (e.request.mode === 'navigate') e.respondWith(page(e.request, url))
  else if (url.pathname.startsWith('/assets/')) e.respondWith(asset(e.request))
})
