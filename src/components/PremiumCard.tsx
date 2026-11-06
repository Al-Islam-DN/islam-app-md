import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Crown, Lock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { ownerUnlock } from "@/lib/premium.functions";
import type { Tier } from "@/hooks/use-tier";
import type { User } from "@supabase/supabase-js";
import { Button } from "@/components/ui/button";
import { PLANS, tierName } from "@/lib/plans";


export function PremiumCard({ user, tier, refresh }: { user: User | null; tier: Tier; refresh: () => void }) {
  const unlock = useServerFn(ownerUnlock);
  const [open, setOpen] = useState(false);
  const [pw, setPw] = useState("");
  const [email, setEmail] = useState("");
  const [plan, setPlan] = useState<"basic" | "nitro">("nitro");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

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
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted-foreground">Card checkout is not available yet. Beta testers get Ihsan free — email <b>al-islam-md@agentmail.to</b> for approval, then sign in with that same email.</p>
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
