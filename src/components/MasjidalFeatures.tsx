import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, Compass, Plane, BellRing, BookOpen, Table2 } from "lucide-react";
import { PRAYERS, type DayData, type Prayer } from "@/lib/athan";
import type { Masjid } from "@/components/MasjidTab";
import { showAppNotification } from "@/lib/notifications";
import { Locked } from "@/components/PremiumCard";
import { hasPro, type Tier } from "@/lib/plans";

const DAILY = [
  { kind: "Quran verse", text: "So remember Me; I will remember you. Be grateful to Me and do not deny Me.", source: "Quran 2:152" },
  { kind: "Quran verse", text: "Indeed, with hardship comes ease.", source: "Quran 94:6" },
  { kind: "Quran verse", text: "Verily, in the remembrance of Allah do hearts find rest.", source: "Quran 13:28" },
  { kind: "Dua", text: "My Lord, increase me in knowledge.", source: "Quran 20:114" },
  { kind: "Hadith", text: "Actions are but by intentions, and every person shall have only that which he intended.", source: "Sahih al-Bukhari 1" },
  { kind: "Quran verse", text: "Call upon Me; I will respond to you.", source: "Quran 40:60" },
  { kind: "Quran verse", text: "If you are grateful, I will surely increase you in favor.", source: "Quran 14:7" },
];

function hijriOf(d: Date): string {
  try {
    return new Intl.DateTimeFormat("en-u-ca-islamic", { day: "numeric", month: "long", year: "numeric" }).format(d);
  } catch { return ""; }
}

