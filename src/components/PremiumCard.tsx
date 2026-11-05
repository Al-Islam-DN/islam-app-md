import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Crown, Lock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { ownerUnlock } from "@/lib/premium.functions";
import type { Tier } from "@/hooks/use-tier";
import type { User } from "@supabase/supabase-js";

const PLANS = [
  { id: "basic", name: "Basic", month: "$2", year: "$29.99", perks: ["Mic Mode in Quran recitation", "Add your Masjid"] },
  { id: "nitro", name: "NITRO", month: "$9.99", year: "$99.99", perks: ["Everything in Basic", "Quran Tester", "All future premium features"] },
] as const;

export function PremiumCard({ user, tier, refresh }: { user: User | null; tier: Tier; refresh: () => void }) {
  const unlock = useServerFn(ownerUnlock);
  const [open, setOpen] = useState(false);
  const [pw, setPw] = useState("");
  const [email, setEmail] = useState("");
  const [plan, setPlan] = useState<"basic" | "nitro">("nitro");
  const [msg, setMsg] = useState("");

  const doUnlock = async () => {
    setMsg("");
    try {
      const r = await unlock({ data: { password: pw, email, tier: plan } });
      setMsg(r.ok ? `✓ ${email} now has ${plan.toUpperCase()}` : r.error);
      if (r.ok) { setPw(""); refresh(); }
    } catch (e) { setMsg(e instanceof Error ? e.message : "Failed"); }
  };

  return (
    <section className="rounded-2xl border bg-card p-5">
      <h2 className="flex items-center gap-2 font-display text-2xl text-primary"><Crown size={20} /> Premium</h2>
      {user ? (
        <div className="mt-2 flex items-center justify-between text-sm">
          <span>{user.email} · <b className="uppercase text-primary">{tier}</b></span>
          <button onClick={() => supabase.auth.signOut()} className="text-xs text-muted-foreground underline">Sign out</button>
        </div>
      ) : (
        <Link to="/auth" className="mt-3 block rounded-xl bg-primary py-2.5 text-center font-semibold text-primary-foreground">Sign in to unlock premium</Link>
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
      <p className="mt-3 text-xs text-muted-foreground">Card checkout is coming soon. Beta testers get NITRO free — email <b>al-islam-md@agentmail.to</b> for approval, then sign in with that same email.</p>
      <button onClick={() => setOpen(!open)} className="mt-3 flex items-center gap-1 text-xs text-muted-foreground"><Lock size={12} /> Owner Unlock</button>
      {open && (
        <div className="mt-2 flex flex-col gap-2 rounded-xl border p-3">
          <input type="password" placeholder="Owner password" value={pw} onChange={(e) => setPw(e.target.value)} className="rounded-lg border bg-background px-3 py-2 text-sm" />
          <input type="email" placeholder="Tester's email" value={email} onChange={(e) => setEmail(e.target.value)} className="rounded-lg border bg-background px-3 py-2 text-sm" />
          <select value={plan} onChange={(e) => setPlan(e.target.value as "basic" | "nitro")} className="rounded-lg border bg-background px-3 py-2 text-sm">
            <option value="nitro">NITRO</option><option value="basic">Basic</option>
          </select>
          <button onClick={doUnlock} className="rounded-lg bg-primary py-2 text-sm font-semibold text-primary-foreground">Grant access</button>
          {msg && <p className="text-xs text-primary">{msg}</p>}
        </div>
      )}
    </section>
  );
}

export function Locked({ need }: { need: "Basic" | "NITRO" }) {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-dashed p-3 text-xs text-muted-foreground">
      <Lock size={14} /> Requires {need}. Open Settings → Premium to unlock.
    </div>
  );
}
