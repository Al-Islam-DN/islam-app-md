import { useEffect, useState } from "react";
import { Download, Share, SquarePlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
let deferred: BIPEvent | null = null;
const listeners = new Set<() => void>();
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e as BIPEvent; listeners.forEach((f) => f()); });
  window.addEventListener("appinstalled", () => { deferred = null; listeners.forEach((f) => f()); });
}
const isStandalone = () => typeof window !== "undefined" && (window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true);
const isApple = () => typeof navigator !== "undefined" && (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));

function useInstall() {
  const [, force] = useState(0);
  useEffect(() => { const f = () => force((n) => n + 1); listeners.add(f); return () => { listeners.delete(f); }; }, []);
  return deferred;
}

export function InstallAppCard() {
  const promptEvent = useInstall();
  const [installed, setInstalled] = useState(false);
  useEffect(() => setInstalled(isStandalone()), []);
  if (installed) return (
    <section className="rounded-2xl border bg-card p-5">
      <h2 className="font-display text-2xl text-primary">Install App</h2>
      <p className="mt-2 text-sm">✓ ImanFitness is installed on this device.</p>
    </section>
  );
  return (
    <section className="rounded-2xl border bg-card p-5" aria-label="Install ImanFitness">
      <h2 className="font-display text-2xl text-primary">Install App — Free</h2>
      <p className="mt-2 text-sm text-muted-foreground">Install ImanFitness on your home screen. No App Store needed.</p>
      {isApple() ? (
        <ol className="mt-3 flex flex-col gap-2 text-sm">
          <li className="flex items-center gap-2"><Share size={18} className="text-primary" /> 1. Open this page in <strong>Safari</strong>, tap <strong>Share</strong></li>
          <li className="flex items-center gap-2"><SquarePlus size={18} className="text-primary" /> 2. Tap <strong>Add to Home Screen</strong>, then <strong>Add</strong></li>
          <li>3. Open ImanFitness from your home screen and allow notifications.</li>
        </ol>
      ) : promptEvent ? (
        <Button className="mt-3 gap-2" onClick={async () => { await promptEvent.prompt(); await promptEvent.userChoice; }}>
          <Download size={18} /> Install ImanFitness
        </Button>
      ) : (
        <p className="mt-3 text-sm">Browser menu → <strong>Install app</strong> / <strong>Add to Home screen</strong>.</p>
      )}
      <p className="mt-3 text-xs text-muted-foreground">Apple note: notifications need the installed app on iOS 16.4+ with permission allowed. Exact Athan in the background works best in the Android app.</p>
    </section>
  );
}

export function InstallBanner() {
  const promptEvent = useInstall();
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (isStandalone() || localStorage.getItem("imanfitness-install-dismissed")) return;
    if (isApple() || deferred) setShow(true);
  }, [promptEvent]);
  if (!show) return null;
  return (
    <div className="mb-4 flex items-start gap-3 rounded-2xl border border-primary/40 bg-card p-4" role="region" aria-label="Install ImanFitness">
      <img src="/apple-touch-icon.png" alt="" width={44} height={44} className="rounded-xl" />
      <div className="flex-1 text-sm">
        <strong>Install ImanFitness free</strong>
        {isApple()
          ? <p>Safari → Share → Add to Home Screen</p>
          : <Button size="sm" className="mt-2 gap-2" onClick={async () => { if (deferred) { await deferred.prompt(); await deferred.userChoice; setShow(false); } }}><Download size={16} /> Install</Button>}
      </div>
      <button aria-label="Dismiss install" onClick={() => { localStorage.setItem("imanfitness-install-dismissed", "1"); setShow(false); }}><X size={18} /></button>
    </div>
  );
}
