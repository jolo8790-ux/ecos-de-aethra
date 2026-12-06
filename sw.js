// App instalable de Ecos de Aethra: guarda lo que se va usando para abrir rápido y jugar aunque la red falle.
// La página y el código se piden primero a la red (así siempre llega la versión nueva); dibujos, modelos,
// sonidos y three.js se sirven desde la copia guardada y se actualizan por detrás.
const CACHE = 'aethra-v6';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', './index.html', './manifest.webmanifest', './assets/app/icono_192.png?v=6']).catch(() => {}))); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === location.origin, cdn = url.hostname === 'cdn.jsdelivr.net';
  if (!same && !cdn) return; // salas en línea, fuentes y demás: directo a la red
  if (req.headers.has('range') || /\.(mp4|webm|m4v)$/.test(url.pathname)) return; // videos: directo a la red (Safari los pide por partes y no se reproducen desde la copia)
  const fresh = same && (req.mode === 'navigate' || (/\.(html|js|webmanifest)$/.test(url.pathname) && !/\.glb\.js$/.test(url.pathname))); // modelos 3D (.glb.js): copia guardada primero, son pesados y casi no cambian
  if (fresh) { // red primero, copia guardada si no hay conexión
    e.respondWith(fetch(req).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(k => k.put(req, c)); } return r; })
      .catch(() => caches.match(req).then(r => r || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()))));
    return;
  }
  e.respondWith(caches.open(CACHE).then(async k => { // copia guardada primero, se actualiza por detrás
    const hit = await k.match(req);
    const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') k.put(req, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
