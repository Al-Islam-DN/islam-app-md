import { Battery, Link2, MapPin, Tablet } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ImanPadLink() {
  return (
    <section aria-labelledby="imanpad-link-title" className="rounded-2xl border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="imanpad-link-title" className="flex items-center gap-2 font-display text-2xl text-primary">
            <Tablet size={24} /> ImanFitness-Pad Link
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Bind your ImanFitness-Pad to check its battery and track it from ImanFitness.
          </p>
        </div>
        <span className="rounded-full border border-primary/40 bg-accent px-3 py-1 text-xs font-semibold text-primary">
          Coming Soon
        </span>
      </div>

      <div className="mt-4 rounded-xl border border-dashed p-4">
        <p className="font-semibold">ImanFitness-Pad Link Coming Soon</p>
        <p className="mt-1 text-sm text-muted-foreground">
          No pad is connected yet. Binding will open when ImanFitness-Pad Link is ready.
        </p>
        <label className="mt-4 block text-sm font-medium" htmlFor="imanpad-bind-code">
          Pad bind code
        </label>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input
            id="imanpad-bind-code"
            disabled
            placeholder="Bind code coming soon"
            className="min-w-0 flex-1 rounded-lg border bg-secondary px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-60"
          />
          <Button disabled className="gap-2">
            <Link2 size={16} /> Bind ImanFitness-Pad
          </Button>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border p-4">
          <h3 className="flex items-center gap-2 font-semibold">
            <Battery size={18} className="text-primary" /> Pad battery
          </h3>
          <p className="mt-2 font-mono text-3xl tabular-nums">--%</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Battery will show here after a pad is bound. No live battery data yet.
          </p>
        </div>
        <div className="rounded-xl border p-4">
          <h3 className="flex items-center gap-2 font-semibold">
            <MapPin size={18} className="text-primary" /> Track ImanFitness-Pad
          </h3>
          <div className="mt-3 grid min-h-20 place-items-center rounded-lg border border-dashed bg-secondary/60 px-3 text-center text-xs text-muted-foreground">
            Location map coming soon
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Tracking will show here after a pad is bound. No live location data yet.
          </p>
        </div>
      </div>
    </section>
  );
}
