import { useState } from "react";
import { BadgeCheck, Check, Crown, Landmark, Lock, Mail, ShieldAlert, Sparkles } from "lucide-react";
import type { Tier } from "@/hooks/use-tier";
import type { User } from "@supabase/supabase-js";
import { CHECKOUT_EMAIL, PLANS, checkoutMailto, tierName, isOwnerEmail } from "@/lib/plans";

/**
 * Masjid pricing: Community Free $0 / Masjid Pro $12/mo ($115/yr) /
 * Masjid Plus $29/mo ($278/yr). Checkout is by email only — no public
 * payment link. Homes are not priced yet; home/personal features stay free.
 */
export function PricingPlans({ user, tier, refresh }: { user: User | null; tier: Tier; refresh?: () => void }) {
  const [billing, setBilling] = useState<"monthly" | "yearly">("monthly");
  return (
    <section aria-labelledby="masjid-pricing-title" className="rounded-2xl border border-primary/50 bg-secondary p-5">
      <h2 id="masjid-pricing-title" className="flex items-center gap-2 font-display text-2xl text-primary">
        <Landmark size={22} /> Masjid Pricing
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Community is <strong>free</strong>. Masjid Pro and Masjid Plus are paid plans for masjids.
        Home pricing is coming later — prayer times, Quran, Athan alerts and personal notifications stay free.
      </p>
      <p className="mt-2 text-sm">
        Your plan: <strong className="text-primary">{isOwnerEmail(user?.email)?"Owner — Masjid Plus/Premium + Community (free, all tiers)":tierName(tier)}</strong>
        {user?.email ? <span className="text-muted-foreground"> · {user.email}</span> : <span className="text-muted-foreground"> · sign in with your masjid account email before checkout</span>}
        {refresh && (
          <button onClick={refresh} className="ml-2 font-semibold text-primary underline">Refresh plan</button>
        )}
      </p>

      <div className="mt-4 inline-flex rounded-full border bg-card p-1" role="group" aria-label="Billing period">
        {(["monthly", "yearly"] as const).map((b) => (
          <button
            key={b}
            onClick={() => setBilling(b)}
            aria-pressed={billing === b}
            className={`rounded-full px-4 py-1.5 text-sm font-bold capitalize ${billing === b ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
          >
            {b}{b === "yearly" ? " · save 20%" : ""}
          </button>
        ))}
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-3">
        {PLANS.map((plan) => {
          const current = tier === plan.id;
          const price = billing === "monthly" ? plan.month : plan.year;
          const note = billing === "monthly" ? plan.monthNote : plan.yearNote;
          return (
            <article key={plan.id} className={`flex flex-col rounded-2xl border bg-card p-4 ${plan.id === "nitro" ? "border-primary" : ""}`}>
              <h3 className="flex items-center gap-2 font-display text-xl">
                {plan.id === "nitro" ? <Crown size={18} className="text-primary" /> : plan.id === "basic" ? <Sparkles size={18} className="text-primary" /> : <Landmark size={18} className="text-primary" />}
                {plan.name}
                {current && <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold uppercase text-primary-foreground">Current</span>}
              </h3>
              <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-primary">{price}</p>
              <p className="text-xs text-muted-foreground">{note}</p>
              <p className="mt-2 text-xs font-semibold">{plan.bestFor}</p>
              <ul className="mt-3 flex-1 space-y-1.5 text-sm text-muted-foreground">
                {plan.perks.map((perk) => (
                  <li key={perk} className="flex gap-2"><Check size={15} className="mt-0.5 shrink-0 text-primary" /> {perk}</li>
                ))}
              </ul>
              {plan.id === "free" ? (
                <p className="mt-4 flex items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-bold text-primary">
                  <BadgeCheck size={16} /> Free — no checkout
                </p>
              ) : current ? (
                <p className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-primary py-2.5 text-sm font-bold text-primary-foreground">
                  <BadgeCheck size={16} /> {plan.name} active
                </p>
              ) : (
                <a
                  href={checkoutMailto(plan.name, billing, price, user?.email)}
                  className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-primary py-2.5 text-sm font-bold text-primary-foreground hover:opacity-90"
                >
                  <Mail size={15} /> Email checkout — {plan.name}
                </a>
              )}
            </article>
          );
        })}
      </div>

      <p className="mt-4 flex gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs leading-relaxed" role="note">
        <ShieldAlert size={16} className="mt-0.5 shrink-0" />
        <span>
          <strong>How checkout works:</strong> there is no public payment link. Email us and we reply from the exact
          email <strong>{CHECKOUT_EMAIL}</strong> with a secure Square or Stripe payment link. After payment,
          your plan is activated on the ImanFitness account email in your email — sign in with that same email,
          then tap Refresh plan. Never send card details by email.
        </span>
      </p>
      <p className="mt-3 text-xs text-muted-foreground">
        Quran recitations powered by <a className="font-semibold text-primary underline" href="https://al-quran-al-ghani.vercel.app" target="_blank" rel="noopener noreferrer">Al-Quran Al Ghani</a>.
      </p>
    </section>
  );
}

/** Compact card for Settings; full pricing lives in the Pricing tab. */
export function PremiumCard({ user, tier, refresh, onOpenPricing }: { user: User | null; tier: Tier; refresh: () => void; onOpenPricing?: () => void }) {
  return (
    <section className="rounded-2xl border border-primary/50 bg-secondary p-5">
      <h2 className="flex items-center gap-2 font-display text-2xl text-primary"><Landmark size={22} /> Masjid Plans</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Community Free $0 · Masjid Pro $12/mo ($115/yr) · Masjid Plus $29/mo ($278/yr).
        Your plan: <strong className="text-primary">{isOwnerEmail(user?.email)?"Owner — Masjid Plus/Premium + Community (free, all tiers)":tierName(tier)}</strong>
        {user?.email ? ` · ${user.email}` : ""}. Checkout is by email — no public payment link.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {onOpenPricing && (
          <button onClick={onOpenPricing} className="rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground">See masjid pricing</button>
        )}
        <button onClick={refresh} className="rounded-xl border px-4 py-2.5 text-sm font-semibold text-primary">Refresh plan</button>
      </div>
    </section>
  );
}

/** Gate shown where a Pro/Plus masjid feature is locked. */
export function Locked({ need = "Masjid Pro", feature, onUpgrade }: { need?: string; feature?: string; onUpgrade?: () => void }) {
  return (
    <div className="rounded-2xl border border-primary/40 bg-primary/5 p-4 text-center" role="note">
      <p className="flex items-center justify-center gap-2 font-bold text-primary"><Lock size={16} /> {feature ? `${feature} is a ${need} feature` : `${need} feature`}</p>
      <p className="mt-1 text-sm text-muted-foreground">
        {need === "Masjid Plus" ? "Masjid Plus is $29/mo or $278/yr." : "Masjid Pro is $12/mo or $115/yr."} Community Free stays free.
      </p>
      {onUpgrade && (
        <button onClick={onUpgrade} className="mt-3 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground">
          See masjid pricing
        </button>
      )}
    </div>
  );
}
