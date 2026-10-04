export const MUAZZINS = [
  { id: "makkah", label: "Masjid al-Haram (Makkah – Sheikh Ali Mulla)", url: "https://www.islamcan.com/audio/adhan/azan2.mp3" },
  { id: "madinah", label: "Al-Masjid an-Nabawi (Madinah)", url: "https://www.islamcan.com/audio/adhan/azan3.mp3" },
  { id: "aqsa", label: "Al-Aqsa Mosque (Jerusalem)", url: "https://www.islamcan.com/audio/adhan/azan6.mp3" },
  { id: "alafasy", label: "Sheikh Mishary Rashid Alafasy", url: "https://www.islamcan.com/audio/adhan/azan1.mp3" },
] as const;

export type MuazzinId = (typeof MUAZZINS)[number]["id"];

export const PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;

/** Three short 440Hz beeps, 0.5s apart, synthesized locally. */
export function playBeeps(ctx: AudioContext) {
  const start = ctx.currentTime + 0.05;
  for (let i = 0; i < 3; i++) {
    const t = start + i * 0.5;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.value = 440;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.25, t + 0.01);
    gain.gain.setValueAtTime(0.25, t + 0.18);
    gain.gain.linearRampToValueAtTime(0, t + 0.2);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.22);
  }
}

export type Timings = Record<(typeof PRAYERS)[number], string>;

export function nextPrayer(timings: Timings, now: Date) {
  for (const name of PRAYERS) {
    const [h, m] = timings[name].split(":").map(Number);
    const d = new Date(now);
    d.setHours(h, m, 0, 0);
    if (d.getTime() > now.getTime()) return { name, at: d };
  }
  const [h, m] = timings.Fajr.split(":").map(Number);
  const d = new Date(now);
  d.setDate(d.getDate() + 1);
  d.setHours(h, m, 0, 0);
  return { name: "Fajr" as const, at: d };
}
