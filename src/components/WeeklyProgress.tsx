import { useEffect, useState } from "react";
import { BookOpen, GraduationCap, Moon, CheckCircle2 } from "lucide-react";
import { weeklyProgress } from "@/lib/progress";
import { Progress } from "@/components/ui/progress";

export function WeeklyProgress() {
  const [summary, setSummary] = useState(() => weeklyProgress({}, {}, []));
  useEffect(() => {
    const read = (key: string, fallback: string) => {
      try { return JSON.parse(localStorage.getItem(key) ?? fallback); } catch { return JSON.parse(fallback); }
    };
    setSummary(weeklyProgress(read("salahLog", "{}"), read("habits", "{}"), read("fasts", "[]")));
  }, []);
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-widest text-muted-foreground">Last 7 days</p>
        <h2 className="mt-2 font-display text-3xl text-primary">Your week in balance</h2>
        <p className="mt-2 text-sm text-muted-foreground">{summary.days[0]} — {summary.days[6]}</p>
      </div>
      <div className="space-y-3 border-y py-5">
        <div className="flex items-end justify-between gap-4"><span className="text-sm">Salah completion</span><b className="text-3xl text-primary">{summary.percentage}%</b></div>
        <Progress value={summary.percentage} aria-label="Weekly Salah completion" />
        <p className="text-sm text-muted-foreground">{summary.prayers} / 35 prayers · {summary.fullDays} complete days</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {([
          ["Quran pages", summary.quranPages, BookOpen],
          ["Dhikr", summary.dhikr, CheckCircle2],
          ["Study minutes", summary.studyMinutes, GraduationCap],
          ["Fasting days", summary.fastingDays, Moon],
        ] as const).map(([label, value, Icon]) => (
          <article key={label} className="rounded-lg border bg-card p-4">
            <Icon size={20} className="text-primary" />
            <p className="mt-3 text-2xl font-semibold tabular-nums">{value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{label}</p>
          </article>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">From your prayer and daily trackers. Saved on this device.</p>
    </div>
  );
}