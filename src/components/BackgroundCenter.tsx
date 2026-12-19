import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { androidBridge, nativeNotificationsEnabled, showAppNotification } from "@/lib/notifications";
import { NotificationDisclaimer } from "./NotificationDisclaimer";

type Perm = "granted" | "denied" | "default" | "unsupported";
const perm = (): Perm => { const n = nativeNotificationsEnabled(); if (n !== null) return n ? "granted" : "default"; return typeof window !== "undefined" && "Notification" in window ? Notification.permission : "unsupported"; };

export function BackgroundCenter({ onEnable }: { onEnable: () => Promise<void> }) {
  const [p, setP] = useState<Perm>("default");
  const [stored, setStored] = useState<boolean | null>(null);
  const [wake, setWake] = useState(false);
  const [msg, setMsg] = useState("");
  useEffect(() => { setP(perm()); void navigator.storage?.persisted?.().then(setStored); }, []);

  const askNotif = async () => {
    const bridge = androidBridge();
    if (bridge) { try { bridge.requestNotificationPermission?.(); } catch { /* ignore */ } setTimeout(() => setP(perm()), 600); setMsg("Allow notifications in the Android prompt."); return; }
    if (window.top !== window.self) { setMsg("Open ImanFitness in its own tab to allow notifications."); return; }
    try { await onEnable(); setP(perm()); }
    catch { setMsg("Could not enable sound and notifications. Please try again."); }
  };
  const askStorage = async () => setStored((await navigator.storage?.persist?.()) ?? false);
  const keepAwake = async () => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const lock = await (navigator as any).wakeLock?.request("screen");
      if (!lock) return setMsg("Keep-awake isn't supported on this device.");
      setWake(true); lock.addEventListener?.("release", () => setWake(false));
    } catch { setMsg("Couldn't keep the screen awake."); }
  };
  const testAlert = async () => {
    const ok = await showAppNotification("Time for Salah 🕌", "This is how your Athan alert will look.", "test");
    setMsg(ok ? "Test alert sent — check your notifications." : "Notifications are blocked. Allow them in your phone or browser settings.");
  };
  const Row = ({ label, on, action, btn }: { label: string; on: boolean; action: () => void; btn: string }) => (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
      <span className="min-w-0 text-sm">{on ? "✅" : "⚪"} {label}</span>
      {!on && <Button size="sm" variant="outline" onClick={action}>{btn}</Button>}
    </li>
  );
  return (
    <section className="rounded-2xl border bg-card p-5">
      <h2 className="font-semibold">Background & Notifications</h2>
      <NotificationDisclaimer />
      <ul className="mt-3 flex flex-col gap-3">
        <Row label={p === "denied" ? "Notifications blocked" : "System notifications"} on={p === "granted"} action={askNotif} btn="Allow" />
        <Row label="Keep app data safe" on={!!stored} action={askStorage} btn="Allow" />
        <Row label="Keep screen awake" on={wake} action={keepAwake} btn="Turn on" />
      </ul>
      {p === "denied" && <p className="mt-2 text-xs text-muted-foreground">Open your phone Settings → Apps → ImanFitness → Notifications, and turn them on.</p>}
      <Button className="mt-4 w-full" onClick={testAlert}>Send test alert</Button>
      {msg && <p className="mt-2 text-xs text-muted-foreground" role="status">{msg}</p>}
      <details className="mt-3 text-xs text-muted-foreground">
        <summary className="cursor-pointer">Make Athan work in the background (Android)</summary>
        <ol className="mt-2 list-decimal pl-4 space-y-1">
          <li>Open phone Settings → Apps → ImanFitness.</li>
          <li>Tap Battery and choose “Unrestricted”.</li>
          <li>Allow notifications and keep ImanFitness open in Recent apps — do not swipe it away.</li>
          <li>Samsung: remove ImanFitness from Sleeping apps and add it to Never sleeping apps.</li>
          <li>OnePlus: allow Auto-launch and background activity for ImanFitness.</li>
        </ol>
      </details>
    </section>
  );
}
