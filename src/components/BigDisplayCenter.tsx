import { useCallback, useEffect, useRef, useState } from "react";
import { Maximize, MonitorPlay, RefreshCw, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Masjid } from "@/components/MasjidTab";

const PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;

export function BigDisplayEntry({ onOpen }: { onOpen: () => void }) {
  return (
    <section aria-label="Big Display Center" className="rounded-2xl border border-primary/40 bg-primary/5 p-5">
      <h2 className="flex items-center gap-2 font-display text-2xl text-primary"><MonitorPlay size={22} /> Big Display Center</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        ImanPad / TV display for your masjid: Athan & iqamah times, Jumu'ah, announcements and events — employee timing changes update live.
      </p>
      <button onClick={onOpen} className="mt-4 w-full rounded-lg bg-primary px-4 py-3 text-sm font-bold text-primary-foreground hover:opacity-90">
        Open Big Display
      </button>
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
  const rootRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    const cols = "id,name,area,iqamah,event,status,image_url,address,jumuah_time,masjid_events(title,when_text)";
    let res = await supabase.from("masjids").select(cols).eq("status", "approved");
    if (res.error) {
      res = await supabase.from("masjids").select("id,name,area,iqamah,event,status,masjid_events(title,when_text)").eq("status", "approved") as typeof res;
    }
    if (res.error || !res.data) return;
    const rows = (res.data as unknown as Record<string, unknown>[]).map((r) => ({
      id: String(r.id), name: String(r.name), area: String(r.area ?? ""), approved: true,
      iqamah: (r.iqamah ?? {}) as Record<string, string>,
      imageUrl: (r.image_url as string) ?? null, address: (r.address as string) ?? null,
      jumuahTime: (r.jumuah_time as string) ?? null, status: (r.status as string) ?? null,
      events: [...(r.event ? [{ title: String(r.event), when: "See notice board" }] : []),
        ...(((r.masjid_events as { title: string; when_text: string }[]) ?? []).map((e) => ({ title: e.title, when: e.when_text })))],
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

  const fullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await rootRef.current?.requestFullscreen();
    } catch { /* fullscreen not available */ }
  };

  return (
    <div ref={rootRef} className="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-5 overflow-auto bg-background p-6 text-center" role="dialog" aria-label="Big Display Center">
      {masjid?.imageUrl && <img src={masjid.imageUrl} alt="" className="pointer-events-none absolute inset-0 -z-10 h-full w-full object-cover opacity-20" />}
      <div className="absolute right-4 top-4 flex gap-2">
        <button aria-label="Refresh display" onClick={() => void load()} className="text-muted-foreground hover:text-primary"><RefreshCw size={24} /></button>
        <button aria-label="Fullscreen" onClick={() => void fullscreen()} className="text-muted-foreground hover:text-primary"><Maximize size={26} /></button>
        <button aria-label="Close Big Display" onClick={onClose} className="text-muted-foreground hover:text-primary"><X size={30} /></button>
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
      <p className="text-xs text-muted-foreground">
        {updatedAt ? `Live · updated ${updatedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })} · employee timing changes appear automatically` : "Loading live masjid times…"}
      </p>
      <p className="text-xs tracking-[0.25em] text-primary">IMANPAD · IMANFITNESS · MADE BY AL-ISLAM MD</p>
    </div>
  );
}
