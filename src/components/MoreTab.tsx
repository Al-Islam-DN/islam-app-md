import { useState } from "react";
import { Monitor, ScrollText, HandHeart, Sparkles, ChevronLeft, CheckCircle2, CalendarDays, BookOpenCheck, ListChecks } from "lucide-react";
import { SalahTracker, HijriCalendar, HabitTrackers } from "@/components/TrackerCalendar";
import { DUAS, HADITHS, NAMES, STUDY_TIPS } from "@/lib/content";

type Sec = "menu" | "hadith" | "duas" | "names" | "tracker" | "calendar" | "habits" | "study";

export function MoreTab({ onDisplay }: { onDisplay: () => void }) {
  const [sec, setSec] = useState<Sec>("menu");
  const daily = HADITHS[new Date().getDate() % HADITHS.length]!;

  if (sec === "menu")
    return (
      <div className="flex flex-col gap-4">
        <section className="rounded-2xl border border-primary/40 bg-secondary p-5 text-center">
          <p className="text-xs uppercase tracking-widest text-muted-foreground">Hadith of the day</p>
          <p dir="rtl" className="mt-3 font-display text-2xl leading-loose text-primary">{daily.ar}</p>
          <p className="mt-2 text-sm">{daily.en}</p>
          <p className="mt-2 text-xs text-muted-foreground">{daily.ref}</p>
        </section>
        {([
          ["display", "Athan Display", "Full-screen clock & prayer board", Monitor],
          ["tracker", "Salah Tracker", "Log your 5 daily prayers & streak", CheckCircle2],
          ["habits", "Daily Trackers", "Quran, dhikr, study, water, fasting", ListChecks],
          ["study", "Study Tips", `${STUDY_TIPS.length} tips for focused learning`, BookOpenCheck],
          ["calendar", "Hijri Calendar", "Islamic dates & special days", CalendarDays],
          ["hadith", "Hadiths", `${HADITHS.length} authentic narrations`, ScrollText],
          ["duas", "Duas", `${DUAS.length} daily supplications`, HandHeart],
          ["names", "Names of Allah", "Beautiful names & meanings", Sparkles],
        ] as const).map(([id, t, s, Icon]) => (
          <button key={id} onClick={() => (id === "display" ? onDisplay() : setSec(id))}
            className="flex items-center gap-4 rounded-2xl border bg-card p-4 text-left hover:border-primary">
            <Icon className="text-primary" />
            <div><p className="font-display text-xl">{t}</p><p className="text-xs text-muted-foreground">{s}</p></div>
          </button>
        ))}
      </div>
    );

  const list = sec === "hadith" ? HADITHS.map((h) => ({ ...h, title: "" })) : sec === "duas" ? DUAS : null;
  return (
    <div className="flex flex-col gap-4">
      <button onClick={() => setSec("menu")} className="flex items-center gap-1 text-sm text-primary"><ChevronLeft size={16} /> Back</button>
      {sec === "tracker" ? <SalahTracker /> : sec === "calendar" ? <HijriCalendar /> : sec === "habits" ? <HabitTrackers /> : sec === "study" ? STUDY_TIPS.map((t) => <article key={t.title} className="rounded-2xl border bg-card p-5"><h3 className="font-display text-lg text-primary">{t.title}</h3><p className="mt-1 text-sm">{t.tip}</p></article>) : list ? list.map((x, i) => (
        <article key={i} className="rounded-2xl border bg-card p-5">
          {x.title && <h3 className="font-display text-lg text-primary">{x.title}</h3>}
          <p dir="rtl" className="mt-2 font-display text-2xl leading-loose">{x.ar}</p>
          <p className="mt-2 text-sm">{x.en}</p>
          <p className="mt-2 text-xs text-muted-foreground">{x.ref}</p>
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
