import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
type Reminder = { mins: number; msg: string };
import { BookOpen, Clock, Settings, Bell, RotateCcw, AlarmClock, Plus, Trash2, LayoutGrid, X, Minus, Landmark, PlayCircle, ListChecks, Tag } from "lucide-react";
import {
  MUAZZINS, PRAYERS, SHORT_ATHAN_SECONDS, applyOffsets, loadMonth, nextPrayer, playBeeps,
  type Alarm, type AthanLength, type DayData, type MuazzinId, type Prayer,
} from "@/lib/athan";
import { QuranTab } from "@/components/QuranTab";
import { MoreTab } from "@/components/MoreTab";
import { MasjidTab, getLocalMasjid, type Masjid } from "@/components/MasjidTab";
import { Splash } from "@/components/Splash";
import { PremiumCard, PricingPlans } from "@/components/PremiumCard";
import { MasjidBadge } from "@/components/MasjidBadge";
import { ProfilePanel } from "@/components/ProfilePanel";
import { useTier } from "@/hooks/use-tier";
import logoAsset from "@/assets/imanfitness-logo.png.asset.json";
import { AppTour } from "@/components/AppTour";
import { BackgroundCenter } from "@/components/BackgroundCenter";
import { androidBridge, scheduleNativeAlerts, showAppNotification, type ScheduledAlert } from "@/lib/notifications";
import { Button } from "@/components/ui/button";
import { PushCenter } from "@/components/PushCenter";
import { ContactCard } from "@/components/ContactCard";
import { VideosTab } from "@/components/VideosTab";
import { MasjidalFeatures } from "@/components/MasjidalFeatures";
import { TrackerTab } from "@/components/TrackerTab";
import { InstallAppCard, InstallBanner } from "@/components/InstallApp";
import { ImanPadSignageCard } from "@/components/ImanPadSignageCard";
import { SalahTimings } from "@/components/SalahTimings";
import { NotificationBell, NotificationSettingsCard } from "@/components/NotificationBell";
import { DisclaimerButton } from "@/components/DisclaimerButton";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ImanFitness – Prayer Times, Athan & Quran App" },
      { name: "description", content: "Free Muslim app: accurate prayer times, Athan alerts, Quran recitation with 11 reciters, duas, hadiths, salah tracker and Hijri calendar." },
      { property: "og:title", content: "ImanFitness – Athan & Quran" },
      { property: "og:description", content: "Prayer times, Athan alerts, Quran streaming and Tasbih counter." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

const fmt = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
};

type Tab = "prayer" | "tracker" | "quran" | "masjid" | "pricing" | "videos" | "alarms" | "more" | "settings";
const NAV = [["prayer", "Prayer", Clock], ["tracker", "Tracker", ListChecks], ["quran", "Quran", BookOpen], ["masjid", "Masjid", Landmark], ["pricing", "Pricing", Tag], ["videos", "Videos", PlayCircle], ["alarms", "Alarms", AlarmClock], ["more", "More", LayoutGrid], ["settings", "Settings", Settings]] as const;


