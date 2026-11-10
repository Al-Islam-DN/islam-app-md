import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Crown, Lock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { ownerUnlock } from "@/lib/premium.functions";
import { createCheckout, syncSubscription, openPortal } from "@/lib/stripe.functions";
import type { Tier } from "@/hooks/use-tier";
import type { User } from "@supabase/supabase-js";
import { Button } from "@/components/ui/button";
import { PLANS, tierName, type PriceKey } from "@/lib/plans";


export function PremiumCard({ user, tier, refresh }: { user: User | null; tier: Tier; refresh: () => void }) {
  const unlock = useServerFn(ownerUnlock);
  const [open, setOpen] = useState(false);
  const [pw, setPw] = useState("");
  const [email, setEmail] = useState("");
  const [plan, setPlan] = useState<"basic" | "nitro">("nitro");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const checkout = useServerFn(createCheckout);
  const sync = useServerFn(syncSubscription);
  const portal = useServerFn(openPortal);
  const [payMsg, setPayMsg] = useState("");
  const [paying, setPaying] = useState<string | null>(null);
  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    sync().then(() => refresh()).catch(() => {});
    if (window.location.search.includes("checkout=success")) setPayMsg("Thank you! Your plan is being activated.");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);
  const pay = async (price: PriceKey) => {
    setPayMsg(""); setPaying(price);
    try { const r = await checkout({ data: { price } }); window.location.href = r.url; }
    catch (e) { setPayMsg(e instanceof Error ? e.message : "Could not start checkout"); setPaying(null); }
  };
  const manage = async () => {
    setPayMsg("");
    try { const r = await portal(); window.location.href = r.url; }
    catch (e) { setPayMsg(e instanceof Error ? e.message : "Could not open billing"); }
  };
  const recheck = async () => {
    setPayMsg("Checking…");
    try { const r = await sync(); refresh(); setPayMsg(r.tier ? `Active: ${tierName(r.tier)}` : "No active subscription found"); }
    catch { setPayMsg("Could not check right now"); }
  };

  const doUnlock = async () => {
    setMsg("");
    setBusy(true);
    try {
      const r = await unlock({ data: { password: pw, email, tier: plan } });
      setMsg(r.ok ? `✓ ${email.trim()} has ${tierName(plan)} access. Sign in with that email to use it.` : r.error);
      if (r.ok) { setPw(""); refresh(); }
    } catch (e) { setMsg(e instanceof Error ? e.message : "Failed"); }
    finally { setBusy(false); }
  };

  return (
    <section className="rounded-2xl border bg-card p-5">
      <h2 className="flex items-center gap-2 font-display text-2xl text-primary"><Crown size={20} /> Premium</h2>
      {user ? (
        <div className="mt-2 flex items-center justify-between text-sm">
          <span className="min-w-0 break-words">{user.email} · <b className="text-primary">{tierName(tier)}</b></span>
          <Button variant="link" size="sm" onClick={() => supabase.auth.signOut()}>Sign out</Button>
        </div>
      ) : (
        <Button asChild className="mt-3 w-full"><Link to="/auth">Sign in to unlock premium</Link></Button>
      )}
      <div className="mt-4 grid grid-cols-2 gap-2">
        {PLANS.map((p) => (
          <div key={p.id} className={`rounded-xl border p-3 ${tier === p.id ? "border-primary bg-accent" : ""}`}>
            <p className="font-bold text-primary">{p.name}</p>
            <p className="text-sm">{p.month}/mo</p>
            <p className="text-xs text-muted-foreground">or {p.year}/yr</p>
            <ul className="mt-2 space-y-1 text-xs">{p.perks.map((x) => <li key={x}>• {x}</li>)}</ul>
            {user ? (
              <div className="mt-3 flex flex-col gap-1">
                <Button size="sm" disabled={!!paying} onClick={() => pay(`${p.id}_month` as PriceKey)}>{paying === `${p.id}_month` ? "Opening…" : `Pay ${p.month}/mo`}</Button>
                <Button size="sm" variant="outline" disabled={!!paying} onClick={() => pay(`${p.id}_year` as PriceKey)}>{paying === `${p.id}_year` ? "Opening…" : `Pay ${p.year}/yr`}</Button>
              </div>
            ) : null}
          </div>
        ))}
      </div>
      {user && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={manage}>Manage subscription</Button>
          <Button size="sm" variant="ghost" onClick={recheck}>Refresh status</Button>
        </div>
      )}
      {payMsg && <p role="status" className="mt-2 text-xs text-primary">{payMsg}</p>}
      <p className="mt-3 text-xs text-muted-foreground">Secure card payment by Stripe. Beta testers get Ihsan free — email <b>al-islam-md@agentmail.to</b> for approval, then sign in with that same email.</p>
      <Button variant="ghost" size="sm" onClick={() => setOpen(!open)} className="mt-3"><Lock size={12} /> Owner Unlock</Button>
      {open && (
        <div className="mt-2 flex flex-col gap-2 rounded-xl border p-3">
          <input aria-label="Owner password" type="password" autoComplete="off" placeholder="Owner password" value={pw} onChange={(e) => setPw(e.target.value)} className="rounded-lg border bg-background px-3 py-2 text-sm" />
          <input aria-label="Tester's email" type="email" placeholder="Tester's email" value={email} onChange={(e) => setEmail(e.target.value)} className="rounded-lg border bg-background px-3 py-2 text-sm" />
          <select value={plan} onChange={(e) => setPlan(e.target.value as "basic" | "nitro")} className="rounded-lg border bg-background px-3 py-2 text-sm">
            <option value="nitro">Ihsan</option><option value="basic">Basic</option>
          </select>
          <Button onClick={doUnlock} disabled={busy || !pw || !email}>{busy ? "Granting…" : "Grant access"}</Button>
          {msg && <p role="status" className="text-xs text-primary">{msg}</p>}
        </div>
      )}
    </section>
  );
}

export function Locked({ need }: { need: "Basic" | "Ihsan" }) {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-dashed p-3 text-xs text-muted-foreground">
      <Lock size={14} /> Requires {need}. Open Settings → Premium to unlock.
    </div>
  );
}
