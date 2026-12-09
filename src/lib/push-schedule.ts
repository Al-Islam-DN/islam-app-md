import { PRAYERS, type DayData, type Prayer } from './athan';
export type PushItem = { key: string; title: string; body: string; at: string };
export type PushPreferences = { offsets: Partial<Record<Prayer, number>>; prayerOn: Partial<Record<Prayer, boolean>>; reminders: Partial<Record<Prayer, { mins: number; msg: string }>> };
export function buildPrayerPush(days: DayData[], base: Date, prefs: PushPreferences): PushItem[] {
  const items: PushItem[] = [];
  days.forEach((day, index) => PRAYERS.forEach(prayer => {
    const [h, m] = day.timings[prayer].split(':').map(Number);
    const at = new Date(base.getFullYear(), base.getMonth(), index + 1, h ?? 0, (m ?? 0) + (prefs.offsets[prayer] ?? 0));
    if (prefs.prayerOn[prayer] !== false && at > base) items.push({ key: `${prayer}:${at.toISOString()}:athan`, title: `Time for ${prayer}`, body: "It's time to pray. Open ImanFitness for Athan.", at: at.toISOString() });
    const r = prefs.reminders[prayer];
    if (r && r.mins > 0) {
      const early = new Date(at.getTime() - r.mins * 60000);
      if (early > base) items.push({ key: `${prayer}:${at.toISOString()}:reminder`, title: `${prayer} in ${r.mins} minutes`, body: r.msg || `Get ready for ${prayer}.`, at: early.toISOString() });
    }
  }));
  return items;
}
export function isStaleFcmToken(status: number, body: string) {
  if (status !== 400 && status !== 404) return false;
  try {
    const error = (JSON.parse(body) as { error?: { details?: { errorCode?: string }[] } }).error;
    return error?.details?.some(d => d.errorCode === 'UNREGISTERED' || d.errorCode === 'INVALID_ARGUMENT') ?? false;
  } catch { return false; }
}
