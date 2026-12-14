import { useEffect, useMemo, useRef, useState } from "react";
import { Flame, Plus, Trash2, Users, Sparkles, Sprout, Trophy, HeartHandshake, CalendarDays, BarChart3 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { InviteCenter } from "@/components/InviteCenter";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;
const PRAYER_NAMES = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;
type PrayerState = "ontime" | "late" | "missed";
type DayRec = {
  prayers: Record<string, PrayerState>;
  habits: Record<string, boolean | number>;
  adhkar: Record<string, boolean>;
  dhikr: number;
  sabr?: boolean;
};
type HabitType = "check" | "count" | "minutes" | "pages";
type Habit = {
  id: string; name: string; icon: string; type?: HabitType; goal?: number;
  days?: number[]; reminder?: string; color?: string; archived?: boolean;
};
const habitGoal = (h: Habit) => Math.max(1, h.goal ?? 1);
const habitValue = (r: DayRec | undefined, h: Habit) => {
  const v = r?.habits[h.id];
  return v === true ? habitGoal(h) : typeof v === "number" ? v : 0;
};
const habitDone = (r: DayRec | undefined, h: Habit) => habitValue(r, h) >= habitGoal(h);
const habitScheduled = (h: Habit, d = new Date()) => !h.archived && (!h.days?.length || h.days.includes(d.getDay()));
type FamilyInfo = { circleId: string; code: string; name: string; displayName: string; share: boolean };
type TrackerState = {
  days: Record<string, DayRec>;
  habits: Habit[];
  dhikrBase: number;
  dhikrStart: string;
  tasbihSynced: number;
  family: FamilyInfo | null;
  savedAt: number;
};
const KEY = "imanfitness-tracker-v1";
const ADHKAR = [
  "Ayat al-Kursi", "SubhanAllah x33", "Alhamdulillah x33", "Allahu Akbar x33",
  "La ilaha illallah (10x Fajr/Maghrib)", "Sayyidul Istighfar", "Three Quls (3x Fajr/Maghrib)",
];
const PRESETS: Habit[] = [
  { id: "fajr-ontime", name: "Fajr on time", icon: "🌅" },
  { id: "quran", name: "Read Quran", icon: "📖" },
  { id: "exercise", name: "Exercise", icon: "🏃" },
];
const emptyDay = (): DayRec => ({ prayers: {}, habits: {}, adhkar: {}, dhikr: 0 });
const dateKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const prayersDone = (r?: DayRec) => PRAYER_NAMES.filter((p) => r?.prayers[p] === "ontime" || r?.prayers[p] === "late").length;
const isGolden = (r: DayRec | undefined, habits: Habit[]) =>
  !!r && prayersDone(r) === 5 && habits.filter((h) => !h.archived).every((h) => habitDone(r, h));

function loadState(): TrackerState {
  const base: TrackerState = {
    days: {}, habits: PRESETS, dhikrBase: 100, dhikrStart: dateKey(new Date()),
    tasbihSynced: 0, family: null, savedAt: 0,
  };
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...base, ...(JSON.parse(raw) as TrackerState) };
  } catch { /* ignore */ }
  return base;
}

export function TrackerHomeCard({ onOpen }: { onOpen: () => void }) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const bump = () => setTick((t) => t + 1);
    window.addEventListener("focus", bump);
    window.addEventListener("imanfitness-tracker", bump);
    return () => { window.removeEventListener("focus", bump); window.removeEventListener("imanfitness-tracker", bump); };
  }, []);
  void tick;
  let s: TrackerState;
  try { s = loadState(); } catch { return null; }
  const today = s.days[dateKey(new Date())];
  const done = prayersDone(today);
  const habitsDone = s.habits.filter((h) => !h.archived && habitDone(today, h)).length;
  let streak = 0;
  for (let i = 0; i < 365; i++) {
    const r = s.days[dateKey(addDays(new Date(), -i))];
    if (r && (prayersDone(r) === 5 || r.sabr)) streak++;
    else if (i === 0) continue;
    else break;
  }
  return (
    <button onClick={onOpen} className="w-full rounded-2xl border border-primary/50 bg-secondary p-4 text-left">
      <span className="flex items-center justify-between">
        <span className="font-display text-lg text-primary">📿 Tracker — streak & habits</span>
        <span className={`flex items-center gap-1 font-bold ${streak >= 8 ? "text-purple-500" : "text-orange-500"}`}>
          <Flame size={18} /> {streak}
        </span>
      </span>
      <span className="mt-1 block text-xs text-muted-foreground">
        Prayers {done}/5 · Habits {habitsDone}/{s.habits.filter((h) => !h.archived).length} · Dhikr {today?.dhikr ?? 0} today — tap to check off. Everything free.
      </span>
      <span className="mt-1 block text-[11px] text-muted-foreground">
        Widget tip: add ImanFitness to your home screen (browser menu → Add to Home screen) for one-tap access.
      </span>
    </button>
  );
}

