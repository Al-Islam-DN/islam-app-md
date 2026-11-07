import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;
const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
type Log = Record<string, string[]>;

export function streak(log: Log, today = new Date()) {
  let n = 0;
  const d = new Date(today);
  if ((log[dayKey(d)]?.length ?? 0) < 5) d.setDate(d.getDate() - 1);
  while ((log[dayKey(d)]?.length ?? 0) >= 5) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

export function SalahTracker() {
  const [log, setLog] = useState<Log>({});
  useEffect(() => { try { setLog(JSON.parse(localStorage.getItem("salahLog") ?? "{}")); } catch { /* ignore */ } }, []);
  const save = (l: Log) => { setLog(l); localStorage.setItem("salahLog", JSON.stringify(l)); };
  const today = dayKey(new Date());
  const done = log[today] ?? [];
  const toggle = (p: string) => save({ ...log, [today]: done.includes(p) ? done.filter((x) => x !== p) : [...done, p] });
  const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return d; });
  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-2xl border bg-card p-5">
        <h3 className="font-display text-xl text-primary">Today · {done.length}/5</h3>
        <div className="mt-3 grid grid-cols-5 gap-2">
          {PRAYERS.map((p) => (
            <button key={p} onClick={() => toggle(p)} aria-pressed={done.includes(p)}
              className={`rounded-xl border py-3 text-xs font-semibold ${done.includes(p) ? "border-primary bg-primary text-primary-foreground" : ""}`}>{p}</button>
          ))}
        </div>
        <p className="mt-3 text-sm">🔥 Streak: <b className="text-primary">{streak(log)}</b> full days</p>
      </section>
      <section className="rounded-2xl border bg-card p-5">
        <h3 className="font-display text-lg">Last 7 days</h3>
        <div className="mt-3 flex items-end justify-between gap-1">
          {week.map((d) => { const n = log[dayKey(d)]?.length ?? 0; return (
            <div key={dayKey(d)} className="flex flex-1 flex-col items-center gap-1">
              <div className="flex h-20 w-full items-end rounded bg-muted"><div className="w-full rounded bg-primary" style={{ height: `${n * 20}%` }} /></div>
              <span className="text-[10px] text-muted-foreground">{d.toLocaleDateString(undefined, { weekday: "narrow" })}</span>
            </div>
          ); })}
        </div>
      </section>
    </div>
  );
}

const EVENTS: Record<string, string> = { "1-1": "Islamic New Year", "1-10": "Day of Ashura", "3-12": "Mawlid an-Nabi", "7-27": "Isra & Mi'raj", "8-15": "Mid-Sha'ban", "9-1": "Ramadan begins", "9-27": "Laylat al-Qadr (likely)", "10-1": "Eid al-Fitr", "12-9": "Day of Arafah", "12-10": "Eid al-Adha" };
const hijri = (d: Date) => {
  const parts = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { day: "numeric", month: "numeric", year: "numeric" }).formatToParts(d);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return { day: get("day"), month: get("month"), year: get("year") };
};
const monthName = (d: Date) => new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { month: "long", year: "numeric" }).format(d);

