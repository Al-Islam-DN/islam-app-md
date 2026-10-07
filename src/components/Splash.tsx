import { useEffect, useState } from "react";

export function Splash() {
  const [phase, setPhase] = useState<"show" | "fade" | "gone">("show");
  useEffect(() => {
    const a = setTimeout(() => setPhase("fade"), 2500);
    const b = setTimeout(() => setPhase("gone"), 3000);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  if (phase === "gone") return null;
  return (
    <div className={`fixed inset-0 z-[100] grid place-items-center bg-background transition-opacity duration-500 ${phase === "fade" ? "opacity-0" : "opacity-100"}`}>
      <div className="flex flex-col items-center gap-3 animate-[splashIn_1.5s_ease-out_both]">
        <svg viewBox="0 0 120 120" className="h-28 w-28 text-primary" fill="none" stroke="currentColor" strokeWidth="3">
          <path d="M70 18a32 32 0 1 0 22 50 26 26 0 1 1-22-50z" fill="currentColor" stroke="none" />
          <path d="M92 22l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z" fill="currentColor" stroke="none" />
          <path d="M30 104V82q15-18 30 0v22M60 104V78q15-18 30 4v22M20 104h80M45 70v-6M75 66v-6" />
        </svg>
        <p className="text-4xl font-bold text-primary">Sakinah</p>
        <p className="text-sm text-primary/80">SakinahSync</p>
        <p className="text-xs tracking-[0.25em] text-muted-foreground">( MADE BY AL-ISLAM MD )</p>
        <div className="mt-4 h-7 w-7 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
      </div>
    </div>
  );
}
