// 離線用：安裝時把整個 App 存起來，之後都從手機讀。VERSION 由 build.py 依內容產生
const VERSION = '0606c51961', CACHE = 'tohoku-' + VERSION, FILES = ["./", "./manifest.webmanifest", "./font.woff2", "./film-v4.jpg", "./icons/icon-180.png", "./icons/icon-192.png", "./icons/icon-512.png"];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('tohoku-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  if (u.pathname.endsWith('.mp4')) return e.respondWith(film(e.request));
  const key = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(CACHE).then(c => c.match(key, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
// 動畫：存過就從手機播，沒存過就連網。iPhone 播影片會一段一段要，要回 206
async function film(q) {
  const r = await caches.open('film').then(c => c.match(q.url)); if (!r) return fetch(q);
  const b = await r.blob(), m = /^bytes=(\d*)-(\d*)$/.exec(q.headers.get('range') || ''), h = { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes' };
  if (!m || (!m[1] && !m[2])) return new Response(b, { headers: { ...h, 'Content-Length': b.size } });
  const from = m[1] ? +m[1] : Math.max(0, b.size - m[2]), to = m[1] && m[2] ? Math.min(+m[2], b.size - 1) : b.size - 1;
  if (from > to) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${b.size}` } });
  return new Response(b.slice(from, to + 1, 'video/mp4'), { status: 206, headers: { ...h, 'Content-Range': `bytes ${from}-${to}/${b.size}`, 'Content-Length': to - from + 1 } });
}
