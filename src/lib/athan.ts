export const MUAZZINS = [
  { id: "makkah", label: "Masjid al-Haram (Makkah – Sheikh Ali Mulla)", url: "https://www.islamcan.com/audio/adhan/azan2.mp3" },
  { id: "madinah", label: "Al-Masjid an-Nabawi (Madinah)", url: "https://www.islamcan.com/audio/adhan/azan3.mp3" },
  { id: "aqsa", label: "Al-Aqsa Mosque (Jerusalem)", url: "https://www.islamcan.com/audio/adhan/azan6.mp3" },
  { id: "alafasy", label: "Sheikh Mishary Rashid Alafasy", url: "https://www.islamcan.com/audio/adhan/azan1.mp3" },
] as const;
export type MuazzinId = (typeof MUAZZINS)[number]["id"];

export const RECITERS = [
  { id: "afs", label: "Mishary Rashid Alafasy", base: "https://server8.mp3quran.net/afs/" },
  { id: "yasser", label: "Yasser Al-Dosari", base: "https://server11.mp3quran.net/yasser/" },
] as const;
export type ReciterId = (typeof RECITERS)[number]["id"];
export const surahUrl = (r: ReciterId, n: number) =>
  RECITERS.find((x) => x.id === r)!.base + String(n).padStart(3, "0") + ".mp3";

export const PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;
export type Timings = Record<(typeof PRAYERS)[number], string>;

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
