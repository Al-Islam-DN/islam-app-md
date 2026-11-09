import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

const PRESETS = [15, 25, 45] as const;

export function StudyTimer() {
  const [mins, setMins] = useState(25);
  const [left, setLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setLeft((s) => {
      if (s <= 1) { setRunning(false); navigator.vibrate?.(400); return 0; }
      return s - 1;
    }), 1000);
    return () => clearInterval(t);
  }, [running]);
  const pick = (m: number) => { setMins(m); setLeft(m * 60); setRunning(false); };
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  return (
    <section className="rounded-2xl border bg-card p-5 text-center">
      <h2 className="font-display text-2xl text-primary">Study Timer</h2>
      <p className="text-xs text-muted-foreground">Begin with Bismillah, focus, then rest.</p>
      <p className="my-4 font-mono text-6xl tabular-nums" aria-live="polite">{mm}:{ss}</p>
      {left === 0 && <p className="mb-3 text-sm text-primary">Session complete — take a short break.</p>}
      <div className="mb-3 flex justify-center gap-2">
        {PRESETS.map((m) => <Button key={m} size="sm" variant={mins === m ? "default" : "outline"} onClick={() => pick(m)}>{m} min</Button>)}
      </div>
      <div className="flex justify-center gap-2">
        <Button onClick={() => setRunning((r) => !r)} disabled={left === 0}>{running ? "Pause" : "Start"}</Button>
        <Button variant="outline" onClick={() => pick(mins)}>Reset</Button>
      </div>
    </section>
  );
}
