import { useEffect, useMemo, useState } from "react";
import {
  Check, ChevronLeft, ChevronRight, Copy, Moon, Share2, Sun, Sunrise, Sunset,
} from "lucide-react";
import {
  CALC_METHODS, PRAYERS, addMins, applyOffsets, formatTime, gapLabel, minsOf,
  type DayData, type Prayer,
} from "@/lib/athan";
import type { Masjid } from "@/components/MasjidTab";

const ARABIC: Record<Prayer, string> = {
  Fajr: "الفجر", Dhuhr: "الظهر", Asr: "العصر", Maghrib: "المغرب", Isha: "العشاء",
};
const ICONS: Record<Prayer, typeof Sunrise> = {
  Fajr: Sunrise, Dhuhr: Sun, Asr: Sun, Maghrib: Sunset, Isha: Moon,
};
const GROUPS: { label: string; prayers: Prayer[] }[] = [
  { label: "Morning", prayers: ["Fajr"] },
  { label: "Midday & Afternoon", prayers: ["Dhuhr", "Asr"] },
  { label: "Evening & Night", prayers: ["Maghrib", "Isha"] },
];

export function SalahTimings({ month, offsets, localMasjid, now, place, method, school, onMethodChange, onConnectMasjid, onOpenSettings }: {
  month: DayData[];
  offsets: Partial<Record<Prayer, number>>;
  localMasjid: Masjid | null;
  now: Date | null;
  place: string;
  method: number;
  school: number;
  onMethodChange: (method: number, school: number) => void;
  onConnectMasjid: () => void;
  onOpenSettings: () => void;
}) {
  const [dayOffset, setDayOffset] = useState(0);
  const [hour12, setHour12] = useState(true);
  useEffect(() => {
    try { if (localStorage.getItem("salahHour12") === "24") setHour12(false); } catch { /* ignore */ }
  }, []);
  const [copied, setCopied] = useState(false);

  const todayDate = now?.getDate() ?? new Date().getDate();
  const minOffset = -(todayDate - 1);
  const maxOffset = month.length - todayDate;
  const offset = Math.max(minOffset, Math.min(maxOffset, dayOffset));
  const day = month[todayDate - 1 + offset];
  const selected = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return d;
  }, [offset]);
  const isToday = offset === 0;
  const isFriday = selected.getDay() === 5;

  if (!day) return null;
  const times = applyOffsets(day.timings, offsets);
  const fmt = (hm: string | null | undefined) => formatTime(hm, hour12);
  const nowMins = now ? now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60 : -1;

  // Which prayer period are we in / what is next (today only).
  let current: Prayer | null = null;
  let next: Prayer | null = null;
  if (isToday && now) {
    for (const p of PRAYERS) if (minsOf(times[p]) <= nowMins) current = p;
    next = PRAYERS.find((p) => minsOf(times[p]) > nowMins) ?? "Fajr";
    if (!current) current = "Isha";
  }
  const nextGap = next
    ? (minsOf(times[next]) - nowMins + (next === "Fajr" && minsOf(times.Fajr) <= nowMins ? 1440 : 0))
    : 0;
  const nextIqamah = next && localMasjid ? localMasjid.iqamah[next] : undefined;
  const iqamahGap = nextIqamah ? minsOf(nextIqamah) - nowMins : null;

  // Last third of the night: Maghrib -> next Fajr, take the final third.
  const nightLen = minsOf(times.Fajr) + 1440 - minsOf(times.Maghrib);
  const lastThird = addMins(times.Maghrib, Math.round((nightLen * 2) / 3));
  const markers: { label: string; sub: string; time?: string }[] = [
    { label: "Imsak", sub: "Stop eating (fasting)", time: day.imsak },
    { label: "Sunrise", sub: "Fajr time ends", time: day.sunrise },
    { label: "Duha", sub: "Approx. 20 min after sunrise", time: day.sunrise ? addMins(day.sunrise, 20) : undefined },
    { label: "Sunset", sub: "Maghrib begins", time: day.sunset ?? times.Maghrib },
    { label: "Islamic Midnight", sub: "Half of the night", time: day.midnight },
    { label: "Last Third of Night", sub: "Best time for Tahajjud & dua", time: lastThird },
  ].filter((m) => m.time);

  const dayLabel = isToday
    ? "Today"
    : offset === 1
      ? "Tomorrow"
      : selected.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });

  const shareText = [
    `🕌 Salah timings — ${selected.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })} (${day.hijri})`,
    place ? `📍 ${place}` : "",
    ...PRAYERS.map((p) => {
      const iq = localMasjid?.iqamah[p];
      return `${p}: Athan ${fmt(times[p])}${iq ? ` · Iqamah ${fmt(iq)}` : ""}`;
    }),
    isFriday && localMasjid?.jumuahTime ? `Jumu'ah iqamah: ${fmt(localMasjid.jumuahTime)}` : "",
    "ImanFitness — free Athan, Quran & masjid app",
  ].filter(Boolean).join("\n");

  const share = async () => {
    if (navigator.share) {
      try { await navigator.share({ title: "Salah Timings", text: shareText }); return; } catch { /* fall through to copy */ }
    }
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard unavailable */ }
  };

  const pickHour12 = (v: boolean) => {
    setHour12(v);
    try { localStorage.setItem("salahHour12", v ? "12" : "24"); } catch { /* ignore */ }
  };

  return (
    <section className="overflow-hidden rounded-2xl border bg-card">
      <div className="border-b bg-secondary/60 px-5 py-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-2xl text-primary">🕌 Salah Timings</h2>
          <div className="flex items-center gap-1" role="group" aria-label="Time format">
            {([true, false] as const).map((v) => (
              <button key={String(v)} onClick={() => pickHour12(v)} aria-pressed={hour12 === v}
                className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${hour12 === v ? "bg-primary text-primary-foreground" : "border text-muted-foreground"}`}>
                {v ? "12h" : "24h"}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <button aria-label="Previous day" disabled={offset <= minOffset} onClick={() => setDayOffset(offset - 1)}
            className="rounded-full border p-1.5 disabled:opacity-30"><ChevronLeft size={16} /></button>
          <div className="text-center">
            <p className="text-sm font-semibold">
              {dayLabel}
              {isFriday ? " · Jumu'ah" : ""}
            </p>
            <p className="text-xs text-muted-foreground">
              {selected.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })} · {day.hijri}
            </p>
          </div>
          <button aria-label="Next day" disabled={offset >= maxOffset} onClick={() => setDayOffset(offset + 1)}
            className="rounded-full border p-1.5 disabled:opacity-30"><ChevronRight size={16} /></button>
        </div>
        {!isToday && (
          <button onClick={() => setDayOffset(0)} className="mx-auto mt-2 block text-xs font-semibold text-primary underline-offset-4 hover:underline">
            Back to today
          </button>
        )}

        {isToday && current && next && (
          <p className="mt-3 rounded-xl bg-accent px-3 py-2 text-center text-sm font-semibold text-primary">
            Now: {current} · Next: {next} {gapLabel(nextGap)} ({fmt(times[next])})
            {iqamahGap !== null && iqamahGap > 0 && (
              <> · Iqamah {gapLabel(iqamahGap)}{iqamahGap <= 30 ? " — leave soon 🚶" : ""}</>
            )}
          </p>
        )}
        {place && <p className="mt-2 text-center text-xs text-muted-foreground">📍 {place}</p>}
        {localMasjid ? (
          <p className="mt-2 text-center text-xs text-muted-foreground">
            ⭐ Iqamah from <span className="font-semibold text-primary">{localMasjid.name}</span>
            {localMasjid.area ? ` · ${localMasjid.area}` : ""}
            {localMasjid.jumuahTime && !isFriday ? ` · Jumu'ah iqamah ${fmt(localMasjid.jumuahTime)}` : ""}
          </p>
        ) : (
          <button onClick={onConnectMasjid} className="mx-auto mt-2 block text-xs text-primary underline-offset-4 hover:underline">
            Connect a Masjid to view Iqamah times →
          </button>
        )}
      </div>

      {isFriday && localMasjid?.jumuahTime && (
        <p className="border-b bg-primary/10 px-5 py-3 text-center text-sm font-bold text-primary">
          🕌 Jumu'ah iqamah today: {fmt(localMasjid.jumuahTime)}
        </p>
      )}

      {GROUPS.map((g) => (
        <div key={g.label}>
          <p className="bg-secondary/40 px-5 py-1.5 text-[11px] font-bold uppercase tracking-widest text-muted-foreground">{g.label}</p>
          <ul className="divide-y">
            {g.prayers.map((p) => {
              const Icon = ICONS[p];
              const iq = localMasjid?.iqamah[p];
              const passed = isToday && now !== null && minsOf(times[p]) <= nowMins && p !== current;
              const isNext = isToday && p === next;
              const isCurrent = isToday && p === current && p !== next;
              return (
                <li key={p} className={`flex items-center gap-3 px-5 py-3 ${isNext ? "bg-accent" : ""} ${passed ? "opacity-55" : ""}`}>
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${isNext || isCurrent ? "bg-primary text-primary-foreground" : "bg-secondary text-primary"}`}>
                    <Icon size={19} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block font-semibold ${isNext ? "text-primary" : ""}`}>
                      {p} <span className="text-sm font-normal text-muted-foreground">{ARABIC[p]}</span>
                      {passed && <Check size={14} className="ml-1 inline text-primary" aria-label="Time passed" />}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {isNext
                        ? `Next · ${gapLabel(nextGap)}`
                        : isCurrent
                          ? "Current prayer time"
                          : isToday && now
                            ? gapLabel(minsOf(times[p]) - nowMins)
                            : "Athan"}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className={`block font-mono text-lg font-bold tabular-nums ${isNext ? "text-primary" : ""}`}>{fmt(times[p])}</span>
                    <span className="block text-[11px] uppercase tracking-wider text-muted-foreground">Athan</span>
                  </span>
                  {localMasjid && (
                    <span className="w-20 text-right">
                      <span className="block font-mono text-lg font-bold tabular-nums text-primary">{fmt(iq)}</span>
                      <span className="block text-[11px] uppercase tracking-wider text-muted-foreground">
                        Iqamah{isToday && iq && now ? ` · ${gapLabel(minsOf(iq) - nowMins)}` : ""}
                      </span>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}

      <div className="border-t px-5 py-4">
        <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">Sun & Night Markers</h3>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {markers.map((m) => (
            <div key={m.label} className="rounded-xl border bg-secondary/50 p-3">
              <p className="text-xs font-semibold">{m.label}</p>
              <p className="font-mono text-base font-bold tabular-nums text-primary">{fmt(m.time)}</p>
              <p className="text-[11px] text-muted-foreground">{m.sub}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-t px-5 py-4">
        <button onClick={share} className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90">
          {copied ? <Check size={16} /> : <Share2 size={16} />} {copied ? "Copied!" : "Share timings"}
        </button>
        <button onClick={async () => {
          try { await navigator.clipboard.writeText(shareText); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* ignore */ }
        }} className="flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold hover:bg-accent">
          <Copy size={16} /> Copy
        </button>
        <button onClick={onOpenSettings} className="rounded-xl border px-4 py-2 text-sm font-semibold hover:bg-accent">
          Athan & reminder settings
        </button>
      </div>

      <div className="grid gap-3 border-t px-5 py-4 sm:grid-cols-2">
        <label className="block text-xs font-semibold text-muted-foreground">
          Calculation method
          <select aria-label="Calculation method" value={method}
            onChange={(e) => onMethodChange(Number(e.target.value), school)}
            className="mt-1 w-full rounded-xl border bg-background px-3 py-2 text-sm text-foreground">
            {CALC_METHODS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
          </select>
        </label>
        <label className="block text-xs font-semibold text-muted-foreground">
          Asr madhab
          <select aria-label="Asr madhab" value={school}
            onChange={(e) => onMethodChange(method, Number(e.target.value))}
            className="mt-1 w-full rounded-xl border bg-background px-3 py-2 text-sm text-foreground">
            <option value={0}>Standard (Shafi'i, Maliki, Hanbali)</option>
            <option value={1}>Hanafi (later Asr)</option>
          </select>
        </label>
        <p className="text-[11px] text-muted-foreground sm:col-span-2">
          Times update right away and are saved on this device. In North America many masjids use ISNA — match your masjid if its Athan differs.
        </p>
      </div>
    </section>
  );
}