function qiblaBearing(lat: number, lng: number): number {
  const kaabaLat = (21.4225 * Math.PI) / 180;
  const kaabaLng = (39.8262 * Math.PI) / 180;
  const phi = (lat * Math.PI) / 180;
  const dLng = kaabaLng - (lng * Math.PI) / 180;
  const y = Math.sin(dLng);
  const x = Math.cos(phi) * Math.tan(kaabaLat) - Math.sin(phi) * Math.cos(dLng);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

export function MasjidalFeatures({ prayerMonth, localMasjid, onTravelMode, tier = "free", onUpgrade }: {
  prayerMonth: DayData[];
  localMasjid: Masjid | null;
  onTravelMode?: (on: boolean) => void;
  tier?: Tier;
  onUpgrade?: () => void;
}) {
  const pro = hasPro(tier); // Monthly timetable is Masjid Pro.
  const [showTable, setShowTable] = useState(false);
  const [showHijri, setShowHijri] = useState(false);
  const [travel, setTravel] = useState(false);
  const [bearing, setBearing] = useState<number | null>(null);
  const [heading, setHeading] = useState<number | null>(null);
  const [qiblaMsg, setQiblaMsg] = useState("");
  const [iqamahMins, setIqamahMins] = useState<Partial<Record<Prayer, number>>>({});
  const fired = useRef(new Set<string>());

  const daily = DAILY[Math.floor(Date.now() / 86400000) % DAILY.length]!;
  const hijriDays = useMemo(() => Array.from({ length: 30 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() + i);
    return { greg: d.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" }), hijri: hijriOf(d) };
  }), []);

  useEffect(() => {
    setTravel(localStorage.getItem("travelMode") === "1");
    try { setIqamahMins(JSON.parse(localStorage.getItem("iqamahReminders") ?? "{}")); } catch { /* ignore */ }
  }, []);

  // Iqamah reminders: fire while the app is open (browser limit, stated in UI).
  useEffect(() => {
    if (!localMasjid) return;
    const id = setInterval(() => {
      const now = new Date();
      for (const p of PRAYERS) {
        const mins = iqamahMins[p] ?? 0;
        const t = localMasjid.iqamah[p];
        if (!mins || !t || !/^\d{1,2}:\d{2}/.test(t)) continue;
        const [h, m] = t.split(":").map(Number);
        const at = new Date(now); at.setHours(h ?? 0, m ?? 0, 0, 0);
        const diff = at.getTime() - now.getTime();
        const key = `${p}-${at.toDateString()}-${mins}`;
        if (diff <= mins * 60000 && diff > mins * 60000 - 60000 && !fired.current.has(key)) {
          fired.current.add(key);
          void showAppNotification(`${p} iqamah in ${mins} minutes`, `${localMasjid.name} · Iqamah ${t}. Head to the masjid.`);
          navigator.vibrate?.([200, 100, 200]);
        }
      }
    }, 20000);
    return () => clearInterval(id);
  }, [localMasjid, iqamahMins]);

  const findQibla = async () => {
    setQiblaMsg("Finding your location…");
    // iOS needs a permission tap for compass heading.
    const doe = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
    if (typeof doe.requestPermission === "function") { try { await doe.requestPermission(); } catch { /* ignore */ } }
    window.addEventListener("deviceorientation", (e) => {
      const ev = e as DeviceOrientationEvent & { webkitCompassHeading?: number };
      if (typeof ev.webkitCompassHeading === "number") setHeading(ev.webkitCompassHeading);
      else if (e.alpha != null) setHeading((360 - e.alpha) % 360);
    });
    if (!navigator.geolocation) { setQiblaMsg("Location is not available on this device."); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => { setBearing(qiblaBearing(p.coords.latitude, p.coords.longitude)); setQiblaMsg(""); },
      () => setQiblaMsg("Location was blocked. Allow location, then tap again — or face the bearing shown by a compass app."),
    );
  };

  const setMins = (p: Prayer, mins: number) => {
    const next = { ...iqamahMins, [p]: mins };
    setIqamahMins(next);
    localStorage.setItem("iqamahReminders", JSON.stringify(next));
    if (mins > 0 && "Notification" in window && Notification.permission === "default") void Notification.requestPermission();
  };

  const toggleTravel = (on: boolean) => {
    setTravel(on);
    localStorage.setItem("travelMode", on ? "1" : "0");
    onTravelMode?.(on);
  };

  const needle = bearing == null ? 0 : bearing - (heading ?? 0);

  return (
    <div className="flex flex-col gap-5">
      <section className="rounded-2xl border bg-card p-5">
        <h3 className="flex items-center gap-2 font-display text-xl"><BookOpen size={18} className="text-primary" /> Daily {daily.kind}</h3>
        <p className="mt-2 text-sm leading-relaxed">“{daily.text}”</p>
        <p className="mt-1 text-xs font-semibold text-primary">{daily.source}</p>
        <p className="mt-3 text-sm"><span className="font-semibold text-primary">Hijri date:</span> {hijriOf(new Date())}</p>
        <button onClick={() => setShowHijri((v) => !v)} className="mt-2 flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold text-primary hover:bg-accent">
          <CalendarDays size={16} /> {showHijri ? "Hide" : "Show"} Hijri calendar (next 30 days)
        </button>
        {showHijri && (
          <ul className="mt-3 max-h-64 divide-y overflow-y-auto text-sm">
            {hijriDays.map((d, i) => (
              <li key={i} className={`flex justify-between py-2 ${i === 0 ? "font-bold text-primary" : ""}`}>
                <span>{d.greg}{i === 0 ? " · Today" : ""}</span><span>{d.hijri}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-2xl border bg-card p-5 text-center">
        <h3 className="flex items-center justify-center gap-2 font-display text-xl"><Compass size={18} className="text-primary" /> Qibla Compass</h3>
        <div className="relative mx-auto mt-4 grid h-44 w-44 place-items-center rounded-full border-4 border-primary/40 bg-secondary">
          <span className="absolute top-2 text-xs font-bold text-muted-foreground">N</span>
          <span className="text-4xl" style={{ transform: `rotate(${needle}deg)`, transition: "transform .3s" }}>🧭</span>
          <span className="absolute bottom-2 text-2xl">🕋</span>
        </div>
        {bearing != null
          ? <p className="mt-3 text-sm">Qibla is <b className="text-primary">{Math.round(bearing)}°</b> from North{heading != null ? " — turn until the needle points up" : " — use a compass and face that bearing"}.</p>
          : <p className="mt-3 text-sm text-muted-foreground">Tap below and allow location to calculate your Qibla direction to the Kaaba.</p>}
        {qiblaMsg && <p role="status" className="mt-2 text-xs text-muted-foreground">{qiblaMsg}</p>}
        <button onClick={() => void findQibla()} className="mt-3 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground">Find Qibla direction</button>
      </section>

      <section className="rounded-2xl border bg-card p-5">
        <h3 className="flex items-center gap-2 font-display text-xl"><BellRing size={18} className="text-primary" /> Iqamah Reminders</h3>
        {localMasjid ? (
          <>
            <p className="mt-1 text-xs text-muted-foreground">Remind me before iqamah at <b>{localMasjid.name}</b>. Works while the app is open; keep alerts enabled.</p>
            <ul className="mt-3 space-y-2">
              {PRAYERS.map((p) => (
                <li key={p} className="flex items-center justify-between gap-2 text-sm">
                  <span>{p} <span className="text-xs text-muted-foreground">iqamah {localMasjid.iqamah[p] ?? "—"}</span></span>
                  <select aria-label={`${p} iqamah reminder`} value={iqamahMins[p] ?? 0} onChange={(e) => setMins(p, Number(e.target.value))}
                    className="rounded-lg border bg-background px-2 py-1 text-sm">
                    <option value={0}>Off</option>
                    {[5, 10, 15, 20, 30].map((m) => <option key={m} value={m}>{m} min before</option>)}
                  </select>
                </li>
              ))}
            </ul>
          </>
        ) : <p className="mt-2 text-sm text-muted-foreground">Set a favorite/local masjid in the Masjid tab first, then choose minutes-before reminders here.</p>}
      </section>

      <section className="rounded-2xl border bg-card p-5">
        <h3 className="flex items-center gap-2 font-display text-xl"><Table2 size={18} className="text-primary" /> Monthly Prayer Timetable{pro ? "" : " — 🔒 Masjid Pro"}</h3>
        {!pro && <div className="mt-3"><Locked need="Masjid Pro" feature="Monthly prayer timetable" onUpgrade={onUpgrade} /></div>}
        <button onClick={() => (pro ? setShowTable((v) => !v) : onUpgrade?.())} disabled={prayerMonth.length === 0}
          className="mt-2 rounded-xl border px-3 py-2 text-sm font-semibold text-primary hover:bg-accent disabled:opacity-50">
          {showTable ? "Hide" : "Show"} this month's timetable
        </button>
        {pro && showTable && (
          <div className="mt-3 max-h-80 overflow-auto">
            <table className="w-full text-left text-xs tabular-nums">
              <thead><tr className="text-muted-foreground"><th className="py-1 pr-2">Day</th>{PRAYERS.map((p) => <th key={p} className="py-1 pr-2">{p}</th>)}<th className="py-1">Hijri</th></tr></thead>
              <tbody>
                {prayerMonth.map((d, i) => (
                  <tr key={i} className={`border-t ${i === new Date().getDate() - 1 ? "font-bold text-primary" : ""}`}>
                    <td className="py-1 pr-2">{i + 1}</td>
                    {PRAYERS.map((p) => <td key={p} className="py-1 pr-2">{d.timings[p]}</td>)}
                    <td className="py-1">{d.hijri}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-2xl border bg-card p-5">
        <h3 className="flex items-center gap-2 font-display text-xl"><Plane size={18} className="text-primary" /> Travel Mode</h3>
        <label className="mt-2 flex items-center justify-between gap-3 text-sm">
          <span>Update prayer times from my current location while traveling</span>
          <input type="checkbox" checked={travel} onChange={(e) => toggleTravel(e.target.checked)} className="h-5 w-5 shrink-0 accent-primary" />
        </label>
        <p className="mt-2 text-xs text-muted-foreground">
          {travel ? "Travel mode on: prayer times refresh from your device location. Iqamah reminders still use your favorite masjid — check local masjid times where you land." : "Off: prayer times use the location from when the app loaded."}
        </p>
      </section>
    </div>
  );
}
