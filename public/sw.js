// ImanFitness notification service worker. No app-shell caching:
// a stale cached shell is what made the app look blank/not load.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) await caches.delete(k);
  await self.clients.claim();
})()));
// Imported by the generated /sw.js service worker (see vite.config.ts).
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "/";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((cs) => {
    const c = cs.find((x) => new URL(x.url).origin === self.location.origin);
    return c ? c.focus() : self.clients.openWindow(url);
  }));
});
self.addEventListener("push", (e) => {
  let data = {};
  try { data = e.data ? e.data.json() : {}; } catch { data = { body: e.data ? e.data.text() : "" }; }
  const title = data.title || "ImanFitness";
  e.waitUntil(self.registration.showNotification(title, {
    body: data.body || "",
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    tag: data.tag || undefined,
    data: { url: data.url || "/" },
  }));
});
self.addEventListener("message", (e) => {
  if (e.data && e.data.type === "SHOW_NOTIFICATION") {
    e.waitUntil(self.registration.showNotification(e.data.title || "ImanFitness", {
      body: e.data.body || "",
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      tag: e.data.tag || undefined,
      data: { url: e.data.url || "/" },
    }));
  }
});
