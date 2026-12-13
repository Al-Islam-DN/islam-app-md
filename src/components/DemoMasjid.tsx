import { useEffect, useState } from "react";
import { FlaskConical, LogOut, MapPin, PlayCircle, Plus, RotateCcw, X } from "lucide-react";

/**
 * Demo Masjid (testing) — Dawud's spec:
 * - Default OFF. Only shows when the user turns it on.
 * - Name: "test Masjid". For testing and seeing navigation.
 * - Resets every browsing session: state lives ONLY in React memory.
 *   Nothing is written to localStorage, the database, or the public list.
 *   A sessionStorage marker is cleared on load, so refresh / close /
 *   reopen always starts with demo OFF and demo data wiped.
 * - Test email + password are demo-only local credentials. They are NOT
 *   a real Supabase account and never touch real auth.
 */

export const DEMO_EMAIL = "test@imanfitness.demo";
export const DEMO_PASSWORD = "test1234";
const MARKER = "imanfitness-demo-masjid";

type DemoEvent = { title: string; when: string };

const DEFAULT_IQAMAH: Record<string, string> = {
  Fajr: "05:30", Dhuhr: "13:30", Asr: "16:45", Maghrib: "Sunset +5", Isha: "20:15",
};
const DEFAULT_EVENTS: DemoEvent[] = [
  { title: "Demo Jumuah khutbah", when: "Friday 13:00" },
  { title: "Demo family halaqa", when: "Saturday after Maghrib" },
];

type DemoMasjidData = {
  id: string; name: string; iqamah: Record<string, string>; events: DemoEvent[];
  description: string; address: string; contact: string; imageUrl: string; videoUrl: string;
};

function makeDemoMasjid(n: number): DemoMasjidData {
  return {
    id: `demo-${n}`,
    name: n === 1 ? "test Masjid" : `test Masjid ${n}`,
    iqamah: { ...DEFAULT_IQAMAH },
    events: [...DEFAULT_EVENTS],
    description: "This is test Masjid — a demo for testing and seeing navigation. Insert whatever you want; it resets on refresh/close.",
    address: "123 Demo Street, Test City",
    contact: DEMO_EMAIL,
    imageUrl: "",
    videoUrl: "",
  };
}

