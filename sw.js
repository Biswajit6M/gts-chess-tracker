// Race to 7½ service worker. Bump CACHE after each update so installed apps refresh.
const CACHE = "race-v6";
const SHELL = ["./", "index.html", "clock-story.html", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // Game data from Lichess / Chess.com (My Clock Story) always goes straight to the network.
  if (url.origin !== location.origin && !req.url.startsWith("https://fonts.")) return;
  // Pages: network first, so results are always fresh; fall back to the saved copy offline.
  if (req.mode === "navigate") {
    const key = url.pathname.endsWith("clock-story.html") ? "clock-story.html" : "index.html";
    e.respondWith(fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(key, copy)); return res; })
      .catch(() => caches.match(key)));
    return;
  }
  // Everything else (icons, fonts): cache first, then network.
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
    if (res.ok && (new URL(req.url).origin === location.origin || req.url.startsWith("https://fonts."))) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  }).catch(() => hit)));
});
