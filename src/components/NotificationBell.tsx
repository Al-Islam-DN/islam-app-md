import { useEffect, useState } from "react";
import { Bell, X } from "lucide-react";
import { androidBridge, nativeNotificationsEnabled, showAppNotification } from "@/lib/notifications";

export type InAppNotification = { id: number; title: string; body: string; at: string; read: boolean };
const KEY = "imanfitness-inapp-notifications";
const EVENT = "imanfitness-inapp-notification";

export function loadInAppNotifications(): InAppNotification[] {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]") as InAppNotification[]; } catch { return []; }
}
export function addInAppNotification(title: string, body: string) {
  const list = [{ id: Date.now(), title, body, at: new Date().toLocaleString(), read: false }, ...loadInAppNotifications()].slice(0, 80);
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* ignore */ }
  window.dispatchEvent(new CustomEvent(EVENT));
  return list;
}
export async function enableNotifications(): Promise<string> {
  const bridge = androidBridge();
  if (bridge) {
    if (nativeNotificationsEnabled()) {
      addInAppNotification("Notifications enabled", "Athan and reminder alerts are on for this device.");
      await showAppNotification("ImanFitness notifications enabled", "Athan and reminder alerts are on for this device.", "imanfitness-enabled");
      return "Notifications enabled on this device.";
    }
    try { bridge.requestNotificationPermission?.(); bridge.requestExactAlarm?.(); } catch { /* ignore */ }
    return "Allow notifications in the Android prompt, then tap Enable Notifications again. If no prompt appears: Settings → Apps → ImanFitness → Notifications → Allow.";
  }
  if (!("Notification" in window)) return "This browser does not support notifications.";
  const permission = await Notification.requestPermission();
  if ("serviceWorker" in navigator) {
    try { await navigator.serviceWorker.register("/sw.js"); } catch { /* generated SW may already be registered */ }
  }
  if (permission === "granted") {
    addInAppNotification("Notifications enabled", "Athan and reminder alerts are on for this device.");
    await showAppNotification("ImanFitness notifications enabled", "Athan and reminder alerts are on for this device.", "imanfitness-enabled");
    return "Notifications enabled on this device.";
  }
  return permission === "denied"
    ? "Notifications are blocked. Enable them in your browser site settings, then try again. In-app alerts still show in the bell."
    : "Notification permission was not granted yet.";
}
export async function sendTestNotification(): Promise<string> {
  addInAppNotification("Test notification", "Assalamu alaikum! This is an ImanFitness test alert.");
  const shown = await showAppNotification("ImanFitness test notification", "Assalamu alaikum! Notifications are working.", "imanfitness-test");
  return shown
    ? "Test sent — check your device notification and the bell."
    : "Test added to the bell. Device notifications are not allowed yet — tap Enable Notifications.";
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [list, setList] = useState<InAppNotification[]>([]);
  const [message, setMessage] = useState("");
  const refresh = () => setList(loadInAppNotifications());
  useEffect(() => {
    refresh();
    window.addEventListener(EVENT, refresh);
    return () => window.removeEventListener(EVENT, refresh);
  }, []);
  const unread = list.filter((n) => !n.read).length;
  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next) {
      const marked = loadInAppNotifications().map((n) => ({ ...n, read: true }));
      try { localStorage.setItem(KEY, JSON.stringify(marked)); } catch { /* ignore */ }
      setList(marked);
    }
  };
  return (
    <span className="relative inline-flex">
      <button onClick={toggle} aria-label="Notifications" className="relative rounded-full border border-primary/50 px-3 py-1 text-[11px] font-bold text-primary">
        <Bell size={14} className="inline" /> Notifications
        {unread > 0 && <span className="ml-1 rounded-full bg-primary px-1.5 text-primary-foreground">{unread}</span>}
      </button>
      {open && (
        <span className="absolute right-0 top-9 z-50 block w-80 max-w-[90vw] rounded-2xl border bg-card p-4 text-left shadow-xl">
          <span className="flex items-center justify-between">
            <b className="font-display text-lg text-primary">Notifications</b>
            <button aria-label="Close notifications" onClick={() => setOpen(false)}><X size={16} /></button>
          </span>
          <span className="mt-3 flex gap-2">
            <button className="flex-1 rounded-xl bg-primary px-3 py-2 text-xs font-bold text-primary-foreground" onClick={() => void enableNotifications().then(setMessage)}>Enable Notifications</button>
            <button className="flex-1 rounded-xl border border-primary/50 px-3 py-2 text-xs font-bold text-primary" onClick={() => void sendTestNotification().then((m) => { setMessage(m); refresh(); })}>Send Test Notification</button>
          </span>
          {message && <span className="mt-2 block text-xs text-muted-foreground">{message}</span>}
          <span className="mt-3 block max-h-72 overflow-y-auto">
            {list.length ? list.map((n) => (
              <span key={n.id} className="mb-2 block rounded-xl border p-3">
                <b className="block text-sm">{n.title}</b>
                <span className="block text-xs text-muted-foreground">{n.body}</span>
                <small className="text-[11px] text-muted-foreground">{n.at}</small>
              </span>
            )) : <span className="block text-sm text-muted-foreground">No notifications yet. Tap Send Test Notification.</span>}
          </span>
          {list.length > 0 && (
            <button className="mt-2 text-xs font-bold text-primary" onClick={() => { localStorage.removeItem(KEY); setList([]); }}>Clear notifications</button>
          )}
        </span>
      )}
    </span>
  );
}

export function NotificationSettingsCard() {
  const [message, setMessage] = useState("");
  return (
    <section className="rounded-2xl border border-primary/40 bg-secondary p-5">
      <h2 className="flex items-center gap-2 font-display text-2xl"><Bell size={20} className="text-primary" /> Notifications</h2>
      <p className="mt-2 text-sm text-muted-foreground">Enable device Athan alerts, or send a test to verify both the device notification and the in-app bell.</p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button className="rounded-xl bg-primary py-3 font-semibold text-primary-foreground" onClick={() => void enableNotifications().then(setMessage)}>Enable Notifications</button>
        <button className="rounded-xl border border-primary/50 py-3 font-semibold text-primary" onClick={() => void sendTestNotification().then(setMessage)}>Send Test Notification</button>
      </div>
      {message && <p className="mt-3 text-sm text-muted-foreground">{message}</p>}
    </section>
  );
}
