import { useState } from "react";
import { Input } from "@/components/ui/input";
import { zakatDue } from "@/lib/zakat";

export function ZakatCalculator() {
  const [assets, setAssets] = useState("");
  const [debts, setDebts] = useState("");
  const [nisab, setNisab] = useState("6000");
  const due = zakatDue(Number(assets) || 0, Number(debts) || 0, Number(nisab) || 0);
  return (
    <section className="rounded-2xl border bg-card p-5">
      <h2 className="font-display text-2xl text-primary">Zakat Calculator</h2>
      <p className="text-xs text-muted-foreground">2.5% of savings held for a lunar year above nisab. Check nisab with your local scholar.</p>
      {([["Savings, gold & cash", assets, setAssets], ["Debts due now", debts, setDebts], ["Nisab value", nisab, setNisab]] as const).map(([label, v, set]) => (
        <label key={label} className="mt-3 block text-sm">{label}
          <Input type="number" min="0" inputMode="decimal" value={v} onChange={(e) => set(e.target.value)} className="mt-1" />
        </label>
      ))}
      <p className="mt-4 text-center text-sm">Zakat due</p>
      <p className="text-center font-mono text-4xl text-primary" aria-live="polite">{due.toFixed(2)}</p>
      {due === 0 && Number(assets) > 0 && <p className="text-center text-xs text-muted-foreground">Below nisab — no Zakat due.</p>}
    </section>
  );
}
