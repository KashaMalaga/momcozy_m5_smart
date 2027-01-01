// Keeps one complete copy of the page. A new version is used from the next time the page is opened.
// VERSION must change with the files; the tests check it.
const VERSION = "3bb1838374";
const FILES = ["./", "m5.js", "sessions.js", "i18n.js", "sim.js", "manifest.webmanifest", "icon.svg", "icon-192.png", "icon-512.png"];

self.addEventListener("install", (e) => e.waitUntil(
  caches.open("pump-" + VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" }))))));
self.addEventListener("activate", (e) => e.waitUntil(
  caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("pump-") && k !== "pump-" + VERSION).map((k) => caches.delete(k))))));
self.addEventListener("fetch", (e) => {
  if (e.request.method === "GET" && e.request.url.startsWith(self.registration.scope))
    e.respondWith(caches.open("pump-" + VERSION).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r ?? fetch(e.request)));
});
