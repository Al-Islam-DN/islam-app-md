// Notification-only worker: never caches the application shell.
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const existing = windows.find(client => new URL(client.url).origin === self.location.origin);
    if (existing) { await existing.focus(); await existing.navigate('/'); }
    else await self.clients.openWindow('/');
  })());
});
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js');
firebase.initializeApp(Object.fromEntries(new URL(self.location).searchParams));
const messaging = firebase.messaging();
// Messages with a notification payload are displayed by the SDK itself.
// Data-only messages are not, so display those explicitly from data
// title/body instead of letting the alert vanish in the background.
messaging.onBackgroundMessage(payload => {
  const notification = payload.notification || {};
  if (notification.title || notification.body) return undefined;
  const data = payload.data || {};
  const title = data.title || 'ImanFitness';
  return self.registration.showNotification(title, {
    body: data.body || '',
    icon: data.icon || '/icon-192.png',
    badge: '/icon-192.png',
    tag: data.tag || data.dedupe_key || payload.messageId || undefined,
    data: { url: data.url || data.link || '/' },
  });
});
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
