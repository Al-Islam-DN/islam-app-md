import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import logoAsset from "@/assets/imanfitness-logo.png.asset.json";

export type AppTab = "prayer" | "quran" | "masjid" | "alarms" | "more" | "settings";

type Step = { tab: AppTab; target: string; title: string; text: string };

const STEPS: Step[] = [
  { tab: "prayer", target: "home-prayer", title: "Assalamu alaikum! Prayer first 🕌",
    text: "Your prayer times and next-prayer countdown live here. Everything in ImanFitness is free." },
  { tab: "prayer", target: "tasbih", title: "Tasbih counter",
    text: "Tap the big circle to count dhikr. Reset anytime with the button above it." },
  { tab: "masjid", target: "masjid-create", title: "Create your masjid — Free",
    text: "Tap here to create your masjid free, add its picture, video and iqamah times. After you create it, your 🕌 masjid badge shows right next to your name." },
  { tab: "masjid", target: "employee-area", title: "Masjid employees",
    text: "Work at a masjid? Request employee access on its card. Staff verify and approve, then you can manage iqamah times and events." },
  { tab: "quran", target: "quran-powered", title: "Quran, powered by Al-Quran Al Ghani",
    text: "Recitations are powered by our app, Al-Quran Al Ghani — Yasser Al-Dosari and more reciters, Mic Mode and Quran Tester, all free." },
  { tab: "settings", target: "profile-panel", title: "Your profile, like Discord & WhatsApp",
    text: "Manage your avatar, display name, @username and About status here. Your masjid badge sits right next to your name." },
  { tab: "settings", target: "notifications", title: "Notifications & Athan alerts",
    text: "Turn on notifications and audio alerts in Settings so Athan and reminders reach you on time. Replay this tour anytime from Settings." },
];

const TOUR_KEY = "imanfitness-tour-v2";

export function AppTour({ replay, onTabChange }: { replay: number; onTabChange: (tab: AppTab) => void }) {
  const [offer, setOffer] = useState(false);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const stepRef = useRef(0);
  stepRef.current = step;

  const finish = useCallback(() => {
    localStorage.setItem(TOUR_KEY, "done");
    setOpen(false); setOffer(false); setRect(null);
  }, []);

  const locate = useCallback((index: number, tries = 0) => {
    const s = STEPS[index];
    if (!s) return finish();
    onTabChange(s.tab);
    window.setTimeout(() => {
      if (stepRef.current !== index) return;
      const el = document.querySelector<HTMLElement>(`[data-tour="${s.target}"]`);
      if (!el) {
        // Skip missing targets instead of getting stuck.
        if (tries < 2) return locate(index, tries + 1);
        if (index < STEPS.length - 1) { setStep(index + 1); return locate(index + 1); }
        return finish();
      }
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      window.setTimeout(() => {
        if (stepRef.current === index) setRect(el.getBoundingClientRect());
      }, 350);
    }, 120);
  }, [finish, onTabChange]);

  const start = useCallback(() => {
    setOffer(false); setOpen(true); setStep(0); stepRef.current = 0; locate(0);
  }, [locate]);

  // First visit: offer the tour, never force it.
  useEffect(() => {
    if (localStorage.getItem(TOUR_KEY) === "done") return;
    const timer = setTimeout(() => setOffer(true), 1400);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => { if (replay) start(); }, [replay, start]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") finish(); };
    const onResize = () => locate(stepRef.current);
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("resize", onResize); };
  }, [open, finish, locate]);

  const move = (index: number) => {
    if (index < 0) return;
    if (index >= STEPS.length) return finish();
    setStep(index); stepRef.current = index; setRect(null); locate(index);
  };

  if (offer && !open) {
    return (
      <div className="fixed bottom-24 left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 rounded-3xl border border-primary/50 bg-card p-4 shadow-xl lg:bottom-8 lg:left-auto lg:right-8 lg:translate-x-0" role="dialog" aria-label="Tour offer">
        <div className="flex items-center gap-3">
          <img src={logoAsset.url} alt="" className="h-11 w-11 rounded-xl object-cover" />
          <div>
            <p className="font-display text-lg leading-tight">New here? Take the tour 🕌</p>
            <p className="text-xs text-muted-foreground">Prayer, free masjid + badge, Quran, profile — 1 minute.</p>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button onClick={start} className="rounded-xl bg-primary py-2.5 text-sm font-bold text-primary-foreground">Start tour</button>
          <button onClick={finish} className="rounded-xl border py-2.5 text-sm font-semibold">Not now</button>
        </div>
      </div>
    );
  }

  if (!open) return null;
  const current = STEPS[step];
  if (!current) return null;

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-label="ImanFitness tour">
      <div className="absolute inset-0 bg-background/60 backdrop-blur-[2px]" onClick={finish} />
      {rect && (
        <div aria-hidden className="pointer-events-none absolute rounded-2xl border-4 border-primary shadow-[0_0_0_9999px_rgba(0,0,0,0.35)] transition-all duration-300"
          style={{ left: rect.left - 6, top: rect.top - 6, width: rect.width + 12, height: rect.height + 12 }} />
      )}
      <div className="absolute bottom-24 left-1/2 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-3xl border border-primary/50 bg-card p-5 shadow-2xl lg:bottom-10 lg:left-auto lg:right-10 lg:translate-x-0">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <img src={logoAsset.url} alt="" className="h-9 w-9 rounded-lg object-cover" />
            <span className="text-[11px] font-bold uppercase tracking-widest text-primary">
              Tour · {step + 1} of {STEPS.length}
            </span>
          </div>
          <button aria-label="Close tour" onClick={finish} className="text-muted-foreground hover:text-primary"><X size={20} /></button>
        </div>
        <h3 className="mt-3 font-display text-2xl leading-tight">{current.title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{current.text}</p>
        <div className="mt-4 flex items-center justify-center gap-1.5" aria-label={`Step ${step + 1} of ${STEPS.length}`}>
          {STEPS.map((s, i) => (
            <span key={s.target} className={`h-2 rounded-full transition-all ${i === step ? "w-6 bg-primary" : i < step ? "w-2 bg-primary/60" : "w-2 bg-muted"}`} />
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between gap-2">
          <button onClick={finish} className="rounded-xl px-3 py-2 text-sm font-semibold text-muted-foreground hover:bg-accent">Skip tour</button>
          <div className="flex gap-2">
            {step > 0 && (
              <button onClick={() => move(step - 1)} className="flex items-center gap-1 rounded-xl border px-3 py-2 text-sm font-semibold">
                <ArrowLeft size={16} /> Back
              </button>
            )}
            <button onClick={() => move(step + 1)} className="flex items-center gap-1 rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">
              {step === STEPS.length - 1 ? "Finish 🎉" : "Next"} <ArrowRight size={16} />
            </button>
          </div>
        </div>
        <p className="mt-3 text-center text-[11px] tracking-[0.2em] text-primary">MADE BY AL-ISLAM MD</p>
      </div>
    </div>
  );
}
