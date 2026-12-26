// Réseau d'abord (les mises à jour arrivent seules), cache en secours hors ligne.
// Le domaine github.io est partagé avec d'autres applis : ne toucher qu'à nos caches.
const PRE = "routine-sommeil-", CACHE = PRE + "1";
const FILES = ["./", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-180.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys()
  .then(k => Promise.all(k.filter(x => x.startsWith(PRE) && x !== CACHE).map(x => caches.delete(x))))
  .then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url), font = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (e.request.method !== "GET" || (u.origin !== location.origin && !font)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), hit = await c.match(e.request, {ignoreSearch: !font});
    if (font && hit) return hit;
    const net = fetch(e.request).then(r => { if (r.ok || r.type === "opaque") e.waitUntil(c.put(e.request, r.clone())); return r; });
    const page = e.request.mode === "navigate" ? await c.match("./") : hit;
    if (!page) return net;
    // Réseau trop lent : on affiche la version enregistrée après 3 s.
    return Promise.race([net, new Promise((_, no) => setTimeout(no, 3000))]).catch(() => page);
  })());
});