export function DemoMasjid() {
  const [enabled, setEnabled] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authErr, setAuthErr] = useState("");
  // Multiple demo masjids: people can add more than one, switch and manage each.
  const [masjids, setMasjids] = useState<DemoMasjidData[]>([makeDemoMasjid(1)]);
  const [activeId, setActiveId] = useState("demo-1");
  const active = masjids.find((m) => m.id === activeId) ?? masjids[0];
  const { iqamah, events, description, address, contact, imageUrl, videoUrl } = active;
  const updateActive = (patch: Partial<DemoMasjidData>) =>
    setMasjids((prev) => prev.map((m) => (m.id === active.id ? { ...m, ...patch } : m)));
  const setIqamah = (fn: (prev: Record<string, string>) => Record<string, string>) =>
    updateActive({ iqamah: fn(active.iqamah) });
  const setEvents = (fn: (prev: DemoEvent[]) => DemoEvent[]) =>
    updateActive({ events: fn(active.events) });
  const setDescription = (v: string) => updateActive({ description: v });
  const setAddress = (v: string) => updateActive({ address: v });
  const setContact = (v: string) => updateActive({ contact: v });
  const setImageUrl = (v: string) => updateActive({ imageUrl: v });
  const setVideoUrl = (v: string) => updateActive({ videoUrl: v });
  const [newEvent, setNewEvent] = useState("");
  const [newWhen, setNewWhen] = useState("");
  const [msg, setMsg] = useState("");

  // Refresh / reopen resets demo: clear any marker from a previous load.
  useEffect(() => {
    try { sessionStorage.removeItem(MARKER); } catch { /* ignore */ }
  }, []);

  const resetDemo = () => {
    setSignedIn(false); setEmail(""); setPassword(""); setAuthErr("");
    setMasjids([makeDemoMasjid(1)]); setActiveId("demo-1");
    setNewEvent(""); setNewWhen(""); setMsg("");
  };

  const addDemoMasjid = () => {
    const next = makeDemoMasjid(masjids.length + 1);
    setMasjids((prev) => [...prev, next]);
    setActiveId(next.id);
    setMsg(`Added ${next.name} — you can add more than one masjid. Demo only, resets on refresh/close.`);
  };

  const toggle = (on: boolean) => {
    setEnabled(on);
    try {
      if (on) sessionStorage.setItem(MARKER, "on");
      else sessionStorage.removeItem(MARKER);
    } catch { /* ignore */ }
    if (!on) resetDemo();
  };

  const demoSignIn = () => {
    if (email.trim().toLowerCase() === DEMO_EMAIL && password === DEMO_PASSWORD) {
      setSignedIn(true); setAuthErr(""); setMsg("Signed in to the demo account. This is not a real account.");
    } else {
      setAuthErr(`Demo only: use ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
    }
  };

  const addEvent = () => {
    const title = newEvent.trim();
    if (!title) return setMsg("Type an announcement/event first — insert whatever you want.");
    setEvents((prev) => [...prev, { title: title.slice(0, 120), when: newWhen.trim() || "See notice board" }]);
    setNewEvent(""); setNewWhen(""); setMsg("Added to demo announcements (memory only, gone on refresh).");
  };

  const inputCls = "mt-1 w-full rounded-xl border bg-secondary px-3 py-2.5 text-sm text-foreground";

  return (
    <section data-tour="demo-masjid" className="rounded-2xl border border-dashed border-primary/60 bg-card p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 font-display text-xl">
            <FlaskConical size={18} className="text-primary" /> Demo Masjid (testing)
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Off by default. Turn it on to explore with “test Masjid”. Demo mode - resets on refresh/close. Nothing is saved to the database or shown to anyone else.
          </p>
        </div>
        <button
          role="switch" aria-checked={enabled} aria-label="Demo Masjid (testing)"
          onClick={() => toggle(!enabled)}
          className={`relative h-7 w-12 shrink-0 rounded-full border transition-colors ${enabled ? "bg-primary" : "bg-secondary"}`}
        >
          <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-background shadow transition-all ${enabled ? "left-6" : "left-0.5"}`} />
        </button>
      </div>

      {enabled && (
        <div className="mt-4 flex flex-col gap-4">
          <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-primary/15 px-4 py-3 text-sm font-semibold text-primary">
            <span>🧪 Demo mode - resets on refresh/close</span>
            <span className="flex gap-2">
              <button onClick={resetDemo} className="flex items-center gap-1 rounded-full border border-primary/50 px-3 py-1 text-xs font-bold hover:bg-accent">
                <RotateCcw size={13} /> Reset demo
              </button>
              <button onClick={() => toggle(false)} className="flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground">
                <X size={13} /> Exit demo
              </button>
            </span>
          </div>

          {/* Test account */}
          <div className="rounded-2xl border bg-secondary/50 p-4">
            <h4 className="font-display text-lg">Test account — experience it</h4>
            {!signedIn ? (
              <>
                <p className="mt-1 text-xs text-muted-foreground">
                  Demo-only login (not a real account):<br />
                  Email: <span className="font-mono font-bold text-foreground">{DEMO_EMAIL}</span><br />
                  Password: <span className="font-mono font-bold text-foreground">{DEMO_PASSWORD}</span>
                </p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Test email" autoComplete="off" className={inputCls} />
                  <input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Test password" type="password" autoComplete="off" className={inputCls} />
                </div>
                {authErr && <p role="alert" className="mt-2 text-xs text-destructive">{authErr}</p>}
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <button onClick={demoSignIn} className="rounded-xl bg-primary py-2.5 text-sm font-bold text-primary-foreground">Demo sign in</button>
                  <button onClick={() => { setEmail(DEMO_EMAIL); setPassword(DEMO_PASSWORD); setSignedIn(true); setAuthErr(""); setMsg("Signed in to the demo account. This is not a real account."); }}
                    className="rounded-xl border border-primary/50 py-2.5 text-sm font-bold text-primary hover:bg-accent">
                    One-tap demo sign in
                  </button>
                </div>
              </>
            ) : (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-primary text-lg font-bold text-primary-foreground">T</span>
                  <div>
                    <p className="flex flex-wrap items-center gap-2 text-sm font-bold">
                      Test User
                      {masjids.map((m) => (<span key={m.id} className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-primary-foreground">🕌 {m.name} · Owner</span>))}
                      <span className="rounded-full border border-primary/50 px-2 py-0.5 text-[10px] font-bold uppercase text-primary">Demo</span>
                    </p>
                    <p className="text-xs text-muted-foreground">@{DEMO_EMAIL} · employee area unlocked below</p>
                  </div>
                </div>
                <button onClick={() => { setSignedIn(false); setMsg("Signed out of demo account."); }}
                  className="flex items-center gap-1 rounded-xl border px-3 py-2 text-sm font-semibold hover:bg-accent">
                  <LogOut size={15} /> Sign out demo
                </button>
              </div>
            )}
          </div>

          {/* Switch / add multiple demo masjids */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-muted-foreground">My demo masjids ({masjids.length}):</span>
            {masjids.map((m) => (
              <button key={m.id} onClick={() => setActiveId(m.id)}
                className={`rounded-full px-3 py-1.5 text-xs font-bold ${m.id === active.id ? "bg-primary text-primary-foreground" : "border border-primary/50 text-primary hover:bg-accent"}`}>
                🕌 {m.name}
              </button>
            ))}
            <button onClick={addDemoMasjid} className="flex items-center gap-1 rounded-full border border-dashed border-primary px-3 py-1.5 text-xs font-bold text-primary hover:bg-accent">
              <Plus size={13} /> Add another demo masjid
            </button>
          </div>

          {/* Demo masjid card */}
          <article className="overflow-hidden rounded-2xl border bg-card">
            {imageUrl ? (
              <img src={imageUrl} alt={active.name} className="h-40 w-full object-cover" />
            ) : (
              <div className="grid h-40 w-full place-items-center bg-gradient-to-br from-primary/70 via-primary/40 to-secondary text-6xl">🕌</div>
            )}
            <div className="p-5">
              <h4 className="flex flex-wrap items-center gap-2 font-display text-2xl">
                {active.name}
                <span className="rounded-full bg-destructive/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-destructive">Demo / Test</span>
                {signedIn && <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-primary-foreground">🕌 {active.name} · Owner</span>}
              </h4>
              <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><MapPin size={12} /> {address}</p>
              <p className="mt-2 text-sm text-muted-foreground">{description}</p>
              <p className="mt-1 text-xs text-muted-foreground">Contact: {contact}</p>
              {videoUrl && (
                <p className="mt-2 flex items-center gap-1 text-xs font-semibold text-primary"><PlayCircle size={14} /> Video: {videoUrl}</p>
              )}
              <div className="mt-3 grid grid-cols-5 gap-1 text-center">
                {Object.entries(iqamah).map(([p, t]) => (
                  <div key={p} className="rounded-lg bg-secondary px-1 py-2">
                    <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{p}</p>
                    <p className="font-mono text-xs tabular-nums text-primary">{t}</p>
                  </div>
                ))}
              </div>
              <h5 className="mt-4 text-sm font-bold">Announcements & Events (demo)</h5>
              <ul className="mt-1 divide-y text-sm">
                {events.map((e, i) => (
                  <li key={i} className="flex items-center justify-between gap-2 py-2">
                    <span>{e.title}</span><span className="text-xs text-muted-foreground">{e.when}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 rounded-xl bg-secondary px-3 py-2 text-xs text-muted-foreground">
                🧭 Navigation help: this demo sits above the real masjid list. Try editing below, then refresh the page — demo turns off and everything resets. Real masjids below never change.
              </p>
            </div>
          </article>

          {/* Insert whatever / employee area */}
          <div className="rounded-2xl border bg-secondary/50 p-4">
            <h4 className="font-display text-lg">{signedIn ? "Demo employee area — insert whatever" : "Insert whatever (demo editor)"}</h4>
            <p className="mt-1 text-xs text-muted-foreground">Everything here is memory-only for this page load. Refresh, close, or reopen and it refreshes automatically.</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="text-xs text-muted-foreground">About<input value={description} onChange={(e) => setDescription(e.target.value)} className={inputCls} /></label>
              <label className="text-xs text-muted-foreground">Address<input value={address} onChange={(e) => setAddress(e.target.value)} className={inputCls} /></label>
              <label className="text-xs text-muted-foreground">Contact<input value={contact} onChange={(e) => setContact(e.target.value)} className={inputCls} /></label>
              <label className="text-xs text-muted-foreground">Picture URL<input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="https://…/photo.jpg" className={inputCls} /></label>
              <label className="text-xs text-muted-foreground">Video URL<input value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="https://youtube.com/watch?v=…" className={inputCls} /></label>
            </div>
            <p className="mt-4 text-xs font-semibold text-primary">Edit iqamah times</p>
            <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-5">
              {Object.keys(iqamah).map((p) => (
                <label key={p} className="text-xs text-muted-foreground">{p}
                  <input value={iqamah[p]} onChange={(e) => setIqamah((prev) => ({ ...prev, [p]: e.target.value }))} className={`${inputCls} font-mono tabular-nums`} />
                </label>
              ))}
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
              <input value={newEvent} onChange={(e) => setNewEvent(e.target.value)} placeholder="New announcement / event — insert whatever" className={inputCls} />
              <input value={newWhen} onChange={(e) => setNewWhen(e.target.value)} placeholder="When" className={inputCls} />
              <button onClick={addEvent} className="mt-1 flex items-center justify-center gap-1 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground">
                <Plus size={15} /> Add
              </button>
            </div>
            {msg && <p role="status" className="mt-3 text-sm text-primary">{msg}</p>}
          </div>
        </div>
      )}
    </section>
  );
}
