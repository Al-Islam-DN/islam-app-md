import { useEffect, useState } from "react";
import logoAsset from "@/assets/imanfitness-logo.png.asset.json";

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
        <img src={logoAsset.url} alt="ImanFitness logo" className="h-44 w-44 rounded-3xl object-cover shadow-lg shadow-primary/20" />
        <p className="text-4xl font-bold text-primary">ImanFitness</p>
        <p className="text-sm text-primary/80">إيمان</p>
        <p className="text-xs tracking-[0.25em] text-muted-foreground">( MADE BY AL-ISLAM MD )</p>
        <div className="mt-4 h-7 w-7 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
      </div>
    </div>
  );
}