export function HijriCalendar() {
  const [offset, setOffset] = useState(0);
  const base = new Date(); base.setDate(1); base.setMonth(base.getMonth() + offset);
  const first = base.getDay();
  const days = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
  const todayKey = dayKey(new Date());
  const cells = Array.from({ length: days }, (_, i) => new Date(base.getFullYear(), base.getMonth(), i + 1));
  const events = cells.map((d) => { const h = hijri(d); return { d, name: EVENTS[`${h.month}-${h.day}`] }; }).filter((e) => e.name);
  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-2xl border bg-card p-4">
        <div className="flex items-center justify-between">
          <Button size="icon" variant="ghost" aria-label="Previous month" onClick={() => setOffset(offset - 1)}><ChevronLeft /></Button>
          <div className="text-center">
            <p className="font-display text-lg text-primary">{base.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</p>
            <p className="text-xs text-muted-foreground">{monthName(cells[0]!)} – {monthName(cells[days - 1]!)}</p>
          </div>
          <Button size="icon" variant="ghost" aria-label="Next month" onClick={() => setOffset(offset + 1)}><ChevronRight /></Button>
        </div>
        <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[10px] text-muted-foreground">{["S", "M", "T", "W", "T", "F", "S"].map((x, i) => <span key={i}>{x}</span>)}</div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {Array.from({ length: first }, (_, i) => <span key={`e${i}`} />)}
          {cells.map((d) => { const h = hijri(d); const ev = EVENTS[`${h.month}-${h.day}`]; return (
            <div key={d.getDate()} className={`rounded-lg border p-1 text-center ${dayKey(d) === todayKey ? "border-primary bg-accent" : ""} ${ev ? "ring-1 ring-primary" : ""}`}>
              <p className="text-sm font-semibold">{d.getDate()}</p>
              <p className="text-[10px] text-primary">{h.day}</p>
            </div>
          ); })}
        </div>
      </section>
      <section className="rounded-2xl border bg-card p-4">
        <h3 className="font-display text-lg">Islamic dates this month</h3>
        {events.length ? events.map((e) => <p key={e.name} className="mt-2 text-sm"><b className="text-primary">{e.d.toLocaleDateString(undefined, { month: "short", day: "numeric" })}</b> · {e.name}</p>)
          : <p className="mt-2 text-sm text-muted-foreground">No major Islamic dates this month.</p>}
        <p className="mt-3 text-xs text-muted-foreground">Umm al-Qura calculation; local moon sighting may differ by a day.</p>
      </section>
    </div>
  );
}

const HABITS = [
  { id: "quran", label: "Quran pages", goal: 5 },
  { id: "dhikr", label: "Dhikr (×100)", goal: 3 },
  { id: "sadaqah", label: "Sadaqah / good deed", goal: 1 },
  { id: "study", label: "Study blocks (25 min)", goal: 4 },
  { id: "water", label: "Water (cups)", goal: 8 },
  { id: "workout", label: "Workout (min ÷10)", goal: 3 },
] as const;

export function HabitTrackers() {
  const [data, setData] = useState<Record<string, Record<string, number>>>({});
  const [fasts, setFasts] = useState<string[]>([]);
  useEffect(() => { try { setData(JSON.parse(localStorage.getItem("habits") ?? "{}")); setFasts(JSON.parse(localStorage.getItem("fasts") ?? "[]")); } catch { /* ignore */ } }, []);
  const today = dayKey(new Date());
  const day = data[today] ?? {};
  const bump = (id: string, by: number) => { const n = { ...data, [today]: { ...day, [id]: Math.max(0, (day[id] ?? 0) + by) } }; setData(n); localStorage.setItem("habits", JSON.stringify(n)); };
  const fasted = fasts.includes(today);
  const toggleFast = () => { const n = fasted ? fasts.filter((x) => x !== today) : [...fasts, today]; setFasts(n); localStorage.setItem("fasts", JSON.stringify(n)); };
  return (
    <div className="flex flex-col gap-3">
      {HABITS.map((h) => { const v = day[h.id] ?? 0; return (
        <section key={h.id} className="rounded-2xl border bg-card p-4">
          <div className="flex items-center justify-between gap-2">
            <div><p className="font-semibold">{h.label}</p><p className="text-xs text-muted-foreground">{v} / {h.goal} today</p></div>
            <div className="flex gap-2"><Button size="icon" variant="outline" aria-label={`Less ${h.label}`} onClick={() => bump(h.id, -1)}>−</Button><Button size="icon" aria-label={`More ${h.label}`} onClick={() => bump(h.id, 1)}>+</Button></div>
          </div>
          <div className="mt-2 h-2 rounded bg-muted"><div className="h-2 rounded bg-primary transition-all" style={{ width: `${Math.min(100, (v / h.goal) * 100)}%` }} /></div>
        </section>
      ); })}
      <section className="rounded-2xl border bg-card p-4">
        <p className="font-semibold">Fasting</p>
        <p className="text-xs text-muted-foreground">{fasts.length} fasts logged</p>
        <Button className="mt-2 w-full" variant={fasted ? "default" : "outline"} onClick={toggleFast}>{fasted ? "✓ Fasting today" : "I'm fasting today"}</Button>
      </section>
    </div>
  );
}
