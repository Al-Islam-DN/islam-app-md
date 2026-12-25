import { ExternalLink, MonitorPlay } from "lucide-react";

/**
 * Display screens moved out of ImanFitness.
 * This card is the replacement entry point: it links to the separate
 * ImanPad Signage app instead of opening a display inside ImanFitness.
 */
export function ImanPadSignageCard() {
  return (
    <section
      aria-label="ImanPad Signage separate app"
      className="rounded-2xl border border-primary/40 bg-primary/5 p-5"
    >
      <h2 className="flex items-center gap-2 font-display text-2xl text-primary">
        <MonitorPlay size={22} /> ImanPad Signage is now a separate app
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Display screens are no longer inside ImanFitness. Open the separate
        ImanPad Signage app for masjid and home display screens.
      </p>
      <a
        href="https://imanpad-signage.vercel.app"
        target="_blank"
        rel="noopener noreferrer"
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-bold text-primary-foreground hover:opacity-90"
      >
        Open ImanPad Signage <ExternalLink size={16} />
      </a>
    </section>
  );
}
