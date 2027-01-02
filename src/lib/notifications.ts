// Native Android bridge (WebView has no Notification API) + web service worker fallback.
export type AndroidBridge = {
  getPlatform?: () => string;
  areNotificationsEnabled?: () => boolean;
  requestNotificationPermission?: () => void;
  showNotification?: (title: string, body: string) => boolean;
  scheduleNotifications?: (json: string) => boolean;
  requestExactAlarm?: () => void;
  canScheduleExactAlarms?: () => boolean;
};
export function androidBridge(): AndroidBridge | null {
  if (typeof window === "undefined") return null;
  const b = (window as unknown as { ImanFitnessAndroid?: AndroidBridge }).ImanFitnessAndroid;
  return b && typeof b.showNotification === "function" ? b : null;
}
export function nativeNotificationsEnabled(): boolean | null {
  const b = androidBridge(); if (!b) return null;
  try { return !!b.areNotificationsEnabled?.(); } catch { return false; }
}
export async function showAppNotification(title: string, body: string, tag?: string) {
  const b = androidBridge();
  if (b) { try { return !!b.showNotification?.(title, body); } catch { return false; } }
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

export type ScheduledAlert = { id: number; at: number; title: string; body: string };
/** Hand future Athan/alarm alerts to Android AlarmManager so they fire
 *  even when the app is closed. No-op in a normal browser. */
export function scheduleNativeAlerts(alerts: ScheduledAlert[]): boolean {
  const b = androidBridge();
  if (!b?.scheduleNotifications) return false;
  try { return !!b.scheduleNotifications(JSON.stringify(alerts.slice(0, 80))); } catch { return false; }
}
