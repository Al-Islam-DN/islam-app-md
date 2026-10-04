import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { MUAZZINS, PRAYERS, nextPrayer, playBeeps, type MuazzinId, type Timings } from "@/lib/athan";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Athan – Prayer Times & Call to Prayer" },
      { name: "description", content: "Live prayer countdown with pre-Athan beeps and your chosen Muazzin." },
      { property: "og:title", content: "Athan – Prayer Times & Call to Prayer" },
      { property: "og:description", content: "Live prayer countdown with pre-Athan beeps and your chosen Muazzin." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

const fmt = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return `${h > 0 ? h + ":" : ""}${String(m).padStart(h > 0 ? 2 : 1, "0")}:${String(sec).padStart(2, "0")}`;
};

function Index() {
  const [timings, setTimings] = useState<Timings | null>(null);
  const [place, setPlace] = useState("Locating…");
  const [muazzin, setMuazzin] = useState<MuazzinId>("makkah");
  const [enabled, setEnabled] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fired = useRef(new Set<string>());

  useEffect(() => {
    const saved = localStorage.getItem("muazzin") as MuazzinId | null;
    if (saved && MUAZZINS.some((m) => m.id === saved)) setMuazzin(saved);
    const load = (lat: number, lng: number, label: string) =>
      fetch(`https://api.aladhan.com/v1/timings?latitude=${lat}&longitude=${lng}&method=4`)
        .then((r) => r.json())
        .then((j) => { setTimings(j.data.timings); setPlace(label); })
        .catch(() => setPlace("Could not load prayer times"));
    navigator.geolocation?.getCurrentPosition(
      (p) => load(p.coords.latitude, p.coords.longitude, "Your location"),
      () => load(21.4225, 39.8262, "Makkah (default)"),
    );
    const id = setInterval(() => setNow(new Date()), 250);
    return () => clearInterval(id);
  }, []);

  const startAthan = (name: string) => {
    const url = MUAZZINS.find((m) => m.id === muazzin)!.url;
    audioRef.current?.pause();
    const a = new Audio(url);
    audioRef.current = a;
    a.play().catch(() => {});
    a.onended = () => setPlaying(null);
    setPlaying(name);
    if ("Notification" in window && Notification.permission === "granted")
      new Notification(`Time for ${name}`, { body: "Athan playing…" });
  };

  const stop = () => { audioRef.current?.pause(); setPlaying(null); };

  const next = timings && now ? nextPrayer(timings, now) : null;
  const remaining = next && now ? next.at.getTime() - now.getTime() : 0;

  useEffect(() => {
    if (!next || !enabled || !ctxRef.current) return;
    const key = `${next.name}-${next.at.getTime()}`;
    if (remaining <= 10000 && remaining > 8000 && !fired.current.has(key + "b")) {
      fired.current.add(key + "b");
      playBeeps(ctxRef.current);
    }
    if (remaining <= 1000 && !fired.current.has(key + "a")) {
      fired.current.add(key + "a");
      setTimeout(() => startAthan(next.name), Math.max(0, remaining));
    }
  });

  const enable = async () => {
    ctxRef.current ??= new AudioContext();
    await ctxRef.current.resume();
    if ("Notification" in window && Notification.permission === "default") await Notification.requestPermission();
    setEnabled(true);
  };

  const test = () => {
    if (!ctxRef.current) return;
    playBeeps(ctxRef.current);
    setTimeout(() => startAthan("Test"), 1500);
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col gap-6 px-5 py-12">
      <header className="text-center">
        <p className="font-display text-3xl text-primary">الأذان</p>
        <h1 className="font-display text-4xl">Athan</h1>
        <p className="mt-1 text-sm text-muted-foreground">{place}</p>
      </header>

      <section className="glow rounded-2xl border bg-card p-8 text-center">
        <p className="text-sm uppercase tracking-widest text-muted-foreground">Next prayer</p>
        <p className="font-display mt-2 text-4xl text-primary">{next?.name ?? "—"}</p>
        <p className="mt-3 font-mono text-6xl tabular-nums">{next ? fmt(remaining) : "--:--"}</p>
      </section>

      {!enabled ? (
        <section className="rounded-2xl border bg-secondary p-6">
          <h2 className="font-display text-2xl">Enable Notifications & Sound</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Your browser needs permission before it can play the warning beeps and the Athan automatically.
            Keep this page open (it can be in a background tab) so the call to prayer plays on time.
          </p>
          <button onClick={enable} className="mt-4 w-full rounded-xl bg-primary py-3 font-semibold text-primary-foreground hover:opacity-90">
            Enable Notifications & Sound
          </button>
        </section>
      ) : (
        <p className="text-center text-sm text-primary">✓ Sound & notifications enabled</p>
      )}

      <section className="rounded-2xl border bg-card p-6">
        <label className="text-sm text-muted-foreground" htmlFor="muazzin">Muazzin</label>
        <select
          id="muazzin"
          value={muazzin}
          onChange={(e) => { setMuazzin(e.target.value as MuazzinId); localStorage.setItem("muazzin", e.target.value); }}
          className="mt-2 w-full rounded-xl border bg-secondary p-3 text-foreground"
        >
          {MUAZZINS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
        </select>
        <button disabled={!enabled} onClick={test} className="mt-3 w-full rounded-xl border py-2 text-sm hover:bg-accent disabled:opacity-40">
          Test beeps + Athan
        </button>
      </section>

      {timings && (
        <ul className="divide-y rounded-2xl border bg-card">
          {PRAYERS.map((p) => (
            <li key={p} className={`flex justify-between px-6 py-3 ${next?.name === p ? "text-primary" : ""}`}>
              <span>{p}</span><span className="tabular-nums">{timings[p]}</span>
            </li>
          ))}
        </ul>
      )}

      {playing && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-8 bg-background/95 p-6 text-center backdrop-blur">
          <p className="font-display text-5xl text-primary">Time for {playing}</p>
          <p className="text-lg text-muted-foreground">Athan playing…</p>
          <button onClick={stop} className="glow rounded-full bg-primary px-12 py-6 text-2xl font-bold text-primary-foreground">
            Stop
          </button>
        </div>
      )}
    </main>
  );
}
