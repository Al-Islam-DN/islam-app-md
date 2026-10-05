const A = (n: number) => `https://www.islamcan.com/audio/adhan/azan${n}.mp3`;
export const MUAZZINS = [
  { id: "makkah", label: "Masjid al-Haram (Makkah – Sheikh Ali Mulla)", url: A(2) },
  { id: "madinah", label: "Al-Masjid an-Nabawi (Madinah)", url: A(3) },
  { id: "aqsa", label: "Al-Aqsa Mosque (Jerusalem)", url: A(6) },
  { id: "alafasy", label: "Sheikh Mishary Rashid Alafasy", url: A(1) },
  { id: "v4", label: "Traditional Athan – Voice 5", url: A(4) },
  { id: "v5", label: "Traditional Athan – Voice 6", url: A(5) },
  { id: "v7", label: "Traditional Athan – Voice 7", url: A(7) },
  { id: "v8", label: "Traditional Athan – Voice 8", url: A(8) },
  { id: "v9", label: "Traditional Athan – Voice 9", url: A(9) },
  { id: "v10", label: "Traditional Athan – Voice 10", url: A(10) },
] as const;
export type MuazzinId = (typeof MUAZZINS)[number]["id"];
export type AthanLength = "short" | "long";
/** Short athan plays the opening takbir section only. */
export const SHORT_ATHAN_SECONDS = 30;

const M = (p: string) => `https://server${p}/`;
export const RECITERS = [
  { id: "maher", label: "Maher Al-Muaiqly (Makkah)", base: M("12.mp3quran.net/maher") },
  { id: "sds", label: "Abdul Rahman Al-Sudais (Makkah)", base: M("11.mp3quran.net/sds") },
  { id: "shur", label: "Saud Al-Shuraim (Makkah)", base: M("7.mp3quran.net/shur") },
  { id: "yasser", label: "Yasser Al-Dosari (Makkah)", base: M("11.mp3quran.net/yasser") },
  { id: "balilah", label: "Bandar Baleela (Makkah)", base: M("6.mp3quran.net/balilah") },
  { id: "jhn", label: "Abdullah Al-Juhany (Makkah)", base: M("13.mp3quran.net/jhn") },
  { id: "jleel", label: "Khalid Al-Jaleel", base: M("10.mp3quran.net/jleel") },
  { id: "a_jbr", label: "Ali Jaber (Makkah)", base: M("11.mp3quran.net/a_jbr") },
  { id: "afs", label: "Mishary Rashid Alafasy", base: M("8.mp3quran.net/afs") },
  { id: "s_gmd", label: "Saad Al-Ghamdi", base: M("7.mp3quran.net/s_gmd") },
  { id: "shatri", label: "Abu Bakr Al-Shatri", base: M("11.mp3quran.net/shatri") },
] as const;

export type Alarm = { id: string; time: string; label: string; on: boolean; sound: "beeps" | "athan" };
export type ReciterId = (typeof RECITERS)[number]["id"];
export const surahUrl = (r: ReciterId, n: number) =>
  RECITERS.find((x) => x.id === r)!.base + String(n).padStart(3, "0") + ".mp3";

export const PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;
export type Timings = Record<(typeof PRAYERS)[number], string>;
export type Prayer = (typeof PRAYERS)[number];

/** Shift each prayer time by a per-prayer minute offset. */
export function applyOffsets(t: Timings, off: Partial<Record<Prayer, number>>): Timings {
  const out = { ...t };
  for (const p of PRAYERS) {
    const [h, m] = t[p].split(":").map(Number);
    const total = ((((h ?? 0) * 60 + (m ?? 0) + (off[p] ?? 0)) % 1440) + 1440) % 1440;
    out[p] = `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
  }
  return out;
}

/** Three short 800Hz beeps, 0.5s apart, synthesized locally. */
export function playBeeps(ctx: AudioContext) {
  const start = ctx.currentTime + 0.05;
  for (let i = 0; i < 3; i++) {
    const t = start + i * 0.5;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.value = 800;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.25, t + 0.01);
    gain.gain.setValueAtTime(0.25, t + 0.15);
    gain.gain.linearRampToValueAtTime(0, t + 0.17);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.2);
  }
}

const at = (base: Date, hm: string, addDay = 0) => {
  const [h, m] = hm.split(":").map(Number);
  const d = new Date(base);
  d.setDate(d.getDate() + addDay);
  d.setHours(h ?? 0, m ?? 0, 0, 0);
  return d;
};

export function nextPrayer(t: Timings, now: Date) {
  for (let i = 0; i < PRAYERS.length; i++) {
    const d = at(now, t[PRAYERS[i]!]);
    if (d > now) {
      const prev = i === 0 ? at(now, t.Isha, -1) : at(now, t[PRAYERS[i - 1]!]);
      return { name: PRAYERS[i]!, at: d, prev };
    }
  }
  return { name: "Fajr" as const, at: at(now, t.Fajr, 1), prev: at(now, t.Isha) };
}

export type DayData = { timings: Timings; hijri: string };

export async function loadMonth(lat: number, lng: number): Promise<DayData[]> {
  const n = new Date();
  const key = `pt-${n.getFullYear()}-${n.getMonth() + 1}-${lat.toFixed(1)}-${lng.toFixed(1)}`;
  const cached = localStorage.getItem(key);
  if (cached) return JSON.parse(cached);
  const r = await fetch(
    `https://api.aladhan.com/v1/calendar/${n.getFullYear()}/${n.getMonth() + 1}?latitude=${lat}&longitude=${lng}&method=5`,
  );
  const j = await r.json();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const days: DayData[] = j.data.map((d: any) => ({
    timings: Object.fromEntries(PRAYERS.map((p) => [p, d.timings[p].split(" ")[0]])) as Timings,
    hijri: `${d.date.hijri.day} ${d.date.hijri.month.en} ${d.date.hijri.year} AH`,
  }));
  localStorage.setItem(key, JSON.stringify(days));
  return days;
}