function Index() {
  const [tab, setTab] = useState<Tab>("prayer");
  const [tourReplay, setTourReplay] = useState(0);
  const [today, setToday] = useState<DayData | null>(null);
  const [prayerMonth, setPrayerMonth] = useState<DayData[]>([]);
  const [place, setPlace] = useState("Locating…");
  const [muazzin, setMuazzin] = useState<MuazzinId>("makkah");
  const [length, setLength] = useState<AthanLength>("long");
  const [alarms, setAlarms] = useState<Alarm[]>([]);
  const [newTime, setNewTime] = useState("05:00");
  const [newLabel, setNewLabel] = useState("");
  const [newSound, setNewSound] = useState<Alarm["sound"]>("beeps");
  const [enabled, setEnabled] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  const [playing, setPlaying] = useState<{ title: string; sub: string } | null>(null);
  const [count, setCount] = useState(0);
  const [pulse, setPulse] = useState(0);
  const [offsets, setOffsets] = useState<Partial<Record<Prayer, number>>>({});
  const [prayerOn, setPrayerOn] = useState<Partial<Record<Prayer, boolean>>>({});
  const [volume, setVolume] = useState(1);
  const [beepsOn, setBeepsOn] = useState(true);
  const [localMasjid, setLocalMasjid] = useState<Masjid | null>(null);
  const [calcMethod, setCalcMethod] = useState(5);
  const [asrSchool, setAsrSchool] = useState(0);
  const coordsRef = useRef<{ lat: number; lng: number } | null>(null);
  const { user, tier, refresh: refreshTier } = useTier();
  const [reminders, setReminders] = useState<Partial<Record<Prayer, Reminder>>>({});
  const [inviteMsg, setInviteMsg] = useState("");
  useEffect(() => {
    try {
      const q = new URLSearchParams(window.location.search);
      const family = q.get("family");
      const invite = q.get("invite");
      if (family) {
        localStorage.setItem("pendingFamilyCode", family.toUpperCase());
        setInviteMsg(`Family invite: code ${family.toUpperCase()} is ready in Tracker → Family circle. Sign in, then tap Join.`);
        setTab("tracker");
      } else if (invite === "masjid") {
        setInviteMsg("Masjid invite: create your masjid free below — iqamah and announcements free. ImanPad Signage is now a separate app.");
        setTab("masjid");
      } else if (invite === "challenge" || invite === "family") {
        setInviteMsg("Tracker challenge invite: check off today's prayers and start your streak — all free.");
        setTab("tracker");
      } else if (invite === "tester") {
        setInviteMsg("Play tester invite: reply to the person who sent this with your Play Store Gmail to join closed testing.");
      } else if (invite) {
        setInviteMsg("Welcome to ImanFitness — prayer times, Athan, Quran and tracker free; masjid Pro/Plus plans in Pricing.");
      }
    } catch { /* ignore */ }
  }, []);
  useEffect(() => { setLocalMasjid(getLocalMasjid()); }, []);
  const ctxRef = useRef<AudioContext | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const beepLoop = useRef<ReturnType<typeof setInterval> | null>(null);
  const shortTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fired = useRef(new Set<string>());

  useEffect(() => {
    const saved = localStorage.getItem("muazzin") as MuazzinId | null;
    if (saved && MUAZZINS.some((m) => m.id === saved)) setMuazzin(saved);
    if (localStorage.getItem("athanLength") === "short") setLength("short");
    try { setAlarms(JSON.parse(localStorage.getItem("alarms") ?? "[]")); } catch { /* ignore */ }
    setCount(Number(localStorage.getItem("tasbih") ?? 0));
    try { setOffsets(JSON.parse(localStorage.getItem("offsets") ?? "{}")); } catch { /* ignore */ }
    try { setPrayerOn(JSON.parse(localStorage.getItem("prayerOn") ?? "{}")); } catch { /* ignore */ }
    setVolume(Number(localStorage.getItem("athanVolume") ?? 1));
    setBeepsOn(localStorage.getItem("beepsOn") !== "false");
    try { setReminders(JSON.parse(localStorage.getItem("reminders") ?? "{}")); } catch { /* ignore */ }
    const storedMethod = Number(localStorage.getItem("calcMethod") ?? 5);
    const storedSchool = Number(localStorage.getItem("asrSchool") ?? 0);
    if (Number.isFinite(storedMethod)) setCalcMethod(storedMethod);
    if (storedSchool === 1) setAsrSchool(1);
    const load = (lat: number, lng: number, label: string) => {
      coordsRef.current = { lat, lng };
      return loadMonth(lat, lng, Number.isFinite(storedMethod) ? storedMethod : 5, storedSchool === 1 ? 1 : 0)
        .then((days) => { setPrayerMonth(days); setToday(days[new Date().getDate() - 1] ?? null); setPlace(label); })
        .catch(() => setPlace("Could not load prayer times"));
    };
    if (navigator.geolocation)
      navigator.geolocation.getCurrentPosition(
        (p) => load(p.coords.latitude, p.coords.longitude, "Your location"),
        () => load(30.0444, 31.2357, "Cairo, Egypt (default)"),
      );
    else load(30.0444, 31.2357, "Cairo, Egypt (default)");
    const id = setInterval(() => setNow(new Date()), 250);
    return () => clearInterval(id);
  }, []);

  const saveAlarms = (a: Alarm[]) => { setAlarms(a); localStorage.setItem("alarms", JSON.stringify(a)); };

  const handleTravelMode = (on: boolean) => {
    if (!on) { setPlace("Travel mode off"); return; }
    if (!navigator.geolocation) { setPlace("Travel mode: location unavailable"); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => {
        coordsRef.current = { lat: p.coords.latitude, lng: p.coords.longitude };
        loadMonth(p.coords.latitude, p.coords.longitude, calcMethod, asrSchool)
          .then((days) => { setPrayerMonth(days); setToday(days[new Date().getDate() - 1] ?? null); setPlace("Travel mode · your current location"); })
          .catch(() => setPlace("Travel mode: could not load prayer times"));
      },
      () => setPlace("Travel mode: location blocked"),
    );
  };

  const handleMethodChange = (method: number, school: number) => {
    setCalcMethod(method);
    setAsrSchool(school);
    localStorage.setItem("calcMethod", String(method));
    localStorage.setItem("asrSchool", String(school));
    const c = coordsRef.current;
    if (!c) return;
    loadMonth(c.lat, c.lng, method, school)
      .then((days) => { setPrayerMonth(days); setToday(days[new Date().getDate() - 1] ?? null); })
      .catch(() => setPlace("Could not reload prayer times with that method"));
  };

  const notify = (title: string, body: string) => {
    void showAppNotification(title, body, title);
  };

  const stop = () => {
    audioRef.current?.pause();
    if (beepLoop.current) clearInterval(beepLoop.current);
    if (shortTimer.current) clearTimeout(shortTimer.current);
    beepLoop.current = null;
    setPlaying(null);
  };

  const startAthan = (name: string, title = `Time for ${name}`) => {
    stop();
    const a = new Audio(MUAZZINS.find((m) => m.id === muazzin)!.url);
    audioRef.current = a;
    a.volume = volume;
    a.play().catch(() => {});
    a.onended = () => setPlaying(null);
    if (length === "short") shortTimer.current = setTimeout(stop, SHORT_ATHAN_SECONDS * 1000);
    setPlaying({ title, sub: `${length === "short" ? "Short" : "Full"} Athan playing…` });
    notify(title, "Athan is playing…");
  };

  const ringAlarm = (al: Alarm) => {
    const title = al.label || `Alarm ${al.time}`;
    if (al.sound === "athan") return startAthan(title, title);
    stop();
    const ring = () => ctxRef.current && playBeeps(ctxRef.current);
    ring();
    beepLoop.current = setInterval(ring, 2500);
    setPlaying({ title, sub: `Alarm · ${al.time}` });
    notify(title, "Alarm ringing");
  };

  const times = today ? applyOffsets(today.timings, offsets) : null;
  const next = times && now ? nextPrayer(times, now) : null;
  const remaining = next && now ? next.at.getTime() - now.getTime() : 0;
  const progress = next ? 1 - remaining / (next.at.getTime() - next.prev.getTime()) : 0;

  useEffect(() => {
    if (!next || !enabled || prayerOn[next.name] === false) return;
    const key = `${next.name}-${next.at.getTime()}`;
    if (!ctxRef.current) {
      if (remaining <= 1000 && !fired.current.has(key + "a")) { fired.current.add(key + "a"); notify(`Time for ${next.name}`, "It's time to pray."); }
      return;
    }
    if (beepsOn && remaining <= 10000 && remaining > 8000 && !fired.current.has(key + "b")) {
      fired.current.add(key + "b");
      playBeeps(ctxRef.current);
    }
    if (remaining <= 1000 && !fired.current.has(key + "a")) {
      fired.current.add(key + "a");
      setTimeout(() => startAthan(next.name), Math.max(0, remaining));
    }
  });

  useEffect(() => {
    if (!next || !enabled) return;
    const r = reminders[next.name];
    if (!r || r.mins <= 0) return;
    const key = `rem-${next.name}-${next.at.getTime()}`;
    if (remaining <= r.mins * 60000 && remaining > r.mins * 60000 - 60000 && !fired.current.has(key)) {
      fired.current.add(key);
      notify(`${next.name} in ${r.mins} minutes`, r.msg || `Get ready for ${next.name}.`);
      navigator.vibrate?.([200, 100, 200]);
    }
  });

  useEffect(() => {
    if (!now || !enabled) return;
    const hm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    for (const al of alarms) {
      const key = `alarm-${al.id}-${now.toDateString()}-${hm}`;
      if (al.on && al.time === hm && !fired.current.has(key)) {
        fired.current.add(key);
        ringAlarm(al);
      }
    }
  });

  // Native Android: schedule the next days of prayer + alarm alerts with
  // AlarmManager so they arrive even when the app is fully closed.
  // (Before this, alerts only fired from timers while the app stayed open.)
  useEffect(() => {
    if (!androidBridge()) return;
    // Schedule user alarms even if the prayer-times API failed to load;
    // previously a failed load meant NOTHING was handed to Android.
    const alerts: ScheduledAlert[] = [];
    const startDay = new Date().getDate() - 1;
    for (let d = startDay; d < Math.min(prayerMonth.length, startDay + 7); d++) {
      const day = prayerMonth[d]; if (!day) continue;
      const t = applyOffsets(day.timings, offsets);
      for (const name of PRAYERS) {
        if (prayerOn[name] === false) continue;
        const [h, m] = t[name].split(":").map(Number);
        const at = new Date(); at.setDate(d + 1); at.setHours(h ?? 0, m ?? 0, 0, 0);
        if (at.getTime() > Date.now() + 30000)
          alerts.push({ id: 1000 + d * 10 + PRAYERS.indexOf(name), at: at.getTime(), title: `Time for ${name}`, body: "It's time to pray. Open ImanFitness for the Athan." });
        const r = reminders[name];
        if (r && r.mins > 0) {
          const rat = at.getTime() - r.mins * 60000;
          if (rat > Date.now() + 30000)
            alerts.push({ id: 2000 + d * 10 + PRAYERS.indexOf(name), at: rat, title: `${name} in ${r.mins} minutes`, body: r.msg || `Get ready for ${name}.` });
        }
      }
    }
    alarms.filter((a) => a.on).forEach((a, i) => {
      const [h, m] = a.time.split(":").map(Number);
      const at = new Date(); at.setHours(h ?? 0, m ?? 0, 0, 0);
      if (at.getTime() <= Date.now()) at.setDate(at.getDate() + 1);
      alerts.push({ id: 3000 + i, at: at.getTime(), title: a.label || `Alarm ${a.time}`, body: "ImanFitness alarm" });
    });
    if (alerts.length) scheduleNativeAlerts(alerts);
  }, [prayerMonth, offsets, prayerOn, reminders, alarms, enabled]);

  const enable = async () => {
    ctxRef.current ??= new AudioContext();
    await ctxRef.current.resume();
    const bridge = androidBridge();
    if (bridge) { try { bridge.requestNotificationPermission?.(); bridge.requestExactAlarm?.(); } catch { /* ignore */ } }
    else if ("Notification" in window && Notification.permission === "default") await Notification.requestPermission();
    localStorage.setItem("alertsAllowed", "1");
    setEnabled(true);
  };
  // Asked once: remember the choice and silently re-unlock sound on the first tap of later visits.
  useEffect(() => {
    if (localStorage.getItem("alertsAllowed") !== "1") return;
    ctxRef.current ??= new AudioContext();
    setEnabled(true);
    const wake = () => { void ctxRef.current?.resume(); };
    wake();
    const evs = ["pointerdown", "keydown", "touchstart"] as const;
    evs.forEach((e) => window.addEventListener(e, wake, { passive: true }));
    document.addEventListener("visibilitychange", wake);
    return () => { evs.forEach((e) => window.removeEventListener(e, wake)); document.removeEventListener("visibilitychange", wake); };
  }, []);
  const [theme, setTheme] = useState("emerald");
  useEffect(() => { const t = localStorage.getItem("theme"); if (t) setTheme(t); }, []);
  useEffect(() => { document.documentElement.dataset["theme"] = theme; document.documentElement.dataset["page"] = tab; }, [theme, tab]);
  const pickTheme = (t: string) => { setTheme(t); localStorage.setItem("theme", t); };
  const test = () => {
    if (!ctxRef.current) return;
    playBeeps(ctxRef.current);
    setTimeout(() => startAthan("Test"), 1500);
  };
  const tap = () => {
    const c = count + 1;
    setCount(c); setPulse((p) => p + 1);
    localStorage.setItem("tasbih", String(c));
    navigator.vibrate?.(15);
  };

  const R = 110, C = 2 * Math.PI * R;

  const EnableCard = !enabled && (
    <section className="rounded-2xl border border-primary/40 bg-secondary p-5">
      <h2 className="flex items-center gap-2 font-display text-2xl"><Bell size={20} className="text-primary" /> Enable Audio & Background Alerts</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Your browser must unlock sound before it can play the warning beeps and the Athan. Keep the app open (a background tab is fine) for alerts to play on time.
      </p>
      <button onClick={enable} className="mt-4 w-full rounded-xl bg-primary py-3 font-semibold text-primary-foreground hover:opacity-90">
        Enable Audio & Background Alerts
      </button>
    </section>
  );

  return (
    <div className="mx-auto min-h-screen max-w-md px-4 pb-28 pt-8 lg:ml-60 lg:max-w-6xl lg:px-10 lg:pb-16">
      <header className="mb-6 flex flex-col items-center gap-2 text-center">
        <img src={logoAsset.url} alt="ImanFitness logo" className="h-16 w-16 rounded-2xl object-cover shadow-md shadow-primary/20" />
        <p className="font-display text-4xl text-primary">ImanFitness (إيمان)</p>
        <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
          {{ prayer: "Prayer Times", tracker: "Iman Tracker", quran: "Quran Player", masjid: "Masjid Connect", pricing: "Masjid Pricing", videos: "Videos", alarms: "Alarms", more: "Hadith & Duas", settings: "Settings" }[tab]}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {user && <span className="text-sm font-semibold">{user.user_metadata?.full_name || user.email}</span>}
          <MasjidBadge userId={user?.id} />
          <span className="rounded-full border border-primary/50 px-2.5 py-1 text-[11px] font-bold text-primary">Everything Free</span>
          <button onClick={() => setTab("settings")} className="rounded-full bg-primary px-3 py-1 text-[11px] font-bold text-primary-foreground">👤 My Profile</button>
          <button onClick={() => setTourReplay((n) => n + 1)} className="rounded-full border border-primary/50 px-3 py-1 text-[11px] font-bold text-primary">🧭 Tour</button>
          <DisclaimerButton />
          <NotificationBell />
        </div>
      </header>

      {inviteMsg && (
        <div className="mb-5 flex items-start gap-2 rounded-2xl border border-primary/50 bg-secondary p-4 text-sm">
          <span className="flex-1">💌 {inviteMsg}</span>
          <button aria-label="Dismiss invite" onClick={() => setInviteMsg("")} className="text-muted-foreground"><X size={16} /></button>
        </div>
      )}
      <PushCenter userId={user?.id} days={prayerMonth} preferences={{ offsets, prayerOn, reminders }} visible={tab === "settings"} />

      <InstallBanner />
      {tab === "prayer" && (
        <div className="flex flex-col gap-5">
          <button onClick={() => setTab("masjid")} className="rounded-2xl border border-primary/50 bg-secondary p-4 text-left">
            <span className="block font-display text-lg text-primary">🕌 Create Your Masjid — Free</span>
            <span className="block text-xs text-muted-foreground">Everything is free: masjid adding, Quran recitations powered by Al-Quran Al Ghani, Mic Mode, notifications & more.</span>
          </button>
          <ImanPadSignageCard />
          <div className="text-center text-sm">
            <p>{now?.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
            <p className="font-display text-lg text-primary">{today?.hijri ?? "…"}</p>
            <p className="text-xs text-muted-foreground">{place}</p>
          </div>

          <div data-tour="home-prayer" className="relative mx-auto grid h-64 w-64 place-items-center">
            <svg className="absolute inset-0 -rotate-90" viewBox="0 0 256 256">
              <circle cx="128" cy="128" r={R} fill="none" stroke="var(--color-secondary)" strokeWidth="10" />
              <circle cx="128" cy="128" r={R} fill="none" stroke="var(--color-primary)" strokeWidth="10" strokeLinecap="round"
                strokeDasharray={C} strokeDashoffset={C * (1 - Math.min(1, Math.max(0, progress)))} />
            </svg>
            <div className="text-center">
              <p className="text-xs uppercase tracking-widest text-muted-foreground">Next</p>
              <p className="font-display text-3xl text-primary">{next?.name ?? "—"}</p>
              <p className="font-mono text-3xl tabular-nums">{next ? fmt(remaining) : "--:--:--"}</p>
            </div>
          </div>

          {EnableCard}

          {prayerMonth.length > 0 ? (
            <SalahTimings
              month={prayerMonth}
              offsets={offsets}
              localMasjid={localMasjid}
              now={now}
              place={place}
              method={calcMethod}
              school={asrSchool}
              onMethodChange={handleMethodChange}
              onConnectMasjid={() => setTab("masjid")}
              onOpenSettings={() => setTab("settings")}
            />
          ) : (
            <div className="rounded-2xl border bg-card p-6 text-center text-sm text-muted-foreground">
              Loading Salah timings…
            </div>
          )}

          <section data-tour="tasbih" className="rounded-2xl border bg-card p-5 text-center">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl">Tasbih</h3>
              <button onClick={() => { setCount(0); localStorage.setItem("tasbih", "0"); }}
                className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary"><RotateCcw size={14} /> Reset</button>
            </div>
            <button key={pulse} onClick={tap}
              className="glow mx-auto mt-4 grid h-40 w-40 animate-scale-in place-items-center rounded-full border-4 border-primary bg-secondary active:scale-95">
              <span className="font-mono text-5xl tabular-nums text-primary">{count}</span>
            </button>
            <p className="mt-3 text-xs text-muted-foreground">Tap to count</p>
          </section>
          <MasjidalFeatures prayerMonth={prayerMonth} localMasjid={localMasjid} onTravelMode={handleTravelMode} tier={tier} onUpgrade={() => setTab("pricing")} />
        </div>
      )}

      {tab === "quran" && <QuranTab tier={tier} />}

      {tab === "settings" && (
        <div className="flex flex-col gap-5">
          <InstallAppCard />
          <ProfilePanel user={user} onGoSettings={() => setTab("settings")} />
          <div data-tour="notifications"><BackgroundCenter onEnable={enable} /></div>
          <NotificationSettingsCard />
          <Button variant="outline" className="justify-start gap-2" onClick={() => setTourReplay((n) => n + 1)}><BookOpen size={18} /> Replay tour 🧭</Button>
          <Button variant="outline" className="justify-start gap-2" onClick={() => { const d = { title: "ImanFitness", text: "Prayer times, Athan & Quran — ImanFitness", url: "https://islam-app-md.lovable.app" }; if (navigator.share) void navigator.share(d).catch(() => {}); else void navigator.clipboard.writeText(d.url); }}>Share ImanFitness with friends</Button>
          <div className="grid grid-cols-4 gap-2">
            {([["WhatsApp", "https://wa.me/?text="], ["SMS", "sms:?&body="], ["Email", "mailto:?subject=ImanFitness&body="], ["X", "https://x.com/intent/post?text="]] as const).map(([label, base]) => (
              <a key={label} href={base + encodeURIComponent(`Assalamu alaikum! Try ImanFitness — prayer times, Athan & Quran: https://islam-app-md.lovable.app/?utm_source=${label.toLowerCase()}&utm_medium=social`)} target="_blank" rel="noopener noreferrer"
                className="rounded-xl border p-2 text-center text-xs hover:border-primary">{label}</a>
            ))}
          </div>
          <PremiumCard user={user} tier={tier} refresh={refreshTier} onOpenPricing={() => setTab("pricing")} />
          <ContactCard />
          {EnableCard || <p className="text-center text-sm text-primary">✓ Audio & alerts enabled</p>}
          <section className="rounded-2xl border bg-card p-5">
            <h2 className="font-display text-2xl text-primary">Theme</h2>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {([["emerald", "Emerald & Gold"], ["midnight", "Midnight Blue"], ["desert", "Desert Dawn"], ["aurora", "Aurora 2027"], ["rose", "Rose Madinah"], ["night", "Laylat Night"]] as const).map(([id, label]) => (
                <button key={id} onClick={() => pickTheme(id)} aria-pressed={theme === id}
                  className={`rounded-xl border p-3 text-sm ${theme === id ? "border-primary bg-accent font-semibold text-primary" : ""}`}>{label}</button>
              ))}
            </div>
          </section>
          <section className="rounded-2xl border bg-card p-5">
            <h2 className="font-display text-2xl">Muazzin</h2>
            <div role="radiogroup" className="mt-3 flex flex-col gap-2">
              {MUAZZINS.map((m) => (
                <label key={m.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 ${muazzin === m.id ? "border-primary bg-accent" : ""}`}>
                  <input type="radio" name="muazzin" checked={muazzin === m.id} className="accent-primary"
                    onChange={() => { setMuazzin(m.id); localStorage.setItem("muazzin", m.id); }} />
                  <span className="text-sm">{m.label}</span>
                </label>
              ))}
            </div>
            <h3 className="mt-5 font-display text-xl">Athan length</h3>
            <div className="mt-2 grid grid-cols-2 gap-2 rounded-xl border p-1">
              {(["short", "long"] as const).map((l) => (
                <button key={l} onClick={() => { setLength(l); localStorage.setItem("athanLength", l); }}
                  className={`rounded-lg py-2 text-sm font-semibold ${length === l ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>
                  {l === "short" ? `Short (${SHORT_ATHAN_SECONDS}s)` : "Long (full)"}
                </button>
              ))}
            </div>
            <button disabled={!enabled} onClick={test} className="mt-4 w-full rounded-xl border py-2 text-sm hover:bg-accent disabled:opacity-40">
              Test beeps + Athan
            </button>
          </section>
          <section className="rounded-2xl border bg-card p-5">
            <h2 className="font-display text-2xl">Adjust Athan</h2>
            <label className="mt-3 block text-sm">Volume: {Math.round(volume * 100)}%
              <input type="range" min={0} max={1} step={0.05} value={volume} className="mt-1 w-full accent-primary"
                onChange={(e) => { const v = Number(e.target.value); setVolume(v); localStorage.setItem("athanVolume", String(v)); if (audioRef.current) audioRef.current.volume = v; }} />
            </label>
            <label className="mt-3 flex items-center justify-between text-sm">Warning beeps before Athan
              <input type="checkbox" checked={beepsOn} className="h-5 w-5 accent-primary"
                onChange={(e) => { setBeepsOn(e.target.checked); localStorage.setItem("beepsOn", String(e.target.checked)); }} />
            </label>
            <p className="mt-4 text-xs text-muted-foreground">Per prayer: turn the Athan on/off and shift the time in minutes.</p>
            <ul className="mt-2 divide-y">
              {PRAYERS.map((p) => {
                const o = offsets[p] ?? 0, on = prayerOn[p] !== false;
                const setO = (v: number) => { const n = { ...offsets, [p]: Math.max(-60, Math.min(60, v)) }; setOffsets(n); localStorage.setItem("offsets", JSON.stringify(n)); };
                return (
                  <li key={p} className="flex items-center gap-2 py-2">
                    <input type="checkbox" aria-label={`${p} Athan`} checked={on} className="h-5 w-5 accent-primary"
                      onChange={(e) => { const n = { ...prayerOn, [p]: e.target.checked }; setPrayerOn(n); localStorage.setItem("prayerOn", JSON.stringify(n)); }} />
                    <span className="flex-1 text-sm">{p} <span className="text-xs text-muted-foreground">{times?.[p]}</span></span>
                    <button aria-label={`${p} earlier`} onClick={() => setO(o - 1)} className="rounded-lg border p-1"><Minus size={14} /></button>
                    <span className="w-12 text-center font-mono text-sm tabular-nums">{o > 0 ? `+${o}` : o}m</span>
                    <button aria-label={`${p} later`} onClick={() => setO(o + 1)} className="rounded-lg border p-1"><Plus size={14} /></button>
                  </li>
                );
              })}
            </ul>
          </section>
          <section className="rounded-3xl border bg-card p-4">
            <h2 className="font-semibold">Personal Prayer Reminders</h2>
            <p className="mt-1 text-xs text-muted-foreground">Get a notification and a gentle vibration before each prayer, with your own message.</p>
            <ul className="mt-3 space-y-3">
              {PRAYERS.map((p) => {
                const r = reminders[p] ?? { mins: 0, msg: "" };
                const setR = (v: Partial<Reminder>) => { const n = { ...reminders, [p]: { ...r, ...v } }; setReminders(n); localStorage.setItem("reminders", JSON.stringify(n)); };
                return (
                  <li key={p} className="rounded-2xl border p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium">{p}</span>
                      <select aria-label={`${p} reminder`} value={r.mins} onChange={(e) => setR({ mins: Number(e.target.value) })}
                        className="rounded-lg border bg-background px-2 py-1 text-sm">
                        <option value={0}>Off</option>
                        {[5, 10, 15, 20, 30, 45, 60].map((m) => <option key={m} value={m}>{m} min before</option>)}
                      </select>
                    </div>
                    {r.mins > 0 && (
                      <input value={r.msg} maxLength={120} placeholder={`e.g. Make wudu for ${p} 🤲`}
                        onChange={(e) => setR({ msg: e.target.value })}
                        className="mt-2 w-full rounded-lg border bg-background px-3 py-2 text-sm" />
                    )}
                  </li>
                );
              })}
            </ul>
            <button onClick={() => notify("ImanFitness reminder test", "Your reminders are working, in shaa Allah.")}
              className="mt-3 w-full rounded-xl border py-2 text-sm">Send a test notification</button>
            {!enabled && <p className="mt-2 text-xs text-muted-foreground">Tap "Enable Audio & Background Alerts" once so reminders can reach you.</p>}
          </section>
          <p className="text-center text-xs text-muted-foreground">10 seconds before each prayer you'll hear 3 warning beeps, then the Athan.</p>
        </div>
      )}

      {tab === "tracker" && <TrackerTab userId={user?.id} userName={user?.user_metadata?.full_name || user?.email} />}
      {tab === "videos" && <VideosTab />}
      {tab === "more" && (<div className="flex flex-col gap-5"><MoreTab /></div>)}
      {tab === "masjid" && <MasjidTab onSetLocal={setLocalMasjid} canAdd tier={tier} onUpgrade={() => setTab("pricing")} />}
      {tab === "pricing" && (<div className="flex flex-col gap-5"><ImanPadSignageCard /><PricingPlans user={user} tier={tier} refresh={refreshTier} /></div>)}

      {tab === "alarms" && (
        <div className="flex flex-col gap-5">
          {EnableCard}
          <section className="rounded-2xl border bg-card p-5">
            <h2 className="font-display text-2xl">New alarm</h2>
            <div className="mt-3 flex flex-col gap-3">
              <input type="time" value={newTime} onChange={(e) => setNewTime(e.target.value)}
                className="rounded-xl border bg-secondary px-3 py-3 font-mono text-3xl tabular-nums" />
              <input placeholder="Label (e.g. Tahajjud)" value={newLabel} onChange={(e) => setNewLabel(e.target.value)}
                className="rounded-xl border bg-secondary px-3 py-2 text-sm" />
              <div className="grid grid-cols-2 gap-2 rounded-xl border p-1">
                {(["beeps", "athan"] as const).map((s) => (
                  <button key={s} onClick={() => setNewSound(s)}
                    className={`rounded-lg py-2 text-sm font-semibold ${newSound === s ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>
                    {s === "beeps" ? "Beeps" : "Athan"}
                  </button>
                ))}
              </div>
              <button onClick={() => { saveAlarms([...alarms, { id: crypto.randomUUID(), time: newTime, label: newLabel.trim(), on: true, sound: newSound }]); setNewLabel(""); }}
                className="flex items-center justify-center gap-2 rounded-xl bg-primary py-3 font-semibold text-primary-foreground">
                <Plus size={18} /> Add alarm
              </button>
            </div>
          </section>
          {alarms.length > 0 && (
            <ul className="divide-y rounded-2xl border bg-card">
              {[...alarms].sort((a, b) => a.time.localeCompare(b.time)).map((al) => (
                <li key={al.id} className="flex items-center gap-3 px-4 py-3">
                  <div className="flex-1">
                    <p className={`font-mono text-2xl tabular-nums ${al.on ? "text-primary" : "text-muted-foreground"}`}>{al.time}</p>
                    <p className="text-xs text-muted-foreground">{al.label || "Alarm"} · {al.sound === "athan" ? "Athan" : "Beeps"}</p>
                  </div>
                  <button onClick={() => saveAlarms(alarms.map((x) => x.id === al.id ? { ...x, on: !x.on } : x))}
                    className={`rounded-full border px-3 py-1 text-xs ${al.on ? "border-primary text-primary" : "text-muted-foreground"}`}>
                    {al.on ? "On" : "Off"}
                  </button>
                  <button aria-label="Delete alarm" onClick={() => saveAlarms(alarms.filter((x) => x.id !== al.id))}
                    className="text-muted-foreground hover:text-destructive"><Trash2 size={18} /></button>
                </li>
              ))}
            </ul>
          )}
          <p className="text-center text-xs text-muted-foreground">Alarms ring daily while the app is open.</p>
        </div>
      )}

      <p className="mt-10 text-center text-xs text-muted-foreground">
        Quran recitations powered by <a className="font-bold text-primary underline" href="https://al-quran-al-ghani.vercel.app" target="_blank" rel="noopener noreferrer">Al-Quran Al Ghani</a>
      </p>
      <p className="mt-2 text-center text-xs tracking-[0.25em] text-primary">( MADE BY AL-ISLAM MD )</p>
      <p className="mt-1 text-center text-xs font-bold text-primary">Made By Al-Islam MD</p>
      <div className="mt-3 flex justify-center"><DisclaimerButton /></div>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        Contact: <a className="font-semibold text-primary underline" href="mailto:al-islam-md@agentmail.to">al-islam-md@agentmail.to</a>
        {" · "}<a className="font-semibold text-primary underline" href="https://al-islam-md.netlify.app" target="_blank" rel="noopener noreferrer">al-islam-md.netlify.app</a>
        {" · "}<button type="button" onClick={() => setTab("settings")} className="font-semibold text-primary underline">All contact emails</button>
      </p>
      <Splash />
      <AppTour replay={tourReplay} onTabChange={setTab} />
      <nav aria-label="Computer" className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r bg-card/95 p-5 backdrop-blur lg:flex">
        <img src={logoAsset.url} alt="" className="h-14 w-14 rounded-2xl object-cover" />
        <p className="mt-3 font-display text-2xl text-primary">ImanFitness</p>
        {user && <p className="mt-1 truncate text-sm font-semibold">{user.user_metadata?.full_name || user.email}</p>}
        <div className="mt-2"><MasjidBadge userId={user?.id} /></div>
        <div className="mt-6 flex flex-col gap-1">
          {NAV.map(([id, label, Icon]) => (
            <button key={id} onClick={() => setTab(id)}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold ${tab === id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent"}`}>
              <Icon size={20} />{label}
            </button>
          ))}
        </div>
        <p className="mt-auto text-xs text-muted-foreground">Everything free · Quran powered by Al-Quran Al Ghani</p>
      </nav>
      <nav aria-label="Phone" className="fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 backdrop-blur lg:hidden">
        <div className="mx-auto grid max-w-md grid-cols-9">
          {NAV.map(([id, label, Icon]) => (
            <button key={id} onClick={() => setTab(id)}
              className={`flex flex-col items-center gap-1 py-3 text-xs ${tab === id ? "text-primary" : "text-muted-foreground"}`}>
              <Icon size={22} />{label}
            </button>
          ))}
        </div>
      </nav>


      {playing && (
        <div className="fixed inset-0 z-50 flex animate-fade-in flex-col items-center justify-center gap-6 bg-background/95 p-6 text-center backdrop-blur">
          <p className="font-display text-6xl text-primary">الله أكبر</p>
          <p className="font-display text-4xl">{playing.title}</p>
          <p className="text-lg text-muted-foreground">{playing.sub}</p>
          <button onClick={stop} className="glow rounded-full bg-primary px-10 py-5 text-xl font-bold text-primary-foreground">
            Dismiss / Stop
          </button>
        </div>
      )}
    </div>
  );
}
