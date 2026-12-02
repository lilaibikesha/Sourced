/* Application Buddy website: works offline after the first visit.
   - The page itself (index.html) is network-first: online you always get the newest
     version, offline you get the saved copy. ?embed=1 and #view= links use the same page.
   - Everything else the page needs (the shared panel files and icons) is cache-first,
     refreshed in the background, so it opens instantly and keeps working offline.
   - Bump VERSION whenever any file below changes. The new worker saves fresh copies and
     deletes the old ones, so a deploy reaches everyone on their next visit.
   Progress is never stored here: it stays in this site's localStorage. */
const VERSION = "buddy-web-v1";
const EXT = "../../application-buddy-extension/";
const SHELL = [
  "./",
  "manifest.webmanifest",
  "icon-192.png",
  "icon-512.png",
  EXT + "panel.html",
  EXT + "panel.css",
  EXT + "storage-shim.js",
  EXT + "buddy-data.js",
  EXT + "buddy-core.js",
  EXT + "panel.js",
  EXT + "icons/icon16.png",
  EXT + "icons/icon32.png",
  EXT + "icons/icon48.png",
  EXT + "icons/icon128.png",
];
const PAGE = new URL("./", self.location).href;
const SHELL_URLS = new Set(SHELL.map(p => new URL(p, self.location).href));

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(VERSION)
      .then(cache => cache.addAll(SHELL.map(p => new Request(p, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith("buddy-web-") && k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function isPage(req, url) {
  return req.mode === "navigate" && (url.href.split(/[?#]/)[0] === PAGE || url.href.split(/[?#]/)[0] === PAGE + "index.html");
}

// The page: try the network first, keep the copy fresh, fall back to the saved copy offline.
async function pageFirst(req) {
  const cache = await caches.open(VERSION);
  try {
    const res = await fetch(req);
    if (res.ok && !res.redirected) cache.put(PAGE, res.clone());
    return res;
  } catch (e) {
    return (await cache.match(PAGE)) || Response.error();
  }
}

// Shell files: answer from the cache right away and refresh it in the background.
async function cacheFirst(event, key) {
  const cache = await caches.open(VERSION);
  const cached = await cache.match(key);
  const refresh = fetch(event.request).then(res => {
    if (res.ok) return cache.put(key, res.clone()).then(() => res);
    return res;
  });
  if (cached) {
    event.waitUntil(refresh.catch(() => {}));
    return cached;
  }
  return refresh;
}

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (isPage(req, url)) { event.respondWith(pageFirst(req)); return; }
  const key = url.origin + url.pathname;
  if (SHELL_URLS.has(key)) event.respondWith(cacheFirst(event, key));
});
