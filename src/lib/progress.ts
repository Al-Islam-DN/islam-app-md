export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const PRAYER_NAMES = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;
export type PrayerLog = Record<string, string[]>;
export type HabitLog = Record<string, Record<string, number>>;

export function weeklyProgress(log: PrayerLog, habits: HabitLog, fasts: string[], end = new Date()) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(end);
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - (6 - i));
    return dayKey(d);
  });
  const prayers = days.reduce((n, key) => n + PRAYER_NAMES.filter((p) => log[key]?.includes(p)).length, 0);
  const sum = (id: string) => days.reduce((n, key) => n + Math.max(0, Number(habits[key]?.[id]) || 0), 0);
  return {
    days, prayers, percentage: Math.round(prayers / 35 * 100),
    fullDays: days.filter((key) => PRAYER_NAMES.every((p) => log[key]?.includes(p))).length,
    quranPages: sum("quran"), dhikr: sum("dhikr") * 100, studyMinutes: sum("study") * 25,
    fastingDays: days.filter((key) => fasts.includes(key)).length,
  };
}