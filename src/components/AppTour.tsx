import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, Clock, Landmark, LayoutGrid, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import logoAsset from "@/assets/imanfitness-logo.png.asset.json";

export type AppTab = "prayer" | "quran" | "masjid" | "alarms" | "more" | "settings";
const STEPS = [
  { tab: "prayer", title: "Welcome to ImanFitness", icon: Clock, text: "Your prayer times, next-prayer countdown and Tasbih live in Prayer. Times use your location, or Cairo if location isn't available." },
  { tab: "quran", title: "Make time for Quran", icon: BookOpen, text: "Choose a surah and reciter, or repeat an ayah range for memorization. Basic includes Mic Mode; Ihsan adds Quran Tester and recitation practice." },
  { tab: "masjid", title: "Connect with your masjid", icon: Landmark, text: "Search masjids and select a local masjid to see its Iqamah times beside Athan times. Masjid registration requires Basic or Ihsan." },
  { tab: "more", title: "Build your daily rhythm", icon: LayoutGrid, text: "Find hadiths, duas, study tips and the Hijri calendar in More. Log prayers and habits, review Weekly Progress, and bookmark favourites." },
  { tab: "settings", title: "Make it yours", icon: Settings, text: "Choose a theme, muazzin and personal reminders in Settings. Enable sound and notifications there. Alerts need the app running and may be delayed in the background; a closed app cannot play Athan. Replay this tour anytime." },
] as const;
const TOUR_KEY = "imanfitness-tour-v1";

export function AppTour({ replay, onTabChange }: { replay: number; onTabChange: (tab: AppTab) => void }) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (localStorage.getItem(TOUR_KEY) === "done") return;
    const timer = setTimeout(() => { setStep(0); setOpen(true); onTabChange("prayer"); }, 3200);
    return () => clearTimeout(timer);
  }, [onTabChange]);
  useEffect(() => {
    if (!replay) return;
    setStep(0); setOpen(true); onTabChange("prayer");
  }, [replay, onTabChange]);
  const close = () => { localStorage.setItem(TOUR_KEY, "done"); setOpen(false); };
  const move = (index: number) => {
    const target = STEPS[index];
    if (!target) return;
    setStep(index); onTabChange(target.tab);
  };
  const current = STEPS[step];
  if (!current) return null;
  const Icon = current.icon;
  return (
    <Dialog open={open} onOpenChange={(value) => { if (!value) close(); }}>
      <DialogContent className="max-h-[85dvh] w-[calc(100%_-_2rem)] max-w-sm overflow-y-auto rounded-lg border-primary/40">
        <div className="flex items-center gap-3 pr-5">
          <img src={logoAsset.url} alt="ImanFitness logo" className="h-12 w-12 rounded-lg object-cover" />
          <span className="text-xs uppercase tracking-widest text-primary">ImanFitness · Tour</span>
        </div>
        <Icon size={30} className="mt-2 text-primary" aria-hidden="true" />
        <DialogTitle className="font-display text-2xl leading-normal">{current.title}</DialogTitle>
        <DialogDescription className="leading-relaxed">{current.text}</DialogDescription>
        <div className="flex gap-1.5" aria-label={`Step ${step + 1} of ${STEPS.length}`}>
          {STEPS.map((s, i) => <span key={s.tab} className={`h-1 flex-1 rounded-full ${i <= step ? "bg-primary" : "bg-muted"}`} />)}
        </div>
        <div className="flex items-center justify-between gap-2">
          <Button variant="ghost" size="sm" onClick={close}>Skip tour</Button>
          <div className="flex gap-2">
            {step > 0 && <Button variant="outline" size="icon" aria-label="Previous tour step" onClick={() => move(step - 1)}><ArrowLeft size={16} /></Button>}
            <Button onClick={() => step === STEPS.length - 1 ? close() : move(step + 1)}>
              {step === STEPS.length - 1 ? "Finish tour" : "Next"}<ArrowRight size={16} />
            </Button>
          </div>
        </div>
        <p className="text-center text-xs text-primary">Made By Al-Islam MD</p>
      </DialogContent>
    </Dialog>
  );
}