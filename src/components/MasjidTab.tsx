import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { CalendarDays, MapPin, Plus, Search, X, MonitorPlay, PlayCircle, Mail, Phone, Star, Navigation, HeartHandshake, Share2 } from "lucide-react";
import { DemoMasjid } from "@/components/DemoMasjid";
import { DisplaySlides } from "@/components/DisplaySlides";
import { isImanPadClockModeEnabled } from "@/lib/imanpad-mode";
import { Locked } from "@/components/PremiumCard";
import { hasPlus, hasPro, type Tier } from "@/lib/plans";

export type Masjid = {
  id: string;
  name: string;
  area: string;
  iqamah: Record<string, string>;
  events: { title: string; when: string; imageUrl?: string | null }[];
  mine?: boolean;
  /** True only for staff-approved masjids loaded from the database (real UUID). */
  approved?: boolean;
  imageUrl?: string | null;
  videoUrl?: string | null;
  description?: string | null;
  address?: string | null;
  contact?: string | null;
  submittedBy?: string | null;
  status?: string | null;
  jumuahTime?: string | null;
  donationUrl?: string | null;
  donationMethods?: { label: string; url: string }[];
  customButtonLabel?: string | null;
  customButtonUrl?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  distanceKm?: number | null;
};

export const parseDonationMethods = (v: unknown, fallbackUrl?: string | null): { label: string; url: string }[] => {
  const list = Array.isArray(v) ? v.filter((x): x is { label: string; url: string } => !!x && typeof x === "object" && typeof (x as {label?:unknown}).label === "string" && typeof (x as {url?:unknown}).url === "string" && /^https:\/\//i.test((x as {url:string}).url.trim())).map((x) => ({ label: x.label.slice(0, 40), url: x.url.trim() })).slice(0, 8) : [];
  if (list.length) return list;
  return fallbackUrl && /^https:\/\//i.test(fallbackUrl) ? [{ label: "Donate", url: fallbackUrl.trim() }] : [];
};
export const httpsOnly = (u?: string | null) => (u && /^https:\/\//i.test(u.trim()) ? u.trim() : null);
export const directionsUrl = (m: Masjid) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(m.latitude != null && m.longitude != null ? `${m.latitude},${m.longitude}` : `${m.name} ${m.address || m.area}`)}`;

export function youtubeEmbed(url?: string | null): string | null {
  if (!url) return null;
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/);
  return m ? `https://www.youtube.com/embed/${m[1]}` : null;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;


const LS_MINE = "myMasjids";
const LS_CHOICE = "myLocalMasjid";

const DEMO_IDS = ["haram-hub", "downtown", "musallah"];

export function getLocalMasjid(): Masjid | null {
  const id = localStorage.getItem(LS_CHOICE);
  if (!id) return null;
  if (DEMO_IDS.includes(id)) { localStorage.removeItem(LS_CHOICE); return null; }
  let mine: Masjid[] = [];
  try { mine = JSON.parse(localStorage.getItem(LS_MINE) ?? "[]"); } catch { /* ignore */ }
  return mine.find((m) => m.id === id) ?? null;
}

export function MasjidTab({ onSetLocal, canAdd = false, tier = "free", onUpgrade, onEnableDisplayMode }: { onSetLocal?: (m: Masjid | null) => void; canAdd?: boolean; tier?: Tier; onUpgrade?: () => void; onEnableDisplayMode?: () => void }) {
  const pro = hasPro(tier);
  const plus = hasPlus(tier);
  // Display only shows when ImanPad/Clock Mode is enabled on this device,
  // in addition to full TV signage being Masjid Pro.
  const displayModeEnabled = isImanPadClockModeEnabled();
  const openDisplay = (m: Masjid) => {
    if (!pro) { onUpgrade?.(); return; }
    if (!displayModeEnabled) { onEnableDisplayMode?.(); return; }
    setDisplayMode(m);
  };
  const [query, setQuery] = useState("");
  const [mine, setMine] = useState<Masjid[]>([]);
  const [choice, setChoice] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [fName, setFName] = useState("");
  const [fArea, setFArea] = useState("");
  const [fFajr, setFFajr] = useState("");
  const [fDhuhr, setFDhuhr] = useState("");
  const [fAsr, setFAsr] = useState("");
  const [fMaghrib, setFMaghrib] = useState("");
  const [fIsha, setFIsha] = useState("");
  const [fEvent, setFEvent] = useState("");
  const [fImage, setFImage] = useState("");
  const [fVideo, setFVideo] = useState("");
  const [fDesc, setFDesc] = useState("");
  const [fAddress, setFAddress] = useState("");
  const [fContact, setFContact] = useState("");
  const [fJumuah, setFJumuah] = useState("");
  const [fDonation, setFDonation] = useState("");
  const [fDonationMethods, setFDonationMethods] = useState("");
  const [fEventImage, setFEventImage] = useState("");
  const [fCustomLabel, setFCustomLabel] = useState("");
  const [fCustomUrl, setFCustomUrl] = useState("");
  const [fLat, setFLat] = useState("");
  const [fLng, setFLng] = useState("");
  const [nearby, setNearby] = useState<{ lat: number; lng: number } | null>(null);
  const [nearbyMsg, setNearbyMsg] = useState("");
  const [favoriteId, setFavoriteId] = useState<string | null>(null);
  const [detail, setDetail] = useState<Masjid | null>(null);
  const [displayMode, setDisplayMode] = useState<Masjid | null>(null);
  const [ownedIds, setOwnedIds] = useState<string[]>([]);
  const [err, setErr] = useState("");
  const [userId, setUserId] = useState<string | null>(null);
  const [requesting, setRequesting] = useState<string | null>(null);
  const [requested, setRequested] = useState<Record<string, boolean>>({});
  const [requestMsg, setRequestMsg] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [myRequests, setMyRequests] = useState<Record<string, string>>({});
  const [employeeOf, setEmployeeOf] = useState<string[]>([]);

  useEffect(() => {
    try { setMine(JSON.parse(localStorage.getItem(LS_MINE) ?? "[]")); } catch { /* ignore */ }
    setChoice(localStorage.getItem(LS_CHOICE)); setFavoriteId(localStorage.getItem("favoriteMasjidId"));
    void (async () => {
      const cols = "id,name,area,iqamah,event,submitted_by,status,image_url,video_url,description,address,contact,jumuah_time,donation_url,donation_methods,custom_button_label,custom_button_url,latitude,longitude,masjid_events(title,when_text,image_url)";
      let res = await supabase.from("masjids").select(cols).eq("status", "approved");
      if (res.error) {
        // Older database without media columns: degrade gracefully.
        res = await supabase.from("masjids").select("id,name,area,iqamah,event,submitted_by,status,masjid_events(title,when_text)").eq("status", "approved") as typeof res;
      }
      setLoading(false);
      if (res.error) { setLoadError("Masjids could not load. Check your connection and reopen this tab."); return; }
      const rows = (res.data ?? []) as unknown as Record<string, unknown>[];
      setApproved(rows.map((r) => ({
        id: String(r.id), name: String(r.name), area: String(r.area), approved: true,
        iqamah: (r.iqamah ?? {}) as Record<string, string>,
        imageUrl: (r.image_url as string) ?? null, videoUrl: (r.video_url as string) ?? null,
        description: (r.description as string) ?? null, address: (r.address as string) ?? null,
        contact: (r.contact as string) ?? null, submittedBy: (r.submitted_by as string) ?? null,
        jumuahTime: (r.jumuah_time as string) ?? null, donationUrl: (r.donation_url as string) ?? null, donationMethods: parseDonationMethods(r.donation_methods, r.donation_url as string | null),
        customButtonLabel: (r.custom_button_label as string) ?? null, customButtonUrl: (r.custom_button_url as string) ?? null,
        latitude: typeof r.latitude === "number" ? r.latitude : null, longitude: typeof r.longitude === "number" ? r.longitude : null,
        status: (r.status as string) ?? null,
        events: [...(r.event ? [{ title: String(r.event), when: "See notice board" }] : []),
          ...(((r.masjid_events as { title: string; when_text: string; image_url?: string | null }[]) ?? []).map((e) => ({ title: e.title, when: e.when_text, imageUrl: e.image_url ?? null })))],
      })));
    })();
    void supabase.auth.getUser().then(({ data }) => setUserId(data.user?.id ?? null));
    const { data: authSub } = supabase.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null));
    return () => authSub.subscription.unsubscribe();
  }, []);
  const [approved, setApproved] = useState<Masjid[]>([]);
  useEffect(() => {
    if (!userId) { setMyRequests({}); setEmployeeOf([]); setOwnedIds([]); return; }
    void supabase.from("masjid_employee_requests").select("masjid_id,status,created_at").eq("user_id", userId).order("created_at", { ascending: false }).then(({ data }) => {
      const latest: Record<string, string> = {};
      for (const r of data ?? []) if (!(r.masjid_id in latest)) latest[r.masjid_id] = r.status;
      setMyRequests(latest);
    });
    void supabase.from("masjid_employees").select("masjid_id").eq("user_id", userId).then(({ data }) => {
      setEmployeeOf((data ?? []).map((r) => r.masjid_id));
    });
    void supabase.from("masjids").select("id").eq("submitted_by", userId).then(({ data }) => {
      setOwnedIds((data ?? []).map((r) => r.id));
    });
  }, [userId]);
  const [sent, setSent] = useState("");

  const all = useMemo(() => [...approved, ...mine], [approved, mine]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = !q ? all : all.filter((m) => m.name.toLowerCase().includes(q) || m.area.toLowerCase().includes(q) || (m.address ?? "").toLowerCase().includes(q));
    if (nearby) {
      const dist = (m: Masjid) => {
        if (m.latitude == null || m.longitude == null) return null;
        const R = 6371, dLat = ((m.latitude - nearby.lat) * Math.PI) / 180, dLng = ((m.longitude - nearby.lng) * Math.PI) / 180;
        const a = Math.sin(dLat / 2) ** 2 + Math.cos((nearby.lat * Math.PI) / 180) * Math.cos((m.latitude * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
        return 2 * R * Math.asin(Math.sqrt(a));
      };
      list = list.map((m) => ({ ...m, distanceKm: dist(m) }))
        .sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
    }
    return list;
  }, [all, query, nearby]);

  const findNearby = () => {
    if (!navigator.geolocation) { setNearbyMsg("Location is not available on this device. Search by city or address instead."); return; }
    setNearbyMsg("Finding nearby masjids…");
    navigator.geolocation.getCurrentPosition(
      (p) => { setNearby({ lat: p.coords.latitude, lng: p.coords.longitude }); setNearbyMsg("Sorted by distance where masjid coordinates are known. Others keep search order — use Directions."); },
      () => setNearbyMsg("Location was blocked. Search by city or address, or allow location and tap again."),
    );
  };

  const toggleFavorite = (m: Masjid) => {
    const next = favoriteId === m.id ? null : m.id;
    setFavoriteId(next);
    if (next) { localStorage.setItem("favoriteMasjidId", next); localStorage.setItem("favoriteMasjid", JSON.stringify(m)); pick(m); }
    else { localStorage.removeItem("favoriteMasjidId"); localStorage.removeItem("favoriteMasjid"); }
  };

  const allEvents = useMemo(
    () => all.flatMap((m) => m.events.map((e) => ({ ...e, masjid: m.name }))),
    [all],
  );

  const pick = (m: Masjid) => {
    const next = choice === m.id ? null : m.id;
    setChoice(next);
    if (next) localStorage.setItem(LS_CHOICE, next);
    else localStorage.removeItem(LS_CHOICE);
    onSetLocal?.(next ? m : null);
  };

  const submit = () => {
    // Creating a masjid is free for everyone.
    void canAdd;
    const name = fName.trim();
    if (!name) return setErr("Masjid name is required.");
    if (name.length > 80) return setErr("Name must be under 80 characters.");
    if (fArea.trim().length > 80) return setErr("Area must be under 80 characters.");
    if (fDonation.trim() && !httpsOnly(fDonation)) return setErr("Donation link must start with https://");
    if (fCustomUrl.trim() && !httpsOnly(fCustomUrl)) return setErr("Custom button link must start with https://");
    if (fEventImage.trim() && !httpsOnly(fEventImage)) return setErr("Announcement image must start with https://");
    const donationMethods = plus ? fDonationMethods.split("\n").map((line) => { const [label, ...rest] = line.split("|"); return { label: (label ?? "").trim().slice(0, 40), url: rest.join("|").trim() }; }).filter((x) => x.label || x.url) : [];
    if (donationMethods.some((x) => !x.label || !httpsOnly(x.url))) return setErr("Each donation method: Label | https://link (one per line).");
    if (donationMethods.length > 8) return setErr("Maximum 8 donation methods.");
    const m: Masjid = {
      id: crypto.randomUUID(),
      name,
      area: fArea.trim() || "My area",
      iqamah: {
        Fajr: fFajr || "—", Dhuhr: fDhuhr || "—", Asr: fAsr || "—",
        Maghrib: fMaghrib || "—", Isha: fIsha || "—",
      },
      events: fEvent.trim() ? [{ title: fEvent.trim().slice(0, 120), when: "See notice board", imageUrl: httpsOnly(fEventImage) }] : [],
      // Branding (logo/picture, video, custom button) is Masjid Pro;
      // donation forms/links are Masjid Plus. Basic listing stays free.
      imageUrl: pro ? fImage.trim() || null : null, videoUrl: pro ? fVideo.trim() || null : null,
      jumuahTime: fJumuah || null, donationUrl: plus ? (donationMethods[0]?.url ?? httpsOnly(fDonation)) : null, donationMethods,
      customButtonLabel: pro ? fCustomLabel.trim().slice(0, 40) || null : null, customButtonUrl: pro ? httpsOnly(fCustomUrl) : null,
      latitude: fLat.trim() ? Number(fLat) : null, longitude: fLng.trim() ? Number(fLng) : null,
      description: fDesc.trim() || null, address: fAddress.trim() || null, contact: fContact.trim() || null,
      mine: true,
    };
    void supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return setSent("Saved on this device. Sign in to send it to ImanFitness for approval.");
      let { data: inserted, error } = await supabase.from("masjids").insert({
        name: m.name, area: m.area, iqamah: m.iqamah, event: fEvent.trim().slice(0, 120) || null,
        image_url: m.imageUrl, video_url: m.videoUrl, description: m.description,
        address: m.address, contact: m.contact, jumuah_time: m.jumuahTime,
        donation_url: m.donationUrl, donation_methods: m.donationMethods ?? [], custom_button_label: m.customButtonLabel, custom_button_url: m.customButtonUrl,
        latitude: m.latitude, longitude: m.longitude,
      }).select("id").single();
      if (error) {
        // Database without media columns yet: save the core masjid anyway.
        ({ error } = await supabase.from("masjids").insert({ name: m.name, area: m.area, iqamah: m.iqamah, event: fEvent.trim().slice(0, 120) || null }));
      }
      if (!error && inserted?.id && fEvent.trim()) await supabase.from("masjid_events").insert({ masjid_id: inserted.id, title: fEvent.trim().slice(0, 120), when_text: "See notice board", image_url: httpsOnly(fEventImage) });
      setSent(error ? "Couldn't send for approval. Try again later." : "🕌 Masjid created free! Sent to ImanFitness for review — your masjid badge appears next to your name, and it shows for everyone once approved.");
    });
    const next = [...mine, m];
    setMine(next);
    localStorage.setItem(LS_MINE, JSON.stringify(next));
    setFormOpen(false); setErr("");
    setFName(""); setFArea(""); setFFajr(""); setFDhuhr(""); setFAsr(""); setFMaghrib(""); setFIsha(""); setFEvent(""); setFImage(""); setFVideo(""); setFDesc(""); setFAddress(""); setFContact(""); setFJumuah(""); setFDonation(""); setFDonationMethods(""); setFEventImage(""); setFCustomLabel(""); setFCustomUrl(""); setFLat(""); setFLng("");
  };

  const remove = (id: string) => {
    const next = mine.filter((m) => m.id !== id);
    setMine(next);
    localStorage.setItem(LS_MINE, JSON.stringify(next));
    if (choice === id) { setChoice(null); localStorage.removeItem(LS_CHOICE); onSetLocal?.(null); }
  };

  const requestAccess = async (m: Masjid) => {
    if (!userId) {
      setRequestMsg((prev) => ({ ...prev, [m.id]: "Sign in first, then request employee access." }));
      return;
    }
    setRequesting(m.id);
    const { error } = await supabase
      .from("masjid_employee_requests")
      .insert({ masjid_id: m.id, user_id: userId, status: "pending" });
    setRequesting(null);
    if (!error) {
      setRequested((prev) => ({ ...prev, [m.id]: true }));
      setMyRequests((prev) => ({ ...prev, [m.id]: "pending" }));
      setRequestMsg((prev) => ({ ...prev, [m.id]: `Request sent. ImanFitness staff must verify you work at ${m.name} and approve it before you get employee access — then open the employee area above.` }));
    } else if (error.code === "23505") {
      setRequested((prev) => ({ ...prev, [m.id]: true }));
      setMyRequests((prev) => ({ ...prev, [m.id]: "pending" }));
      setRequestMsg((prev) => ({ ...prev, [m.id]: "You already have a pending request for this masjid. Staff must verify and approve it before you get employee access." }));
    } else if (error.code === "42P01" || error.code === "PGRST205") {
      setRequestMsg((prev) => ({ ...prev, [m.id]: "Employee requests are temporarily unavailable. Please try again later." }));
    } else {
      setRequestMsg((prev) => ({ ...prev, [m.id]: "Couldn't send your request. You may already be an employee of this masjid — try the employee area above, or try again later." }));
    }
  };

  const timeInput = (label: string, v: string, set: (s: string) => void) => (
    <label className="text-xs text-muted-foreground">
      {label}
      <input type="time" value={v} onChange={(e) => set(e.target.value)}
        className="mt-1 w-full rounded-xl border bg-secondary px-3 py-2 font-mono text-sm tabular-nums text-foreground" />
    </label>
  );

  return (
    <div className="flex flex-col gap-5 pb-6">
      <button data-tour="masjid-create" onClick={() => setFormOpen(true)}
        className="glow flex w-full items-center justify-center gap-2 rounded-2xl bg-primary py-4 text-base font-bold text-primary-foreground active:scale-[0.98]">
        <Plus size={20} /> Create Your Masjid — Free
      </button>
      <p className="text-center text-xs text-muted-foreground">Masjid adding is a free feature — you can add more than one masjid. Create each one, get a 🕌 badge for every masjid next to your name, add pictures & video.</p>
      {sent && <p role="status" className="text-center text-sm text-primary">{sent}</p>}

      <DemoMasjid />

      <Link to="/staff" data-tour="employee-area"
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-primary/50 bg-card py-3.5 text-sm font-semibold text-primary hover:bg-accent active:scale-[0.98]">
        Masjid employee? Open employee area
      </Link>

      <label className="flex items-center gap-2 rounded-2xl border bg-card px-4 py-3">
        <Search size={18} className="shrink-0 text-muted-foreground" />
        <input value={query} onChange={(e) => setQuery(e.target.value)}
          placeholder="Local Masjids Near Me — search by name or area…"
          className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
      </label>
      <button onClick={findNearby} className="flex w-full items-center justify-center gap-2 rounded-2xl border border-primary/50 bg-card py-3 text-sm font-semibold text-primary hover:bg-accent">
        <Navigation size={16} /> Nearby Masjids — use my location
      </button>
      {nearbyMsg && <p role="status" className="text-center text-xs text-muted-foreground">{nearbyMsg}</p>}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {loading && <p className="rounded-2xl border bg-card p-5 text-center text-sm text-muted-foreground md:col-span-2 xl:col-span-3">Loading masjids…</p>}
        {loadError && <p role="alert" className="rounded-2xl border border-destructive/40 bg-card p-5 text-center text-sm text-destructive">{loadError}</p>}
        {!loading && !loadError && filtered.length === 0 && (
          <div className="rounded-2xl border bg-card p-6 text-center md:col-span-2 xl:col-span-3">
            <p className="font-display text-xl">No masjids yet</p>
            <p className="mt-2 text-sm text-muted-foreground">
              {query ? `No masjids match “${query}”. Try another search, or add yours above.` : "Real masjids will appear here once they are added and approved. Tap “Add Your Masjid” above to add yours — ImanFitness staff review it before it shows for everyone."}
            </p>
          </div>
        )}
        {filtered.map((m) => (
          <article key={m.id} className={`overflow-hidden rounded-2xl border bg-card ${choice === m.id ? "border-primary glow" : ""}`}>
            <button onClick={() => setDetail(m)} className="relative block w-full text-left" aria-label={`Open ${m.name} profile`}>
              {m.imageUrl ? (
                <img src={m.imageUrl} alt={m.name} className="h-40 w-full object-cover" loading="lazy" />
              ) : (
                <span className="grid h-40 w-full place-items-center bg-gradient-to-br from-primary/70 via-primary/40 to-secondary text-6xl">🕌</span>
              )}
              {m.videoUrl && <span className="absolute bottom-2 right-2 flex items-center gap-1 rounded-full bg-background/85 px-2 py-1 text-[11px] font-bold text-primary"><PlayCircle size={14} /> Video</span>}
            </button>
            <div className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-xl">{m.name}</h3>
                <p className="flex items-center gap-1 text-xs text-muted-foreground"><MapPin size={12} /> {m.area}</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {m.approved && <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary">Approved</span>}
                  {m.mine && <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">On this device</span>}
                  {(ownedIds.includes(m.id) || (userId && m.submittedBy === userId)) && <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-primary-foreground">🕌 {m.name} · Owner</span>}
                  {employeeOf.includes(m.id) && <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-primary-foreground">🕌 {m.name} · Employee</span>}
                  {myRequests[m.id] === "pending" && !employeeOf.includes(m.id) && <span className="rounded-full border border-primary/50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary">Request pending</span>}
                  {myRequests[m.id] === "declined" && !employeeOf.includes(m.id) && <span className="rounded-full border border-destructive/50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-destructive">Request declined</span>}
                  {favoriteId === m.id && <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary">⭐ Favorite</span>}
                  {m.distanceKm != null && <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-bold text-muted-foreground">{m.distanceKm < 1 ? `${Math.round(m.distanceKm * 1000)} m` : `${m.distanceKm.toFixed(1)} km`} away</span>}
                </div>
              </div>
              {m.mine && (
                <button aria-label={`Remove ${m.name}`} onClick={() => remove(m.id)}
                  className="text-muted-foreground hover:text-destructive"><X size={16} /></button>
              )}
            </div>
            <div className="mt-3 grid grid-cols-5 gap-1 text-center">
              {Object.entries(m.iqamah).map(([p, t]) => (
                <div key={p} className="rounded-lg bg-secondary px-1 py-2">
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{p}</p>
                  <p className="font-mono text-xs tabular-nums text-primary">{t}</p>
                </div>
              ))}
            </div>
            {m.description && <p className="mt-3 text-sm text-muted-foreground">{m.description}</p>}
            {m.address && <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><MapPin size={12} /> {m.address}</p>}
            {m.contact && <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">{m.contact.includes("@") ? <Mail size={12} /> : <Phone size={12} />} {m.contact}</p>}
            {m.jumuahTime && <p className="mt-1 text-xs font-semibold text-primary">🕌 Jumu'ah iqamah: {m.jumuahTime}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              <button onClick={() => toggleFavorite(m)} aria-pressed={favoriteId === m.id} className={`flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold ${favoriteId === m.id ? "border-primary bg-accent text-primary" : "text-muted-foreground hover:bg-accent"}`}><Star size={14} /> {favoriteId === m.id ? "Favorite" : "Favorite"}</button>
              <a href={directionsUrl(m)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold text-primary hover:bg-accent"><Navigation size={14} /> Directions</a>
              {(m.donationMethods?.length ? m.donationMethods : parseDonationMethods(null, m.donationUrl)).map((d) => <a key={d.label + d.url} href={d.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 rounded-xl bg-primary px-3 py-2 text-xs font-bold text-primary-foreground"><HeartHandshake size={14} /> {d.label}</a>)}
              {httpsOnly(m.customButtonUrl) && <a href={httpsOnly(m.customButtonUrl)!} target="_blank" rel="noopener noreferrer" className="rounded-xl border border-primary/50 px-3 py-2 text-xs font-semibold text-primary hover:bg-accent">{m.customButtonLabel || "Visit"}</a>}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button onClick={() => setDetail(m)} className="rounded-xl border border-primary/50 py-2.5 text-sm font-semibold text-primary hover:bg-accent">View Masjid</button>
              <button onClick={() => openDisplay(m)} className="flex items-center justify-center gap-1 rounded-xl border py-2.5 text-sm font-semibold hover:bg-accent"><MonitorPlay size={16} /> {!pro ? "🔒 Display Mode · Pro" : displayModeEnabled ? "Display Mode" : "Enable ImanPad/Clock Mode for Display"}</button>
            </div>
            {m.events.length > 0 && (
              <ul className="mt-3 flex flex-col gap-1 text-xs text-muted-foreground">
                {m.events.map((e, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <CalendarDays size={12} className="shrink-0 text-primary" />
                    <span className="flex-1">{e.title}</span>
                    <span className="tabular-nums">{e.when}</span>
                  </li>
                ))}
              </ul>
            )}
            <button onClick={() => pick(m)}
              className={`mt-4 w-full rounded-xl py-2.5 text-sm font-semibold ${
                choice === m.id
                  ? "bg-primary text-primary-foreground"
                  : "border border-primary/50 text-primary hover:bg-accent"
              }`}>
              <span className="flex items-center justify-center gap-3">
                Set as Local Masjid
                <span role="switch" aria-checked={choice === m.id}
                  className={`relative inline-block h-5 w-9 rounded-full border ${choice === m.id ? "bg-primary-foreground/30" : "bg-secondary"}`}>
                  <span className={`absolute top-0.5 h-3.5 w-3.5 rounded-full transition-all ${choice === m.id ? "left-4 bg-primary-foreground" : "left-0.5 bg-primary"}`} />
                </span>
              </span>
            </button>
            {m.approved && UUID_RE.test(m.id) && (
              <div className="mt-2">
                {employeeOf.includes(m.id) ? (
                  <Link to="/staff" className="block w-full rounded-xl bg-primary py-2.5 text-center text-sm font-semibold text-primary-foreground">
                    Open employee area — manage this masjid
                  </Link>
                ) : userId ? (
                  <button onClick={() => void requestAccess(m)} disabled={requesting === m.id || requested[m.id] || myRequests[m.id] === "pending"}
                    className="w-full rounded-xl border py-2.5 text-sm font-semibold text-muted-foreground hover:bg-accent disabled:opacity-60">
                    {myRequests[m.id] === "pending" || requested[m.id] ? "⏳ Employee request pending approval" : requesting === m.id ? "Sending request…" : myRequests[m.id] === "declined" ? "Request employee access again" : "Request employee access"}
                  </button>
                ) : (
                  <Link to="/auth"
                    className="block w-full rounded-xl border py-2.5 text-center text-sm font-semibold text-muted-foreground hover:bg-accent">
                    Work here? Sign in to request employee access
                  </Link>
                )}
                {requestMsg[m.id] && <p role="status" className="mt-2 text-xs text-muted-foreground">{requestMsg[m.id]}</p>}
              </div>
            )}
            </div>
          </article>
        ))}
      </div>

      <section className="rounded-2xl border bg-card p-5">
        <h3 className="flex items-center gap-2 font-display text-xl">
          <CalendarDays size={18} className="text-primary" /> Community Announcements
        </h3>
        {allEvents.length === 0 && <p className="mt-3 text-sm text-muted-foreground">No announcements yet. Approved masjids' events will show here.</p>}
        <ul className="mt-3 max-h-64 divide-y overflow-y-auto">
          {allEvents.map((e, i) => (
            <li key={i} className="py-2.5 text-sm">
              <p className="flex items-center gap-2 font-semibold">
                {e.title.startsWith("!") && <span className="rounded-full bg-destructive px-2 py-0.5 text-[10px] font-bold uppercase text-white">Urgent</span>}
                <span className="flex-1">{e.title.replace(/^!\s*/, "")}</span>
                <button aria-label="Share announcement" className="text-primary" onClick={() => { const d = { title: e.title.replace(/^!\s*/, ""), text: `${e.title.replace(/^!\s*/, "")} — ${e.masjid} · ${e.when}`, url: "https://islam-app-md.lovable.app" }; if (navigator.share) void navigator.share(d).catch(() => {}); else void navigator.clipboard.writeText(`${d.text} ${d.url}`); }}><Share2 size={15} /></button>
              </p>
              {e.imageUrl && <img src={e.imageUrl} alt={e.title} loading="lazy" className="mt-2 max-h-56 w-full rounded-2xl border object-cover" />}<p className="mt-1 text-xs text-muted-foreground"><span className="rounded-full bg-primary/15 px-2 py-0.5 font-bold text-primary">🕌 {e.masjid}</span> · {e.when}</p>
            </li>
          ))}
        </ul>
      </section>

      <p className="text-center text-xs text-muted-foreground">
        Only real, staff-approved masjids are listed — add yours above.
      </p>
      <p className="text-center text-xs text-muted-foreground">
        Need help with your masjid listing? Email{" "}
        <a className="font-semibold text-primary underline" href="mailto:support-al-islam-md@agentmail.to">support-al-islam-md@agentmail.to</a>
        {" "}or apps help{" "}
        <a className="font-semibold text-primary underline" href="mailto:al-islam-md-apps@agentmail.to">al-islam-md-apps@agentmail.to</a>
      </p>

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-background/80 p-4 backdrop-blur-sm sm:items-center">
          <div className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-2xl border bg-card p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl">Create Your Masjid — Free</h3>
              <button aria-label="Close form" onClick={() => { setFormOpen(false); setErr(""); }}
                className="text-muted-foreground hover:text-primary"><X size={22} /></button>
            </div>
            <div className="mt-4 flex flex-col gap-3">
              <label className="text-xs text-muted-foreground">
                Masjid name *
                <input value={fName} onChange={(e) => setFName(e.target.value)} maxLength={80}
                  placeholder="e.g. Masjid An-Noor"
                  className="mt-1 w-full rounded-xl border bg-secondary px-3 py-2.5 text-sm text-foreground" />
              </label>
              <label className="text-xs text-muted-foreground">
                Area / neighborhood
                <input value={fArea} onChange={(e) => setFArea(e.target.value)} maxLength={80}
                  placeholder="e.g. West End"
                  className="mt-1 w-full rounded-xl border bg-secondary px-3 py-2.5 text-sm text-foreground" />
              </label>
              <p className="text-xs font-semibold text-primary">Iqamah times</p>
              <div className="grid grid-cols-2 gap-3">
                {timeInput("Fajr", fFajr, setFFajr)}
                {timeInput("Dhuhr", fDhuhr, setFDhuhr)}
                {timeInput("Asr", fAsr, setFAsr)}
                {timeInput("Maghrib", fMaghrib, setFMaghrib)}
                {timeInput("Isha", fIsha, setFIsha)}
              </div>
              <label className="text-xs text-muted-foreground">
                Upcoming event (optional)
                <input value={fEvent} onChange={(e) => setFEvent(e.target.value)} maxLength={120}
                  placeholder="e.g. Friday halaqa after Isha"
                  className="mt-1 w-full rounded-xl border bg-secondary px-3 py-2.5 text-sm text-foreground" />
              </label>
              <label className="text-xs text-muted-foreground">
                Announcement image URL (optional, https)
                <input value={fEventImage} onChange={(e) => setFEventImage(e.target.value)} placeholder="https://…/announcement.jpg"
                  className="mt-1 w-full rounded-xl border bg-secondary px-3 py-2.5 text-sm text-foreground" />
              </label>
              <label className="text-xs text-muted-foreground">
                Picture / logo URL (hero photo){pro ? "" : " — 🔒 Masjid Pro"}
                <input value={fImage} disabled={!pro} onChange={(e) => setFImage(e.target.value)} placeholder={pro ? "https://…/masjid.jpg" : "Masjid Pro feature"}
                  className="mt-1 w-full rounded-xl border bg-secondary px-3 py-2.5 text-sm text-foreground" />
              </label>
              <label className="text-xs text-muted-foreground">
                Video URL (YouTube or MP4){pro ? "" : " — 🔒 Masjid Pro"}
                <input value={fVideo} disabled={!pro} onChange={(e) => setFVideo(e.target.value)} placeholder={pro ? "https://youtube.com/watch?v=…" : "Masjid Pro feature"}
                  className="mt-1 w-full rounded-xl border bg-secondary px-3 py-2.5 text-sm text-foreground" />
              </label>
              <label className="text-xs text-muted-foreground">
                About your masjid
                <textarea value={fDesc} onChange={(e) => setFDesc(e.target.value)} maxLength={500} rows={3}
                  placeholder="Welcome message, programs, Jumuah info…"
                  className="mt-1 w-full rounded-xl border bg-secondary px-3 py-2.5 text-sm text-foreground" />
              </label>
              <label className="text-xs text-muted-foreground">
                Address / city
                <input value={fAddress} onChange={(e) => setFAddress(e.target.value)} maxLength={160}
                  placeholder="Street, city, state"
                  className="mt-1 w-full rounded-xl border bg-secondary px-3 py-2.5 text-sm text-foreground" />
              </label>
              <label className="text-xs text-muted-foreground">
                Contact (email or phone)
                <input value={fContact} onChange={(e) => setFContact(e.target.value)} maxLength={120}
                  className="mt-1 w-full rounded-xl border bg-secondary px-3 py-2.5 text-sm text-foreground" />
              </label>
              <div className="grid grid-cols-2 gap-3">
                {timeInput("Jumu'ah iqamah", fJumuah, setFJumuah)}
                <label className="text-xs text-muted-foreground">Donation link / Stripe form (https){plus ? "" : " — 🔒 Masjid Plus"}
                  <input value={fDonation} disabled={!plus} onChange={(e) => setFDonation(e.target.value)} placeholder={plus ? "https://…/donate" : "Masjid Plus feature"} className="mt-1 w-full rounded-xl border bg-secondary px-3 py-2.5 text-sm text-foreground" /></label>
                <label className="col-span-2 text-xs text-muted-foreground">Donation methods (one per line: Label | https://link){plus ? "" : " — 🔒 Masjid Plus"}
                  <textarea value={fDonationMethods} disabled={!plus} onChange={(e) => setFDonationMethods(e.target.value)} rows={3} placeholder={plus ? "Zakat | https://…\nSadaqah | https://…\nBuilding Fund | https://…" : "Masjid Plus feature"} className="mt-1 w-full rounded-xl border bg-secondary px-3 py-2.5 text-sm text-foreground" /></label>
                <label className="text-xs text-muted-foreground">Custom button label{pro ? "" : " — 🔒 Masjid Pro"}
                  <input value={fCustomLabel} disabled={!pro} onChange={(e) => setFCustomLabel(e.target.value)} maxLength={40} placeholder={pro ? "e.g. Programs" : "Masjid Pro feature"} className="mt-1 w-full rounded-xl border bg-secondary px-3 py-2.5 text-sm text-foreground" /></label>
                <label className="text-xs text-muted-foreground">Custom button link (https){pro ? "" : " — 🔒 Masjid Pro"}
                  <input value={fCustomUrl} disabled={!pro} onChange={(e) => setFCustomUrl(e.target.value)} placeholder={pro ? "https://…" : "Masjid Pro feature"} className="mt-1 w-full rounded-xl border bg-secondary px-3 py-2.5 text-sm text-foreground" /></label>
                <label className="text-xs text-muted-foreground">Latitude (for Nearby, optional)
                  <input value={fLat} onChange={(e) => setFLat(e.target.value)} inputMode="decimal" placeholder="40.7128" className="mt-1 w-full rounded-xl border bg-secondary px-3 py-2.5 text-sm text-foreground" /></label>
                <label className="text-xs text-muted-foreground">Longitude (optional)
                  <input value={fLng} onChange={(e) => setFLng(e.target.value)} inputMode="decimal" placeholder="-74.0060" className="mt-1 w-full rounded-xl border bg-secondary px-3 py-2.5 text-sm text-foreground" /></label>
              </div>
              {err && <p className="text-xs text-destructive">{err}</p>}
              <button onClick={submit}
                className="mt-1 w-full rounded-xl bg-primary py-3 font-semibold text-primary-foreground active:scale-[0.98]">
                Create Masjid — Free
              </button>
              <p className="text-center text-[11px] text-muted-foreground">
                Basic listing is free forever. TV signage, logo/colors and timetable are Masjid Pro; donation forms and congregation push are Masjid Plus. Saved on this device; sign in and it is sent to ImanFitness staff for approval.
              </p>
            </div>
          </div>
        </div>
      )}

      {detail && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-background/90 p-3 backdrop-blur-sm sm:p-6" role="dialog" aria-label={`${detail.name} profile`}>
          <div className="mx-auto w-full max-w-3xl overflow-hidden rounded-3xl border bg-card">
            <div className="relative">
              {detail.imageUrl ? <img src={detail.imageUrl} alt={detail.name} className="h-56 w-full object-cover sm:h-72" />
                : <div className="grid h-56 w-full place-items-center bg-gradient-to-br from-primary/70 via-primary/40 to-secondary text-8xl sm:h-72">🕌</div>}
              <button aria-label="Close masjid profile" onClick={() => setDetail(null)} className="absolute right-3 top-3 rounded-full bg-background/85 p-2 text-foreground"><X size={20} /></button>
            </div>
            <div className="p-5 sm:p-7">
              <h3 className="font-display text-3xl text-primary sm:text-4xl">{detail.name}</h3>
              <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground"><MapPin size={14} /> {detail.address || detail.area}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {detail.approved && <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-bold text-primary">Approved Masjid</span>}
                {(ownedIds.includes(detail.id) || (userId && detail.submittedBy === userId)) && <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-primary-foreground">🕌 {detail.name} · Owner</span>}
                {employeeOf.includes(detail.id) && <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-primary-foreground">🕌 {detail.name} · Employee</span>}
              </div>
              {detail.description && <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{detail.description}</p>}
              {detail.contact && <p className="mt-2 text-sm text-muted-foreground">Contact: {detail.contact}</p>}
              {detail.jumuahTime && <p className="mt-2 font-semibold text-primary">🕌 Jumu'ah iqamah: {detail.jumuahTime}</p>}
              <div className="mt-4 flex flex-wrap gap-2">
                <a href={directionsUrl(detail)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 rounded-xl border px-4 py-2.5 text-sm font-semibold text-primary hover:bg-accent"><Navigation size={16} /> Directions</a>
                {(detail.donationMethods?.length ? detail.donationMethods : parseDonationMethods(null, detail.donationUrl)).map((d) => <a key={d.label + d.url} href={d.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground"><HeartHandshake size={16} /> {d.label}</a>)}
                {httpsOnly(detail.customButtonUrl) && <a href={httpsOnly(detail.customButtonUrl)!} target="_blank" rel="noopener noreferrer" className="rounded-xl border border-primary/50 px-4 py-2.5 text-sm font-semibold text-primary hover:bg-accent">{detail.customButtonLabel || "Visit"}</a>}
              </div>
              {youtubeEmbed(detail.videoUrl) ? (
                <div className="mt-5 aspect-video overflow-hidden rounded-2xl border">
                  <iframe title={`${detail.name} video`} src={youtubeEmbed(detail.videoUrl)!} className="h-full w-full" allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowFullScreen />
                </div>
              ) : detail.videoUrl ? (
                <video src={detail.videoUrl} controls className="mt-5 aspect-video w-full rounded-2xl border bg-black" />
              ) : null}
              <h4 className="mt-6 font-display text-2xl">Iqamah Times</h4>
              <div className="mt-3 grid grid-cols-5 gap-2 text-center">
                {Object.entries(detail.iqamah).map(([pname, tme]) => (
                  <div key={pname} className="rounded-2xl bg-secondary px-1 py-4">
                    <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{pname}</p>
                    <p className="font-mono text-base font-bold tabular-nums text-primary sm:text-2xl">{tme}</p>
                  </div>
                ))}
              </div>
              {detail.events.length > 0 && (
                <>
                  <h4 className="mt-6 font-display text-2xl">Announcements & Events</h4>
                  <ul className="mt-2 divide-y">
                    {detail.events.map((e, i) => <li key={i} className="py-2.5 text-sm">{e.imageUrl && <img src={e.imageUrl} alt={e.title} loading="lazy" className="mb-2 max-h-64 w-full rounded-2xl border object-cover" />}<span className="font-semibold">{e.title}</span> <span className="text-muted-foreground">· {e.when}</span></li>)}
                  </ul>
                </>
              )}
              <div className="mt-6">
                {plus ? (
                  <p className="rounded-2xl border border-primary/40 bg-primary/5 p-4 text-sm"><strong className="text-primary">Masjid Plus:</strong> push notifications to your congregation and Stripe donation forms (0% platform fee) are included in your plan. Post announcements in the employee area; congregation push sending is being connected — personal Athan push stays free for everyone.</p>
                ) : (
                  <Locked need="Masjid Plus" feature="Push notifications to your congregation" onUpgrade={onUpgrade} />
                )}
              </div>
              <div className="mt-6 grid gap-2 sm:grid-cols-2">
                <button onClick={() => { pick(detail); }} className="rounded-xl bg-primary py-3 font-semibold text-primary-foreground">Set as Local Masjid</button>
                <button onClick={() => openDisplay(detail)} className="flex items-center justify-center gap-2 rounded-xl border py-3 font-semibold"><MonitorPlay size={18} /> {!pro ? "🔒 TV Display Mode · Masjid Pro" : displayModeEnabled ? "TV Display Mode" : "Enable ImanPad/Clock Mode for Display"}</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {displayMode && (
        <div className="fixed inset-0 z-[60] overflow-hidden bg-background" role="dialog" aria-label={`${displayMode.name} display`}>
          {displayMode.imageUrl && <img src={displayMode.imageUrl} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20" />}
          <DisplaySlides masjid={displayMode} onClose={() => setDisplayMode(null)} main={(
          <div className="relative flex w-full flex-col items-center justify-center gap-6 text-center">
          <p className="text-6xl">🕌</p>
          <h3 className="font-display text-5xl text-primary sm:text-7xl">{displayMode.name}</h3>
          <p className="text-sm uppercase tracking-[0.3em] text-muted-foreground">{displayMode.address || displayMode.area} · Iqamah</p>
          <div className="grid w-full max-w-5xl grid-cols-2 gap-3 sm:grid-cols-5">
            {Object.entries(displayMode.iqamah).map(([pname, tme]) => (
              <div key={pname} className="rounded-3xl border bg-card/90 p-5">
                <p className="text-sm uppercase tracking-widest text-muted-foreground">{pname}</p>
                <p className="mt-1 font-mono text-4xl font-bold tabular-nums text-primary sm:text-5xl">{tme}</p>
              </div>
            ))}
          </div>
          {displayMode.events[0] && <p className="max-w-2xl text-lg text-muted-foreground">📢 {displayMode.events[0].title} · {displayMode.events[0].when}</p>}
          <p className="text-xs tracking-[0.25em] text-primary">IMANFITNESS · MADE BY AL-ISLAM MD</p>
          </div>
          )} />
        </div>
      )}
    </div>
  );
}
