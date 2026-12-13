import { Gift, Landmark, BookOpen, Bell } from "lucide-react";
import type { Tier } from "@/hooks/use-tier";
import type { User } from "@supabase/supabase-js";

/** Everything in ImanFitness is free. Billing code stays dormant. */
export function PremiumCard(_props: { user: User | null; tier: Tier; refresh: () => void }) {
  return (
    <section className="rounded-2xl border border-primary/50 bg-secondary p-5">
      <h2 className="flex items-center gap-2 font-display text-2xl text-primary"><Gift size={22} /> Everything is Free</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Adding your masjid, Quran recitations, Mic Mode, Quran Tester, Athan alerts and notifications are all free — no premium, no checkout.
      </p>
      <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
        <li className="flex items-center gap-2 rounded-xl border bg-card px-3 py-2"><Landmark size={16} className="text-primary" /> Masjid adding — Free</li>
        <li className="flex items-center gap-2 rounded-xl border bg-card px-3 py-2"><BookOpen size={16} className="text-primary" /> Quran — Free</li>
        <li className="flex items-center gap-2 rounded-xl border bg-card px-3 py-2"><Bell size={16} className="text-primary" /> Notifications — Free</li>
      </ul>
      <p className="mt-3 text-xs text-muted-foreground">
        Quran recitations powered by <a className="font-semibold text-primary underline" href="https://al-quran-al-ghani.vercel.app" target="_blank" rel="noopener noreferrer">Al-Quran Al Ghani</a>.
      </p>
    </section>
  );
}

export function Locked(_props: { need?: string }) {
  return null;
}
