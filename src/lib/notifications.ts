// Shows system notifications through the service worker when available (required on Android),
// falling back to the page Notification API. Never throws.
export async function showAppNotification(title: string, body: string, tag?: string) {
  if (typeof window === "undefined" || !("Notification" in window)) return false;
  if (Notification.permission !== "granted") return false;
  const opts: NotificationOptions & { vibrate?: number[]; renotify?: boolean } = {
    body, icon: "/icon-192.png", badge: "/icon-192.png", ...(tag ? { tag } : {}), vibrate: [200, 100, 200, 100, 400], renotify: !!tag,
  };
  try {
    if ("serviceWorker" in navigator) {
      const reg = await Promise.race([
        navigator.serviceWorker.getRegistration('/firebase-push/').then(async (push) => push?.active ? push : navigator.serviceWorker.getRegistration()),
        new Promise<undefined>((r) => setTimeout(() => r(undefined), 1500)),
      ]);
      if (reg?.active) { await reg.showNotification(title, opts); return true; }
    }
  } catch { /* fall through */ }
  try { new Notification(title, opts); return true; } catch { return false; }
}
