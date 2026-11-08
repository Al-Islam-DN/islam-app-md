import { describe, expect, it } from "vitest";
import { PRAYER_NAMES, weeklyProgress } from "@/lib/progress";

describe("Weekly progress", () => {
  const end = new Date(2026, 10, 8, 12);
  it("counts seven local days, including today, and excludes older logs", () => {
    const result = weeklyProgress({ "2026-11-01": [...PRAYER_NAMES], "2026-11-02": [...PRAYER_NAMES], "2026-11-08": ["Fajr", "Fajr", "invalid"] }, {}, [], end);
    expect(result.days).toEqual(["2026-11-02", "2026-11-03", "2026-11-04", "2026-11-05", "2026-11-06", "2026-11-07", "2026-11-08"]);
    expect(result.prayers).toBe(6);
    expect(result.percentage).toBe(17);
    expect(result.fullDays).toBe(1);
  });
  it("uses the existing dhikr and study units and counts a fast only once", () => {
    const result = weeklyProgress({}, { "2026-11-08": { quran: 3, dhikr: 2, study: 4 }, "2026-11-01": { quran: 100 } }, ["2026-11-08", "2026-11-08", "2026-11-01"], end);
    expect(result.quranPages).toBe(3);
    expect(result.dhikr).toBe(200);
    expect(result.studyMinutes).toBe(100);
    expect(result.fastingDays).toBe(1);
  });
  it("returns zero completion for an empty week", () => {
    expect(weeklyProgress({}, {}, [], end).percentage).toBe(0);
  });
});