export function TrackerTab({ userId, userName }: { userId?: string; userName?: string }) {
  const [state, setState] = useState<TrackerState>(() => loadState());
  const [view, setView] = useState<"today" | "week" | "month">("today");
  const [page, setPage] = useState<"overview" | "prayer" | "habits" | "dhikr" | "family" | "oasis" | "invites">("overview");
  const [newHabit, setNewHabit] = useState("");
  const [habitIcon, setHabitIcon] = useState("⭐");
  const [habitType, setHabitType] = useState<HabitType>("check");
  const [habitGoalInput, setHabitGoalInput] = useState(1);
  const [habitDays, setHabitDays] = useState<number[]>([]);
  const [habitReminder, setHabitReminder] = useState("");
  const [habitColor, setHabitColor] = useState("#10b981");
  const [editingHabit, setEditingHabit] = useState<string | null>(null);
  const reminderFired = useRef(new Set<string>());
  const [syncMsg, setSyncMsg] = useState("");
  const [members, setMembers] = useState<Array<{ user_id: string; display_name: string; today: { prayers?: number; dhikr?: number; golden?: boolean }; month_points: number }>>([]);
  const [duas, setDuas] = useState<Array<{ id: string; display_name: string; text: string }>>([]);
  const [duaText, setDuaText] = useState("");
  const [famName, setFamName] = useState("");
  const [joinCode, setJoinCode] = useState(() => {
    try {
      const q = new URLSearchParams(window.location.search);
      return (q.get("family") || localStorage.getItem("pendingFamilyCode") || "").toUpperCase();
    } catch { return ""; }
  });
  const [displayName, setDisplayName] = useState(userName?.split("@")[0] ?? "");
  const loadedRemote = useRef(false);

  const todayKey = dateKey(new Date());
  const today = state.days[todayKey] ?? emptyDay();
  const isFriday = new Date().getDay() === 5;

  const save = (next: TrackerState) => {
    const stamped = { ...next, savedAt: Date.now() };
    setState(stamped);
    localStorage.setItem(KEY, JSON.stringify(stamped));
    window.dispatchEvent(new Event("imanfitness-tracker"));
  };
  const updateDay = (fn: (r: DayRec) => DayRec, key = todayKey) => {
    const rec = fn({ ...(state.days[key] ?? emptyDay()) });
    save({ ...state, days: { ...state.days, [key]: rec } });
  };

  // Supabase sync (signed-in): pull once, then push debounced.
  useEffect(() => {
    if (!userId || loadedRemote.current) return;
    loadedRemote.current = true;
    void db.from("tracker_state").select("data").eq("user_id", userId).maybeSingle()
      .then(({ data, error }: { data: { data: TrackerState } | null; error: unknown }) => {
        if (error) { setSyncMsg("Saved on this device. Sign-in sync unavailable right now."); return; }
        if (data?.data && (data.data.savedAt ?? 0) > loadState().savedAt) {
          setState(data.data);
          localStorage.setItem(KEY, JSON.stringify(data.data));
          setSyncMsg("Synced from your account ✓");
        } else setSyncMsg("Syncing to your account ✓");
      });
  }, [userId]);
  useEffect(() => {
    if (!userId || !loadedRemote.current) return;
    const id = setTimeout(() => {
      void db.from("tracker_state").upsert({ user_id: userId, data: state, updated_at: new Date().toISOString() });
    }, 1200);
    return () => clearTimeout(id);
  }, [state, userId]);

  useEffect(() => {
    const id = setInterval(() => {
      const now = new Date();
      const hm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      for (const h of state.habits) {
        if (!h.reminder || h.reminder !== hm || !habitScheduled(h, now)) continue;
        if (habitDone(state.days[todayKey], h)) continue;
        const key = `${h.id}-${todayKey}-${hm}`;
        if (reminderFired.current.has(key)) continue;
        reminderFired.current.add(key);
        if ("Notification" in window && Notification.permission === "granted") {
          try { new Notification(`Tracker reminder: ${h.icon} ${h.name}`, { body: "Time for your custom tracker goal." }); } catch { /* ignore */ }
        }
        navigator.vibrate?.([150, 80, 150]);
      }
    }, 20000);
    return () => clearInterval(id);
  }, [state.habits, state.days, todayKey]);

  const streak = useMemo(() => {
    let n = 0;
    for (let i = 0; i < 365; i++) {
      const r = state.days[dateKey(addDays(new Date(), -i))];
      if (r && (prayersDone(r) === 5 || r.sabr)) n++;
      else if (i === 0) continue;
      else break;
    }
    return n;
  }, [state]);
  const goldenDays = useMemo(
    () => Object.values(state.days).filter((r) => isGolden(r, state.habits)).length,
    [state],
  );
  const goldenToday = isGolden(today, state.habits);
  const sabrUsedThisMonth = Object.entries(state.days).some(
    ([k, r]) => r.sabr && k.startsWith(todayKey.slice(0, 7)),
  );
  const weeksSince = Math.max(0, Math.floor((Date.now() - new Date(state.dhikrStart).getTime()) / (7 * 86400000)));
  const dhikrGoal = state.dhikrBase + weeksSince * 33;
  const weekDhikr = Array.from({ length: 7 }, (_, i) => state.days[dateKey(addDays(new Date(), -i))]?.dhikr ?? 0)
    .reduce((a, b) => a + b, 0);
  const monthPoints = Object.entries(state.days)
    .filter(([k]) => k.startsWith(todayKey.slice(0, 7)))
    .reduce((sum, [, r]) => sum + prayersDone(r) * 10 + state.habits.filter((h) => habitDone(r, h)).length * 5 + Math.floor(r.dhikr / 10), 0);

  const analysis = useMemo(() => {
    const last30 = Array.from({ length: 30 }, (_, i) => state.days[dateKey(addDays(new Date(), -i))]);
    const prayerPct = PRAYER_NAMES.map((p) => ({
      name: p,
      pct: Math.round((last30.filter((r) => r?.prayers[p] === "ontime" || r?.prayers[p] === "late").length / 30) * 100),
    }));
    const habitPct = state.habits.filter((h) => !h.archived).map((h) => ({
      name: `${h.icon} ${h.name}`,
      pct: Math.round((last30.filter((r) => habitDone(r, h)).length / 30) * 100),
    }));
    return { prayerPct, habitPct };
  }, [state]);
  const weakest = [...analysis.prayerPct, ...analysis.habitPct].sort((a, b) => a.pct - b.pct)[0];
  const strongest = [...analysis.prayerPct, ...analysis.habitPct].sort((a, b) => b.pct - a.pct)[0];

  const setPrayer = (p: string, v: PrayerState) =>
    updateDay((r) => ({ ...r, prayers: { ...r.prayers, [p]: r.prayers[p] === v ? undefined as unknown as PrayerState : v } }));
  const addDhikr = (n: number) => updateDay((r) => ({ ...r, dhikr: Math.max(0, r.dhikr + n) }));
  const syncTasbih = () => {
    const tasbih = Number(localStorage.getItem("tasbih") ?? 0);
    const delta = tasbih - state.tasbihSynced;
    if (delta > 0) {
      save({
        ...state, tasbihSynced: tasbih,
        days: { ...state.days, [todayKey]: { ...today, dhikr: today.dhikr + delta } },
      });
      setSyncMsg(`Added ${delta} from your Tasbih counter ✓`);
    } else setSyncMsg("Tasbih counter already counted. Tap Tasbih on Prayer tab, then sync again.");
  };
  const useSabrDay = () => {
    if (sabrUsedThisMonth) return;
    const yesterdayKey = dateKey(addDays(new Date(), -1));
    const y = state.days[yesterdayKey];
    const target = y && prayersDone(y) < 5 && !y.sabr ? yesterdayKey : todayKey;
    updateDay((r) => ({ ...r, sabr: true }), target);
    setSyncMsg("Sabr Day used — your streak is saved, free once a month 🤲");
  };

  // Family circle
  const loadFamily = async (circleId: string) => {
    const { data: m } = await db.from("family_members").select("user_id,display_name,today,month_points").eq("circle_id", circleId);
    if (m) setMembers(m);
    const { data: d } = await db.from("family_duas").select("id,display_name,text").eq("circle_id", circleId)
      .order("created_at", { ascending: false }).limit(20);
    if (d) setDuas(d);
  };
  useEffect(() => {
    if (state.family && userId) void loadFamily(state.family.circleId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.family?.circleId, userId]);
  useEffect(() => {
    const fam = state.family;
    if (!fam || !userId || !fam.share) return;
    const id = setTimeout(() => {
      void db.from("family_members").upsert({
        circle_id: fam.circleId, user_id: userId, display_name: fam.displayName,
        today: { prayers: prayersDone(today), dhikr: today.dhikr, golden: goldenToday },
        month_points: monthPoints, updated_at: new Date().toISOString(),
      }).then(() => loadFamily(fam.circleId));
    }, 1500);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.days, state.family, userId]);

  const createFamily = async () => {
    if (!userId) { setSyncMsg("Sign in (Settings → Profile) to create a family circle."); return; }
    const code = Math.random().toString(36).slice(2, 8).toUpperCase();
    const name = famName.trim() || "Our Family";
    const dn = displayName.trim() || "Member";
    const { data, error } = await db.from("family_circles")
      .insert({ code, name, owner_id: userId }).select("id").single();
    if (error || !data) { setSyncMsg("Could not create family circle. Try again."); return; }
    await db.from("family_members").insert({ circle_id: data.id, user_id: userId, display_name: dn });
    save({ ...state, family: { circleId: data.id, code, name, displayName: dn, share: true } });
    setSyncMsg(`Family circle created. Share code ${code} with family.`);
  };
  const joinFamily = async () => {
    if (!userId) { setSyncMsg("Sign in (Settings → Profile) to join a family circle."); return; }
    const code = joinCode.trim().toUpperCase();
    const { data } = await db.from("family_circles").select("id,name,code").eq("code", code).maybeSingle();
    if (!data) { setSyncMsg("No family circle with that code."); return; }
    const dn = displayName.trim() || "Member";
    await db.from("family_members").upsert({ circle_id: data.id, user_id: userId, display_name: dn });
    save({ ...state, family: { circleId: data.id, code: data.code, name: data.name, displayName: dn, share: true } });
    setSyncMsg(`Joined ${data.name} ✓`);
  };
  const postDua = async () => {
    const fam = state.family;
    if (!fam || !userId || !duaText.trim()) return;
    await db.from("family_duas").insert({
      circle_id: fam.circleId, user_id: userId, display_name: fam.displayName, text: duaText.trim().slice(0, 280),
    });
    setDuaText("");
    void loadFamily(fam.circleId);
  };

  const badges = [
    { label: "3-day streak", got: streak >= 3 }, { label: "7-day streak", got: streak >= 7 },
    { label: "Purple flame (8+)", got: streak >= 8 }, { label: "30-day streak", got: streak >= 30 },
    { label: "First golden day", got: goldenDays >= 1 }, { label: "7 golden days", got: goldenDays >= 7 },
    { label: "1,000 dhikr week", got: weekDhikr >= 1000 },
  ];
  const oasisPlants = Math.min(24, goldenDays);
  const communityDhikr = members.reduce((a, m) => a + (m.today?.dhikr ?? 0), 0);

  const dayCell = (d: Date) => {
    const k = dateKey(d);
    const r = state.days[k];
    const done = prayersDone(r);
    const gold = isGolden(r, state.habits);
    return (
      <div key={k} className={`rounded-xl border p-2 text-center ${gold ? "border-yellow-400 bg-yellow-400/20" : k === todayKey ? "border-primary" : ""}`}>
        <p className="text-[11px] text-muted-foreground">{d.toLocaleDateString(undefined, { weekday: "short" })}</p>
        <p className="font-bold">{d.getDate()}</p>
        <p className="text-[11px]">{gold ? "🌟 Golden" : r?.sabr ? "🤲 Sabr" : `${done}/5`}</p>
      </div>
    );
  };
  const monthDays = useMemo(() => {
    const now = new Date();
    const first = new Date(now.getFullYear(), now.getMonth(), 1);
    const count = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    return Array.from({ length: count }, (_, i) => addDays(first, i));
  }, []);

  return (
    <div className="flex flex-col gap-5">
      <section className={`rounded-2xl border p-5 text-center ${goldenToday ? "border-yellow-400 bg-yellow-400/15" : "bg-card"}`}>
        <h2 className="font-display text-2xl text-primary">📿 Iman Tracker</h2>
        <p className="mt-1 text-sm text-muted-foreground">Prayers, habits, dhikr & family — everything free, no premium.</p>
        <div className="mt-3 flex items-center justify-center gap-6">
          <span className={`flex items-center gap-1 text-2xl font-bold ${streak >= 8 ? "text-purple-500" : "text-orange-500"}`}>
            <Flame size={28} /> {streak} day streak{streak >= 8 ? " 💜" : ""}
          </span>
          <span className="text-sm">🌟 {goldenDays} golden days</span>
        </div>
        {goldenToday && <p className="mt-2 font-bold text-yellow-600">🌟 Golden Day! All prayers + habits done. Alhamdulillah!</p>}
        <button onClick={useSabrDay} disabled={sabrUsedThisMonth}
          className="mt-3 rounded-xl border border-primary px-4 py-2 text-sm font-semibold text-primary disabled:opacity-40">
          {sabrUsedThisMonth ? "Sabr Day used this month" : "🤲 Use Sabr Day (free streak save, 1/month)"}
        </button>
        {syncMsg && <p className="mt-2 text-xs text-muted-foreground">{syncMsg}</p>}
        {!userId && <p className="mt-1 text-xs text-muted-foreground">Saved on this device. Sign in to sync + use family circle.</p>}
      </section>

      <nav aria-label="Tracker pages" className="flex gap-1 overflow-x-auto pb-1">
        {([["overview", "🏠 Overview"], ["prayer", "🕌 Prayer"], ["habits", "🌱 Habits/Custom"], ["dhikr", "📿 Dhikr"], ["family", "👨‍👩‍👧 Family"], ["oasis", "🌴 Oasis/Analysis"], ["invites", "💌 Invites"]] as const).map(([id, label]) => (
          <button key={id} onClick={() => setPage(id)} aria-pressed={page === id}
            className={`shrink-0 rounded-full border px-3 py-2 text-xs font-semibold ${page === id ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground"}`}>
            {label}
          </button>
        ))}
      </nav>
      {(page === "overview") && (<>
      <div className="grid grid-cols-3 gap-2 rounded-xl border p-1">
        {(["today", "week", "month"] as const).map((v) => (
          <button key={v} onClick={() => setView(v)}
            className={`rounded-lg py-2 text-sm font-semibold capitalize ${view === v ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>
            {v}
          </button>
        ))}
      </div>
      {view === "week" && (
        <section className="rounded-2xl border bg-card p-4">
          <h3 className="mb-3 flex items-center gap-2 font-display text-xl"><CalendarDays size={18} /> This week</h3>
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: 7 }, (_, i) => dayCell(addDays(new Date(), i - 6)))}
          </div>
        </section>
      )}
      {view === "month" && (
        <section className="rounded-2xl border bg-card p-4">
          <h3 className="mb-3 flex items-center gap-2 font-display text-xl"><CalendarDays size={18} /> {new Date().toLocaleDateString(undefined, { month: "long", year: "numeric" })}</h3>
          <div className="grid grid-cols-7 gap-1">{monthDays.map(dayCell)}</div>
        </section>
      )}

      </>)}
      {(page === "prayer") && (<>
      <section className="rounded-2xl border bg-card p-5">
        <h3 className="font-display text-xl">🕌 Prayers today {isFriday ? "· Jumu'ah Friday" : ""}</h3>
        <ul className="mt-3 flex flex-col gap-2">
          {PRAYER_NAMES.map((p) => {
            const label = p === "Dhuhr" && isFriday ? "Jumu'ah" : p;
            const cur = today.prayers[p];
            return (
              <li key={p} className="flex items-center gap-2">
                <span className="w-20 font-semibold">{label}</span>
                {(["ontime", "late", "missed"] as PrayerState[]).map((v) => (
                  <button key={v} onClick={() => setPrayer(p, v)} aria-pressed={cur === v}
                    className={`flex-1 rounded-lg border py-2 text-xs font-semibold capitalize ${
                      cur === v
                        ? v === "ontime" ? "border-primary bg-primary text-primary-foreground"
                          : v === "late" ? "border-yellow-500 bg-yellow-500/20" : "border-destructive bg-destructive/15"
                        : "text-muted-foreground"}`}>
                    {v === "ontime" ? "✓ On time" : v}
                  </button>
                ))}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="rounded-2xl border bg-card p-5">
        <h3 className="font-display text-xl">🤲 Adhkar after prayer</h3>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {ADHKAR.map((a) => (
            <li key={a}>
              <button onClick={() => updateDay((r) => ({ ...r, adhkar: { ...r.adhkar, [a]: !r.adhkar[a] } }))}
                aria-pressed={!!today.adhkar[a]}
                className={`w-full rounded-xl border p-3 text-left text-sm ${today.adhkar[a] ? "border-primary bg-accent text-primary" : ""}`}>
                {today.adhkar[a] ? "✓ " : ""}{a}
              </button>
            </li>
          ))}
        </ul>
      </section>
      </>)}
      {(page === "habits") && (<>
      <section className="rounded-2xl border bg-card p-5">
        <h3 className="font-display text-xl">🌱 Custom things to track</h3>
        <p className="mt-1 text-xs text-muted-foreground">Track anything: check-off, count, minutes or pages — your goal, days, reminder and color. All free.</p>
        <ul className="mt-3 flex flex-col gap-2">
          {state.habits.filter((h) => !h.archived).map((h) => {
            const val = habitValue(today, h);
            const goal = habitGoal(h);
            const done = val >= goal;
            const scheduled = habitScheduled(h);
            const setVal = (v: number) => updateDay((r) => ({ ...r, habits: { ...r.habits, [h.id]: Math.max(0, v) } }));
            return (
              <li key={h.id} className={`rounded-xl border p-3 ${done ? "bg-accent" : ""}`} style={{ borderColor: h.color || undefined }}>
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: h.color || "#10b981" }} />
                  <span className="flex-1 text-sm font-semibold">{done ? "✓ " : ""}{h.icon} {h.name}
                    <span className="block text-[11px] font-normal text-muted-foreground">
                      {h.type ?? "check"} · goal {goal}{h.type === "minutes" ? " min" : h.type === "pages" ? " pages" : ""}
                      {h.days?.length ? ` · ${h.days.map((d) => ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][d]).join(" ")}` : " · every day"}
                      {h.reminder ? ` · 🔔 ${h.reminder}` : ""}{scheduled ? "" : " · not today"}
                    </span>
                  </span>
                  <button aria-label={`Edit ${h.name}`} className="text-xs text-primary underline"
                    onClick={() => {
                      setEditingHabit(h.id); setNewHabit(h.name); setHabitIcon(h.icon);
                      setHabitType(h.type ?? "check"); setHabitGoalInput(goal);
                      setHabitDays(h.days ?? []); setHabitReminder(h.reminder ?? "");
                      setHabitColor(h.color ?? "#10b981");
                    }}>Edit</button>
                  <button aria-label={`Archive ${h.name}`} className="text-xs text-muted-foreground underline"
                    onClick={() => save({ ...state, habits: state.habits.map((x) => x.id === h.id ? { ...x, archived: true } : x) })}>Archive</button>
                  <button aria-label={`Delete ${h.name}`}
                    onClick={() => save({ ...state, habits: state.habits.filter((x) => x.id !== h.id) })}
                    className="text-muted-foreground hover:text-destructive"><Trash2 size={16} /></button>
                </div>
                {(h.type ?? "check") === "check" ? (
                  <button onClick={() => setVal(done ? 0 : goal)} aria-pressed={done}
                    className={`mt-2 w-full rounded-lg border py-2 text-sm font-semibold ${done ? "border-primary bg-primary text-primary-foreground" : ""}`}>
                    {done ? "✓ Done today" : "Check off"}
                  </button>
                ) : (
                  <div className="mt-2">
                    <div className="flex items-center gap-2">
                      <button aria-label={`Less ${h.name}`} onClick={() => setVal(val - 1)} className="rounded-lg border px-3 py-2 font-bold">−</button>
                      <span className="flex-1 text-center font-mono font-bold">{val} / {goal} {h.type === "minutes" ? "min" : h.type === "pages" ? "pages" : ""}</span>
                      <button aria-label={`More ${h.name}`} onClick={() => setVal(val + 1)} className="rounded-lg bg-primary px-3 py-2 font-bold text-primary-foreground">+</button>
                      {h.type === "minutes" && <button onClick={() => setVal(val + 5)} className="rounded-lg border px-2 py-2 text-xs">+5</button>}
                      {h.type === "pages" && <button onClick={() => setVal(val + 5)} className="rounded-lg border px-2 py-2 text-xs">+5</button>}
                    </div>
                    <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-secondary">
                      <div className="h-full" style={{ width: `${Math.min(100, (val / goal) * 100)}%`, background: h.color || "#10b981" }} />
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        {state.habits.some((h) => h.archived) && (
          <div className="mt-2 flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
            Archived:
            {state.habits.filter((h) => h.archived).map((h) => (
              <button key={h.id} className="rounded-full border px-2 py-1"
                onClick={() => save({ ...state, habits: state.habits.map((x) => x.id === h.id ? { ...x, archived: false } : x) })}>
                {h.icon} {h.name} · restore
              </button>
            ))}
          </div>
        )}
        <div className="mt-4 rounded-xl border p-3">
          <p className="text-sm font-bold">{editingHabit ? "Edit tracker item" : "Add custom tracker item"}</p>
          <div className="mt-2 flex gap-2">
            <input value={habitIcon} onChange={(e) => setHabitIcon(e.target.value.slice(0, 4))} aria-label="Icon emoji"
              className="w-14 rounded-xl border bg-background px-2 py-2 text-center text-lg" />
            <input value={newHabit} onChange={(e) => setNewHabit(e.target.value)} maxLength={40}
              placeholder="Name (e.g. Quran pages, Push-ups, Study)" className="flex-1 rounded-xl border bg-background px-3 py-2 text-sm" />
          </div>
          <div className="mt-2 flex flex-wrap gap-1">
            {["⭐","📖","🤲","🏃","💧","🧠","✍️","🌅","🕌","💪","📿","❤️"].map((e) => (
              <button key={e} onClick={() => setHabitIcon(e)} className={`rounded-lg border px-2 py-1 ${habitIcon === e ? "border-primary bg-accent" : ""}`}>{e}</button>
            ))}
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <label className="text-xs text-muted-foreground">Type
              <select value={habitType} onChange={(e) => setHabitType(e.target.value as HabitType)}
                className="mt-1 w-full rounded-lg border bg-background px-2 py-2 text-sm">
                <option value="check">✓ Check-off</option>
                <option value="count">🔢 Count</option>
                <option value="minutes">⏱ Minutes</option>
                <option value="pages">📄 Pages</option>
              </select>
            </label>
            <label className="text-xs text-muted-foreground">Daily goal
              <input type="number" min={1} max={10000} value={habitGoalInput}
                onChange={(e) => setHabitGoalInput(Math.max(1, Number(e.target.value) || 1))}
                className="mt-1 w-full rounded-lg border bg-background px-2 py-2 text-sm" />
            </label>
            <label className="text-xs text-muted-foreground">Reminder time (optional)
              <input type="time" value={habitReminder} onChange={(e) => setHabitReminder(e.target.value)}
                className="mt-1 w-full rounded-lg border bg-background px-2 py-2 text-sm" />
            </label>
            <label className="text-xs text-muted-foreground">Color
              <span className="mt-1 flex gap-1">
                {["#10b981","#f59e0b","#8b5cf6","#ec4899","#3b82f6","#ef4444"].map((c) => (
                  <button key={c} aria-label={`Color ${c}`} onClick={() => setHabitColor(c)}
                    className={`h-8 w-8 rounded-full ${habitColor === c ? "ring-2 ring-primary ring-offset-2" : ""}`}
                    style={{ background: c }} />
                ))}
              </span>
            </label>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Schedule days (none = every day)</p>
          <div className="mt-1 flex gap-1">
            {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map((d, i) => (
              <button key={d} aria-pressed={habitDays.includes(i)}
                onClick={() => setHabitDays(habitDays.includes(i) ? habitDays.filter((x) => x !== i) : [...habitDays, i].sort())}
                className={`flex-1 rounded-lg border py-1.5 text-[11px] font-semibold ${habitDays.includes(i) ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground"}`}>
                {d}
              </button>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <button onClick={() => {
              const name = newHabit.trim();
              if (!name) return;
              const item: Habit = {
                id: editingHabit ?? `h-${Date.now()}`, name, icon: habitIcon || "⭐",
                type: habitType, goal: habitType === "check" ? 1 : habitGoalInput,
                days: habitDays, reminder: habitReminder || undefined, color: habitColor,
              };
              save({ ...state, habits: editingHabit
                ? state.habits.map((x) => x.id === editingHabit ? { ...x, ...item } : x)
                : [...state.habits, item] });
              setNewHabit(""); setEditingHabit(null); setHabitDays([]); setHabitReminder("");
            }} className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-primary py-2.5 text-sm font-semibold text-primary-foreground">
              <Plus size={16} /> {editingHabit ? "Save changes" : "Add tracker item"}
            </button>
            {editingHabit && (
              <button onClick={() => { setEditingHabit(null); setNewHabit(""); }}
                className="rounded-xl border px-3 py-2.5 text-sm">Cancel</button>
            )}
          </div>
        </div>
        <div className="mt-2 flex flex-wrap gap-1">
          {PRESETS.filter((p) => !state.habits.some((h) => h.id === p.id)).map((p) => (
            <button key={p.id} onClick={() => save({ ...state, habits: [...state.habits, p] })}
              className="rounded-full border px-2 py-1 text-xs">+ {p.icon} {p.name}</button>
          ))}
          {[
            { id: "quran-pages", name: "Quran pages", icon: "📖", type: "pages" as HabitType, goal: 5 },
            { id: "study-minutes", name: "Study minutes", icon: "🧠", type: "minutes" as HabitType, goal: 30 },
            { id: "water", name: "Glasses of water", icon: "💧", type: "count" as HabitType, goal: 8 },
          ].filter((p) => !state.habits.some((h) => h.id === p.id)).map((p) => (
            <button key={p.id} onClick={() => save({ ...state, habits: [...state.habits, p] })}
              className="rounded-full border px-2 py-1 text-xs">+ {p.icon} {p.name} ({p.goal} {p.type})</button>
          ))}
        </div>
      </section>

      </>)}
      {(page === "dhikr") && (<>
      <section className="rounded-2xl border bg-card p-5 text-center">
        <h3 className="font-display text-xl">📿 Dhikr</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Today <b className="text-primary">{today.dhikr}</b> / goal {dhikrGoal} (grows +33 every week) · Week total {weekDhikr}
          {state.family ? ` · Family today ${communityDhikr}` : ""}
        </p>
        <div className="mx-auto mt-2 h-3 max-w-sm overflow-hidden rounded-full bg-secondary">
          <div className="h-full bg-primary" style={{ width: `${Math.min(100, (today.dhikr / dhikrGoal) * 100)}%` }} />
        </div>
        <div className="mt-3 flex justify-center gap-2">
          {[1, 33, 100].map((n) => (
            <button key={n} onClick={() => addDhikr(n)} className="rounded-xl bg-primary px-4 py-2 font-bold text-primary-foreground">+{n}</button>
          ))}
          <button onClick={() => addDhikr(-1)} className="rounded-xl border px-3 py-2 text-sm">−1</button>
        </div>
        <button onClick={syncTasbih} className="mt-3 rounded-xl border border-primary px-4 py-2 text-sm font-semibold text-primary">
          Sync Tasbih counter into dhikr
        </button>
        <label className="mt-3 block text-xs text-muted-foreground">Daily goal base
          <input type="number" min={33} max={10000} step={33} value={state.dhikrBase}
            onChange={(e) => save({ ...state, dhikrBase: Math.max(33, Number(e.target.value) || 100) })}
            className="ml-2 w-24 rounded-lg border bg-background px-2 py-1 text-sm" />
        </label>
      </section>


      </>)}
      {(page === "oasis") && (<>
      <section className="rounded-2xl border bg-card p-5">
        <h3 className="flex items-center gap-2 font-display text-xl"><BarChart3 size={18} /> Analysis (last 30 days)</h3>
        {strongest && <p className="mt-2 text-sm">💪 Strongest: <b>{strongest.name}</b> {strongest.pct}% · 🌱 Grow next: <b>{weakest?.name}</b> {weakest?.pct}%</p>}
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {[...analysis.prayerPct, ...analysis.habitPct].map((x) => (
            <div key={x.name}>
              <p className="flex justify-between text-xs"><span>{x.name}</span><span>{x.pct}%</span></p>
              <div className="h-2 overflow-hidden rounded-full bg-secondary">
                <div className={`h-full ${x.pct >= 70 ? "bg-primary" : x.pct >= 40 ? "bg-yellow-500" : "bg-destructive"}`} style={{ width: `${x.pct}%` }} />
              </div>
            </div>
          ))}
        </div>
        <h4 className="mt-4 text-sm font-bold">Last 7 days prayers</h4>
        <div className="mt-2 flex items-end gap-2">
          {Array.from({ length: 7 }, (_, i) => {
            const d = addDays(new Date(), i - 6);
            const done = prayersDone(state.days[dateKey(d)]);
            return (
              <div key={dateKey(d)} className="flex flex-1 flex-col items-center gap-1">
                <div className="w-full rounded-t bg-primary" style={{ height: `${8 + done * 12}px` }} />
                <span className="text-[10px] text-muted-foreground">{d.toLocaleDateString(undefined, { weekday: "narrow" })} {done}/5</span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border bg-card p-5 text-center">
        <h3 className="flex items-center justify-center gap-2 font-display text-xl"><Sprout size={18} /> Your Oasis garden</h3>
        <p className="mt-1 text-sm text-muted-foreground">Grows with every golden day. {goldenDays} golden day{goldenDays === 1 ? "" : "s"} so far.</p>
        <p className="mt-3 text-3xl leading-relaxed" aria-label={`Oasis with ${oasisPlants} plants`}>
          {oasisPlants === 0 ? "🏜️" : "🌴".repeat(Math.ceil(oasisPlants / 3)) + "🌿".repeat(oasisPlants % 3) + (goldenDays >= 7 ? " 💧🌸" : "")}
        </p>
        <div className="mt-3 flex flex-wrap justify-center gap-1">
          {badges.map((b) => (
            <span key={b.label} className={`rounded-full border px-2 py-1 text-[11px] font-semibold ${b.got ? "border-yellow-400 bg-yellow-400/20" : "text-muted-foreground opacity-60"}`}>
              {b.got ? "🏅" : "🔒"} {b.label}
            </span>
          ))}
        </div>
      </section>

      </>)}
      {(page === "invites") && (
      <InviteCenter familyCode={state.family?.code} familyName={state.family?.name} streak={streak} />)}
      {(page === "family") && (<>

      <section className="rounded-2xl border bg-card p-5">
        <h3 className="flex items-center gap-2 font-display text-xl"><Users size={18} /> Family circle</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Opt-in only: family sees your display name, today's prayer count, dhikr and golden day — nothing else.
        </p>
        {!state.family ? (
          <div className="mt-3 flex flex-col gap-2">
            <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={30}
              placeholder="Your display name" className="rounded-xl border bg-background px-3 py-2 text-sm" />
            <div className="flex gap-2">
              <input value={famName} onChange={(e) => setFamName(e.target.value)} maxLength={40}
                placeholder="Family name" className="flex-1 rounded-xl border bg-background px-3 py-2 text-sm" />
              <button onClick={() => void createFamily()} className="rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground">Create</button>
            </div>
            <div className="flex gap-2">
              <input value={joinCode} onChange={(e) => setJoinCode(e.target.value)} maxLength={8}
                placeholder="Invite code" className="flex-1 rounded-xl border bg-background px-3 py-2 text-sm uppercase" />
              <button onClick={() => void joinFamily()} className="rounded-xl border border-primary px-3 py-2 text-sm font-semibold text-primary">Join</button>
            </div>
          </div>
        ) : (
          <div className="mt-3">
            <p className="text-sm"><b>{state.family.name}</b> · invite code <b className="text-primary">{state.family.code}</b></p>
            <label className="mt-2 flex items-center gap-2 text-sm">
              <input type="checkbox" checked={state.family.share} className="h-5 w-5 accent-primary"
                onChange={(e) => save({ ...state, family: { ...state.family!, share: e.target.checked } })} />
              Share my today with family
            </label>
            <h4 className="mt-4 flex items-center gap-1 text-sm font-bold"><Trophy size={14} /> Monthly challenge leaderboard</h4>
            <ul className="mt-2 flex flex-col gap-1">
              {[...members].sort((a, b) => b.month_points - a.month_points).map((m, i) => (
                <li key={m.user_id} className="flex items-center justify-between rounded-xl border px-3 py-2 text-sm">
                  <span>{i === 0 ? "👑 " : `${i + 1}. `}{m.display_name}{m.today?.golden ? " 🌟" : ""}</span>
                  <span className="text-xs text-muted-foreground">
                    🕌 {m.today?.prayers ?? 0}/5 · 📿 {m.today?.dhikr ?? 0} · {m.month_points} pts
                  </span>
                </li>
              ))}
              {members.length === 0 && <li className="text-sm text-muted-foreground">No members loaded yet — share the code.</li>}
            </ul>
            <h4 className="mt-4 flex items-center gap-1 text-sm font-bold"><HeartHandshake size={14} /> Dua wall</h4>
            <div className="mt-2 flex gap-2">
              <input value={duaText} onChange={(e) => setDuaText(e.target.value)} maxLength={280}
                placeholder="Write a dua for your family…" className="flex-1 rounded-xl border bg-background px-3 py-2 text-sm" />
              <button onClick={() => void postDua()} className="rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground">Post</button>
            </div>
            <ul className="mt-2 flex flex-col gap-1">
              {duas.map((d) => (
                <li key={d.id} className="rounded-xl border px-3 py-2 text-sm">🤲 {d.text} <span className="text-xs text-muted-foreground">— {d.display_name}</span></li>
              ))}
            </ul>
            <button onClick={() => save({ ...state, family: null })} className="mt-3 text-xs text-muted-foreground underline">
              Leave family circle on this device
            </button>
          </div>
        )}
        <p className="mt-3 flex items-center gap-1 text-[11px] text-muted-foreground">
          <Sparkles size={12} /> Monthly points: prayer 10 · habit 5 · every 10 dhikr 1. All free forever.
        </p>
      </section>
      </>)}
    </div>
  );
}
