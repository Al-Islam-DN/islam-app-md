import { useCallback, useEffect, useRef, useState } from "react";
import { Maximize, MonitorPlay, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { parseDonationMethods, type Masjid } from "@/components/MasjidTab";
import { DisplaySlides } from "@/components/DisplaySlides";
import { isImanPadClockModeEnabled, setImanPadClockMode } from "@/lib/imanpad-mode";

const PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;
export const IMANPAD_BACKGROUNDS = [
  { id: "emerald-masjid", label: "Emerald Masjid", style: { background: "radial-gradient(circle at 50% 0%, #0b6b4f 0%, #073f31 45%, #021f18 100%)", color: "#fff8e1" } },
  { id: "black-gold", label: "Black & Gold", style: { background: "radial-gradient(circle at 50% 0%, #3a2f12 0%, #111111 55%, #000000 100%)", color: "#ffe9a8" } },
  { id: "white-marble", label: "White Marble", style: { background: "linear-gradient(135deg,#ffffff 0%,#eef3f0 45%,#d9e6de 100%)", color: "#073f31" } },
  { id: "night-sky", label: "Night Sky", style: { background: "radial-gradient(circle at 80% 10%, #334155 0%, #0f172a 50%, #020617 100%)", color: "#e0f2fe" } },
  { id: "desert-dawn", label: "Desert Dawn", style: { background: "linear-gradient(180deg,#7c2d12 0%,#b45309 55%,#451a03 100%)", color: "#fff7ed" } },
  { id: "madinah-green", label: "Madinah Green", style: { background: "linear-gradient(160deg,#14532d 0%,#166534 50%,#052e16 100%)", color: "#ecfdf5" } },
] as const;
type BgId = typeof IMANPAD_BACKGROUNDS[number]["id"];
function savedBg(): BgId { try { const v = localStorage.getItem("imanpadBackground"); if (IMANPAD_BACKGROUNDS.some(b=>b.id===v)) return v as BgId; } catch {} return "emerald-masjid"; }
const DAILY = [
 {kind:"Quran", text:"Indeed, prayer has been decreed upon the believers at specified times.", source:"Quran 4:103"},
 {kind:"Quran", text:"So remember Me; I will remember you. Be grateful to Me and do not deny Me.", source:"Quran 2:152"},
 {kind:"Dua", text:"O Allah, help me to remember You, thank You, and worship You excellently.", source:"Daily dua"},
];

export function BigDisplayEntry({ onOpen }: { onOpen: () => void }) {
  const [on, setOn] = useState(isImanPadClockModeEnabled);
  const [bg, setBg] = useState<BgId>(savedBg);
  const toggle = (v:boolean) => { setOn(v); setImanPadClockMode(v); if(v) onOpen(); };
  return (
    <section aria-label="ImanPad/Clock Mode" className="rounded-2xl border border-primary/40 bg-primary/5 p-5">
      <h2 className="flex items-center gap-2 font-display text-2xl text-primary"><MonitorPlay size={22} /> ImanPad/Clock Mode</h2>
      <p className="mt-1 text-sm text-muted-foreground">Multiple displays for ImanPad / ImanClock / TV — swipe left and right: Salah Times, Masjid Image, Announcements, Image Announcements with Ayat & Dua of the Day, Donation Methods and Salah Time Changes. Employee changes live. The display only shows when ImanPad/Clock Mode is enabled.</p>
      <label className="mt-4 flex items-center justify-between rounded-xl border bg-card px-4 py-3 text-sm font-bold">Enable ImanPad/Clock Mode
        <input type="checkbox" checked={on} onChange={(e)=>toggle(e.target.checked)} className="h-6 w-6 accent-primary" aria-label="Enable ImanPad/Clock Mode" />
      </label>
      {!on && <p className="mt-3 rounded-xl border bg-card px-4 py-3 text-sm text-muted-foreground" role="status">Display is hidden. Turn on ImanPad/Clock Mode above to show the display.</p>}
      {on && (<>
      <p className="mt-4 text-xs font-bold uppercase tracking-widest text-muted-foreground">ImanPad background</p>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {IMANPAD_BACKGROUNDS.map(b=>(
          <button key={b.id} onClick={()=>{setBg(b.id); try{localStorage.setItem("imanpadBackground",b.id);}catch{}}} aria-pressed={bg===b.id}
            className={`rounded-xl border p-3 text-left text-sm font-semibold ${bg===b.id?"ring-2 ring-primary":""}`} style={b.style}>{b.label}</button>
        ))}
      </div>
      <button onClick={onOpen} className="mt-4 w-full rounded-lg bg-primary px-4 py-3 text-sm font-bold text-primary-foreground hover:opacity-90">Open ImanPad/Clock Display</button>
      </>)}
    </section>
  );
}

type Props = {
  times: Record<string, string> | null;
  nextName?: string;
  countdown: string;
  now: Date | null;
  hijri?: string;
  place: string;
  localMasjid: Masjid | null;
  onClose: () => void;
};

export function BigDisplayCenter({ times, nextName, countdown, now, hijri, place, localMasjid, onClose }: Props) {
  const [masjids, setMasjids] = useState<Masjid[]>(localMasjid ? [localMasjid] : []);
  const [selectedId, setSelectedId] = useState<string | null>(localMasjid?.id ?? null);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [slide, setSlide] = useState(0);
  const [bg, setBg] = useState<BgId>(savedBg);
  const bgStyle = IMANPAD_BACKGROUNDS.find(b=>b.id===bg)?.style ?? IMANPAD_BACKGROUNDS[0].style;
  const daily = DAILY[Math.floor(Date.now()/86400000)%DAILY.length];
  const tasbih = (()=>{try{return localStorage.getItem("tasbih")||"0"}catch{return "0"}})();
  const rootRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    const cols = "id,name,area,iqamah,event,status,image_url,video_url,description,address,contact,jumuah_time,donation_url,donation_methods,custom_button_label,custom_button_url,masjid_events(title,when_text,image_url)";
    let res = await supabase.from("masjids").select(cols).eq("status", "approved");
    if (res.error) {
      res = await supabase.from("masjids").select("id,name,area,iqamah,event,status,masjid_events(title,when_text)").eq("status", "approved") as typeof res;
    }
    if (res.error || !res.data) return;
    const rows = (res.data as unknown as Record<string, unknown>[]).map((r) => ({
      id: String(r.id), name: String(r.name), area: String(r.area ?? ""), approved: true,
      iqamah: (r.iqamah ?? {}) as Record<string, string>,
      imageUrl: (r.image_url as string) ?? null, videoUrl: (r.video_url as string) ?? null,
      description: (r.description as string) ?? null, address: (r.address as string) ?? null,
      contact: (r.contact as string) ?? null,
      jumuahTime: (r.jumuah_time as string) ?? null, donationUrl: (r.donation_url as string) ?? null, donationMethods: parseDonationMethods(r.donation_methods, r.donation_url as string | null),
      customButtonLabel: (r.custom_button_label as string) ?? null, customButtonUrl: (r.custom_button_url as string) ?? null,
      status: (r.status as string) ?? null,
      events: [...(r.event ? [{ title: String(r.event), when: "See notice board" }] : []),
        ...(((r.masjid_events as { title: string; when_text: string; image_url?: string | null }[]) ?? []).map((e) => ({ title: e.title, when: e.when_text, imageUrl: e.image_url ?? null })))],
    })) as Masjid[];
    setMasjids(rows);
    setUpdatedAt(new Date());
    setSelectedId((cur) => {
      if (cur && rows.some((m) => m.id === cur)) return cur;
      const fav = typeof localStorage !== "undefined" ? localStorage.getItem("favoriteMasjidId") : null;
      return rows.find((m) => m.id === fav)?.id ?? rows.find((m) => m.id === localMasjid?.id)?.id ?? rows[0]?.id ?? cur;
    });
  }, [localMasjid?.id]);

  useEffect(() => {
    void load();
    const poll = setInterval(() => void load(), 30000);
    const channel = supabase
      .channel("big-display-masjids")
      .on("postgres_changes", { event: "*", schema: "public", table: "masjids" }, () => void load())
      .on("postgres_changes", { event: "*", schema: "public", table: "masjid_events" }, () => void load())
      .subscribe();
    return () => { clearInterval(poll); void supabase.removeChannel(channel); };
  }, [load]);

  const masjid = masjids.find((m) => m.id === selectedId) ?? masjids[0] ?? localMasjid;
  const announcements = masjid?.events ?? [];

  useEffect(() => {
    if (announcements.length < 2) return;
    const t = setInterval(() => setSlide((s) => (s + 1) % announcements.length), 6000);
    return () => clearInterval(t);
  }, [announcements.length]);

  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    const nav = navigator as Navigator & { wakeLock?: { request: (t: string) => Promise<{ release: () => Promise<void> }> } };
    nav.wakeLock?.request("screen").then((l) => { lock = l; }).catch(() => {});
    return () => { void lock?.release().catch(() => {}); };
  }, []);

  const fullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await rootRef.current?.requestFullscreen();
    } catch { /* fullscreen not available */ }
  };

  return (
    <div ref={rootRef} className="fixed inset-0 z-[60] overflow-hidden" style={bgStyle} role="dialog" aria-label="ImanPad Mode Big Display Center">
      {masjid?.imageUrl && <img src={masjid.imageUrl} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20" />}
      <DisplaySlides masjid={masjid ?? null} athanTimes={times} onClose={onClose} main={(
      <div className="relative flex w-full flex-col items-center justify-start gap-5 text-center">
      <div className="absolute right-10 top-0 flex gap-2">
        <button aria-label="Refresh display" onClick={() => void load()} className="text-muted-foreground hover:text-primary"><RefreshCw size={24} /></button>
        <button aria-label="Fullscreen" onClick={() => void fullscreen()} className="text-muted-foreground hover:text-primary"><Maximize size={26} /></button>
      </div>
      <p className="text-xs font-bold uppercase tracking-[0.35em] text-primary">ImanPad · Big Display Center</p>
      <h3 className="font-display text-5xl text-primary sm:text-7xl">{masjid?.name ?? "ImanFitness"}</h3>
      <p className="text-sm uppercase tracking-[0.25em] text-muted-foreground">{masjid?.address || masjid?.area || place}</p>
      {masjids.length > 1 && (
        <select aria-label="Choose masjid" value={masjid?.id ?? ""} onChange={(e) => setSelectedId(e.target.value)}
          className="rounded-xl border bg-card px-3 py-2 text-sm">
          {masjids.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      )}
      <p className="font-mono text-6xl tabular-nums sm:text-8xl">{now?.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</p>
      <p className="text-sm text-muted-foreground">{now?.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}{hijri ? ` · ${hijri}` : ""}</p>
      <div>
        <p className="text-xs uppercase tracking-widest text-muted-foreground">Next Athan · {nextName ?? "—"}</p>
        <p className="font-mono text-4xl tabular-nums text-primary">{countdown}</p>
      </div>
      <div className="grid w-full max-w-5xl grid-cols-2 gap-3 sm:grid-cols-5">
        {PRAYERS.map((p) => (
          <div key={p} className={`rounded-3xl border p-4 ${nextName === p ? "border-primary bg-accent" : "bg-card/90"}`}>
            <p className="text-sm uppercase tracking-widest text-muted-foreground">{p}</p>
            <p className="mt-1 text-xs uppercase tracking-widest text-muted-foreground">Athan</p>
            <p className="font-mono text-3xl font-bold tabular-nums sm:text-4xl">{times?.[p] ?? "—"}</p>
            <p className="mt-2 text-xs uppercase tracking-widest text-muted-foreground">Iqamah</p>
            <p className="font-mono text-3xl font-bold tabular-nums text-primary sm:text-4xl">{masjid?.iqamah?.[p] ?? "—"}</p>
          </div>
        ))}
      </div>
      {masjid?.jumuahTime && <p className="text-2xl font-bold text-primary">🕌 Jumu'ah iqamah: {masjid.jumuahTime}</p>}
      {announcements.length > 0 ? (
        <p className="max-w-3xl text-xl text-muted-foreground">📢 {announcements[slide % announcements.length].title.replace(/^!\s*/, "")} · {announcements[slide % announcements.length].when}</p>
      ) : (
        <p className="max-w-3xl text-lg text-muted-foreground">{masjid ? "No Announcements" : "No Local Masjid"}</p>
      )}
      <aside aria-label="Local masjid announcements" className="w-full max-w-3xl rounded-3xl border bg-card/90 p-5">
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-primary">Local Masjid Announcements</p>
        {!masjid ? (
          <p className="mt-2 text-2xl font-bold">No Local Masjid</p>
        ) : announcements.length === 0 ? (
          <p className="mt-2 text-2xl font-bold">No Announcements</p>
        ) : (
          <ul className="mt-3 space-y-2 text-left">
            {announcements.map((a, i) => (
              <li key={i} className="rounded-2xl border p-3">
                <p className="font-semibold">📢 {a.title.replace(/^!\s*/, "")}</p>
                <p className="text-sm text-muted-foreground">{a.when}</p>
              </li>
            ))}
          </ul>
        )}
      </aside>
      <div className="flex flex-wrap justify-center gap-2" aria-label="ImanPad background picker">
        {IMANPAD_BACKGROUNDS.map(b=>(<button key={b.id} onClick={()=>{setBg(b.id); try{localStorage.setItem("imanpadBackground",b.id);}catch{}}} aria-pressed={bg===b.id} className={`rounded-full border px-3 py-1 text-xs font-bold ${bg===b.id?"ring-2 ring-current":"opacity-80"}`} style={b.style}>{b.label}</button>))}
      </div>
      <div className="grid w-full max-w-5xl gap-3 text-left sm:grid-cols-3">
        <section className="rounded-3xl border bg-black/20 p-5"><p className="text-xs font-bold uppercase tracking-[0.25em]">📖 Quran Daily</p><p className="mt-2 text-lg">“{daily.text}”</p><p className="mt-1 text-sm opacity-80">{daily.source} · Powered by Al-Quran Al Ghani</p></section>
        <section className="rounded-3xl border bg-black/20 p-5"><p className="text-xs font-bold uppercase tracking-[0.25em]">✅ Tracker</p><p className="mt-2 text-lg">Next: {nextName ?? "—"} in {countdown}</p><p className="mt-1 text-sm opacity-80">Tasbih count: {tasbih} · Check prayers in Tracker tab</p></section>
        <section className="rounded-3xl border bg-black/20 p-5"><p className="text-xs font-bold uppercase tracking-[0.25em]">🕌 Masjid</p><p className="mt-2 text-lg">{masjid?.name ?? "No Local Masjid"}</p><p className="mt-1 text-sm opacity-80">{masjid?.jumuahTime ? `Jumu'ah ${masjid.jumuahTime}` : "Jumu'ah —"} · {announcements.length} announcement{announcements.length===1?"":"s"}</p></section>
      </div>
      <p className="text-xs opacity-80">
        {updatedAt ? `Live · updated ${updatedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })} · employee timing changes appear automatically` : "Loading live masjid times…"}
      </p>
      <p className="text-xs tracking-[0.25em] text-primary">IMANPAD · IMANFITNESS · MADE BY AL-ISLAM MD</p>
      </div>
      )} />
    </div>
  );
}
