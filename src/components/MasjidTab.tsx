import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { CalendarDays, MapPin, Plus, Search, X } from "lucide-react";

export type Masjid = {
  id: string;
  name: string;
  area: string;
  iqamah: Record<string, string>;
  events: { title: string; when: string }[];
  mine?: boolean;
  /** True only for staff-approved masjids loaded from the database (real UUID). */
  approved?: boolean;
};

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

export function MasjidTab({ onSetLocal, canAdd = false }: { onSetLocal?: (m: Masjid | null) => void; canAdd?: boolean }) {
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
    setChoice(localStorage.getItem(LS_CHOICE));
    void supabase.from("masjids").select("id,name,area,iqamah,event,masjid_events(title,when_text)").eq("status", "approved").then(({ data, error }) => {
      setLoading(false);
      if (error) { setLoadError("Masjids could not load. Check your connection and reopen this tab."); return; }
      setApproved((data ?? []).map((r) => ({ id: r.id, name: r.name, area: r.area, approved: true, iqamah: (r.iqamah ?? {}) as Record<string, string>, events: [...(r.event ? [{ title: r.event, when: "See notice board" }] : []), ...r.masjid_events.map(e => ({ title: e.title, when: e.when_text }))] })));
    });
    void supabase.auth.getUser().then(({ data }) => setUserId(data.user?.id ?? null));
    const { data: authSub } = supabase.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null));
    return () => authSub.subscription.unsubscribe();
  }, []);
  const [approved, setApproved] = useState<Masjid[]>([]);
  useEffect(() => {
    if (!userId) { setMyRequests({}); setEmployeeOf([]); return; }
    void supabase.from("masjid_employee_requests").select("masjid_id,status,created_at").eq("user_id", userId).order("created_at", { ascending: false }).then(({ data }) => {
      const latest: Record<string, string> = {};
      for (const r of data ?? []) if (!(r.masjid_id in latest)) latest[r.masjid_id] = r.status;
      setMyRequests(latest);
    });
    void supabase.from("masjid_employees").select("masjid_id").eq("user_id", userId).then(({ data }) => {
      setEmployeeOf((data ?? []).map((r) => r.masjid_id));
    });
  }, [userId]);
  const [sent, setSent] = useState("");

  const all = useMemo(() => [...approved, ...mine], [approved, mine]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return all;
    return all.filter((m) => m.name.toLowerCase().includes(q) || m.area.toLowerCase().includes(q));
  }, [all, query]);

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
    if (!canAdd) return;
    const name = fName.trim();
    if (!name) return setErr("Masjid name is required.");
    if (name.length > 80) return setErr("Name must be under 80 characters.");
    if (fArea.trim().length > 80) return setErr("Area must be under 80 characters.");
    const m: Masjid = {
      id: crypto.randomUUID(),
      name,
      area: fArea.trim() || "My area",
      iqamah: {
        Fajr: fFajr || "—", Dhuhr: fDhuhr || "—", Asr: fAsr || "—",
        Maghrib: fMaghrib || "—", Isha: fIsha || "—",
      },
      events: fEvent.trim() ? [{ title: fEvent.trim().slice(0, 120), when: "See notice board" }] : [],
      mine: true,
    };
    void supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return setSent("Saved on this device. Sign in to send it to ImanFitness for approval.");
      const { error } = await supabase.from("masjids").insert({ name: m.name, area: m.area, iqamah: m.iqamah, event: fEvent.trim().slice(0, 120) || null });
      setSent(error ? "Couldn't send for approval. Try again later." : "Sent to ImanFitness for review — it appears for everyone once approved.");
    });
    const next = [...mine, m];
    setMine(next);
    localStorage.setItem(LS_MINE, JSON.stringify(next));
    setFormOpen(false); setErr("");
    setFName(""); setFArea(""); setFFajr(""); setFDhuhr(""); setFAsr(""); setFMaghrib(""); setFIsha(""); setFEvent("");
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
      <button onClick={() => (canAdd ? setFormOpen(true) : alert("Adding a Masjid requires Basic. Open Settings → Premium."))}
        className="glow flex w-full items-center justify-center gap-2 rounded-2xl bg-primary py-4 text-base font-bold text-primary-foreground active:scale-[0.98]">
        <Plus size={20} /> Add Your Masjid to ImanFitness{!canAdd && " 🔒"}
      </button>
      {sent && <p role="status" className="text-center text-sm text-primary">{sent}</p>}

      <Link to="/staff"
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-primary/50 bg-card py-3.5 text-sm font-semibold text-primary hover:bg-accent active:scale-[0.98]">
        Masjid employee? Open employee area
      </Link>

      <label className="flex items-center gap-2 rounded-2xl border bg-card px-4 py-3">
        <Search size={18} className="shrink-0 text-muted-foreground" />
        <input value={query} onChange={(e) => setQuery(e.target.value)}
          placeholder="Local Masjids Near Me — search by name or area…"
          className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
      </label>

      <div className="flex flex-col gap-4">
        {loading && <p className="rounded-2xl border bg-card p-5 text-center text-sm text-muted-foreground">Loading masjids…</p>}
        {loadError && <p role="alert" className="rounded-2xl border border-destructive/40 bg-card p-5 text-center text-sm text-destructive">{loadError}</p>}
        {!loading && !loadError && filtered.length === 0 && (
          <div className="rounded-2xl border bg-card p-6 text-center">
            <p className="font-display text-xl">No masjids yet</p>
            <p className="mt-2 text-sm text-muted-foreground">
              {query ? `No masjids match “${query}”. Try another search, or add yours above.` : "Real masjids will appear here once they are added and approved. Tap “Add Your Masjid” above to add yours — ImanFitness staff review it before it shows for everyone."}
            </p>
          </div>
        )}
        {filtered.map((m) => (
          <article key={m.id} className={`rounded-2xl border bg-card p-5 ${choice === m.id ? "border-primary glow" : ""}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-xl">{m.name}</h3>
                <p className="flex items-center gap-1 text-xs text-muted-foreground"><MapPin size={12} /> {m.area}</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {m.approved && <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary">Approved</span>}
                  {m.mine && <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">On this device</span>}
                  {employeeOf.includes(m.id) && <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary-foreground">You are an employee</span>}
                  {myRequests[m.id] === "pending" && !employeeOf.includes(m.id) && <span className="rounded-full border border-primary/50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary">Request pending</span>}
                  {myRequests[m.id] === "declined" && !employeeOf.includes(m.id) && <span className="rounded-full border border-destructive/50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-destructive">Request declined</span>}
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
              <p className="font-semibold">{e.title}</p>
              <p className="text-xs text-muted-foreground">{e.masjid} · {e.when}</p>
            </li>
          ))}
        </ul>
      </section>

      <p className="text-center text-xs text-muted-foreground">
        Only real, staff-approved masjids are listed — add yours above.
      </p>

      {formOpen && canAdd && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-background/80 p-4 backdrop-blur-sm sm:items-center">
          <div className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-2xl border bg-card p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl">Add Your Masjid</h3>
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
              {err && <p className="text-xs text-destructive">{err}</p>}
              <button onClick={submit}
                className="mt-1 w-full rounded-xl bg-primary py-3 font-semibold text-primary-foreground active:scale-[0.98]">
                Register Masjid
              </button>
              <p className="text-center text-[11px] text-muted-foreground">
                Saved on this device. Sign in and it is also sent to ImanFitness staff for approval.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
