import { useEffect, useState } from "react";
import { Monitor, ScrollText, HandHeart, Sparkles, ChevronLeft, CheckCircle2, CalendarDays, BookOpenCheck, ListChecks, Bookmark, ChartNoAxesCombined, Timer, Calculator } from "lucide-react";
import { ZakatCalculator } from "@/components/ZakatCalculator";
import { SalahTracker, HijriCalendar, HabitTrackers } from "@/components/TrackerCalendar";
import { DUAS, HADITHS, NAMES, STUDY_TIPS } from "@/lib/content";
import { Button } from "@/components/ui/button";
import { WeeklyProgress } from "@/components/WeeklyProgress";
import { isImanPadClockModeEnabled } from "@/lib/imanpad-mode";
import { StudyTimer } from "@/components/StudyTimer";

type Sec = "menu" | "hadith" | "duas" | "names" | "tracker" | "calendar" | "habits" | "study" | "weekly" | "saved" | "timer" | "zakat";

export function MoreTab({ onDisplay }: { onDisplay: () => void }) {
  const [sec, setSec] = useState<Sec>("menu");
  const [saved, setSaved] = useState<string[]>([]);
  useEffect(() => {
    try { const value = JSON.parse(localStorage.getItem("imanfitness-bookmarks") ?? "[]"); if (Array.isArray(value)) setSaved(value.filter((x): x is string => typeof x === "string")); } catch { /* keep empty */ }
  }, []);
  const bookmarkKey = (x: { ar: string; ref: string }) => `${x.ref}:${x.ar}`;
  const toggleSaved = (key: string) => {
    const next = saved.includes(key) ? saved.filter((x) => x !== key) : [...saved, key];
    setSaved(next); localStorage.setItem("imanfitness-bookmarks", JSON.stringify(next));
  };
  const daily = HADITHS[new Date().getDate() % HADITHS.length];

  if (sec === "menu")
    return (
      <div className="flex flex-col gap-4">
        <section className="rounded-2xl border border-primary/40 bg-secondary p-5 text-center">
          <p className="text-xs uppercase tracking-widest text-muted-foreground">Hadith of the day</p>
          <p dir="rtl" className="mt-3 font-display text-2xl leading-loose text-primary">{daily?.ar}</p>
          <p className="mt-2 text-sm">{daily?.en}</p>
          <p className="mt-2 text-xs text-muted-foreground">{daily?.ref}</p>
        </section>
        {([
          ["display", "Athan Display", "Full-screen clock & prayer board", Monitor],
          ["tracker", "Salah Tracker", "Log your 5 daily prayers & streak", CheckCircle2],
          ["habits", "Daily Trackers", "Quran, dhikr, study, water, fasting", ListChecks],
          ["weekly", "Weekly Progress", "Salah, Quran, dhikr, study & fasting", ChartNoAxesCombined],
          ["saved", "Saved Hadiths & Duas", `${saved.length} favourites`, Bookmark],
          ["timer", "Study Timer", "Focus sessions: 15, 25 or 45 min", Timer],
          ["zakat", "Zakat Calculator", "Work out your 2.5% Zakat", Calculator],
          ["study", "Study Tips", `${STUDY_TIPS.length} tips for focused learning`, BookOpenCheck],
          ["calendar", "Hijri Calendar", "Islamic dates & special days", CalendarDays],
          ["hadith", "Hadiths", `${HADITHS.length} authentic narrations`, ScrollText],
          ["duas", "Duas", `${DUAS.length} daily supplications`, HandHeart],
          ["names", "Names of Allah", "Beautiful names & meanings", Sparkles],
        ] as const)
          // Display only shows when ImanPad/Clock Mode is enabled.
          .filter(([id]) => id !== "display" || isImanPadClockModeEnabled())
          .map(([id, t, s, Icon]) => (
          <Button variant="outline" key={id} onClick={() => (id === "display" ? onDisplay() : setSec(id))}
            className="h-auto justify-start gap-4 whitespace-normal rounded-lg bg-card p-4 text-left hover:border-primary">
            <Icon className="shrink-0 text-primary" />
            <span><span className="block font-display text-xl">{t}</span><span className="block text-xs text-muted-foreground">{s}</span></span>
          </Button>
        ))}
      </div>
    );

  const list = sec === "hadith" ? HADITHS.map((h) => ({ ...h, title: "" })) : sec === "duas" ? DUAS : sec === "saved" ? [...HADITHS.map((h) => ({ ...h, title: "" })), ...DUAS].filter((x) => saved.includes(bookmarkKey(x))) : null;
  return (
    <div className="flex flex-col gap-4">
      <Button variant="ghost" onClick={() => setSec("menu")} className="w-fit gap-1 text-primary"><ChevronLeft size={16} /> Back</Button>
      {sec === "saved" && list?.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">No saved hadiths or duas yet.</p>}
      {sec === "zakat" ? <ZakatCalculator /> : sec === "timer" ? <StudyTimer /> : sec === "weekly" ? <WeeklyProgress /> : sec === "tracker" ? <SalahTracker /> : sec === "calendar" ? <HijriCalendar /> : sec === "habits" ? <HabitTrackers /> : sec === "study" ? STUDY_TIPS.map((t) => <article key={t.title} className="rounded-2xl border bg-card p-5"><h3 className="font-display text-lg text-primary">{t.title}</h3><p className="mt-1 text-sm">{t.tip}</p></article>) : list ? list.map((x, i) => (
        <article key={i} className="rounded-2xl border bg-card p-5">
          {x.title && <h3 className="font-display text-lg text-primary">{x.title}</h3>}
          <p dir="rtl" className="mt-2 font-display text-2xl leading-loose">{x.ar}</p>
          <p className="mt-2 text-sm">{x.en}</p>
          <div className="mt-2 flex items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">{x.ref}</p>
            <Button variant="ghost" size="icon" aria-label={saved.includes(bookmarkKey(x)) ? "Remove bookmark" : "Save bookmark"} aria-pressed={saved.includes(bookmarkKey(x))} title={saved.includes(bookmarkKey(x)) ? "Remove bookmark" : "Save bookmark"} onClick={() => toggleSaved(bookmarkKey(x))}>
              <Bookmark className={saved.includes(bookmarkKey(x)) ? "fill-primary text-primary" : "text-muted-foreground"} size={18} />
            </Button>
          </div>
        </article>
      )) : (
        <div className="grid grid-cols-2 gap-3">
          {NAMES.map(([ar, tr, en]) => (
            <div key={tr} className="rounded-2xl border bg-card p-4 text-center">
              <p className="font-display text-2xl text-primary">{ar}</p>
              <p className="text-sm font-semibold">{tr}</p>
              <p className="text-xs text-muted-foreground">{en}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
