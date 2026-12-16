import { useEffect, useState } from "react";
import { Battery, Clock3, HeartHandshake, Home, Landmark, Link2, Mail, ShieldAlert, Tablet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Locked } from "@/components/PremiumCard";
import { hasPlus, type Tier } from "@/lib/plans";
import { isImanPadClockModeEnabled, setImanPadClockMode } from "@/lib/imanpad-mode";

const ORDER_EMAIL = "dawude627@gmail.com";

function orderMailto(product: string) {
  const subject = encodeURIComponent(`Buy ${product} — ImanFitness Pads`);
  const body = encodeURIComponent(
    `Assalamu alaikum,\n\nI would like to buy: ${product}\nQuantity: 1\nFor: Masjid / Home (delete one)\nMasjid or home name: \nCity / area: \nMy name: \n\nPlease reply with the price, availability and a secure Square or Stripe payment link.\n\nJazakumullah khairan.`,
  );
  return `mailto:${ORDER_EMAIL}?subject=${subject}&body=${body}`;
}

type PairedPad = { code: string; name: string; pairedAt: string };

function loadPaired(): PairedPad | null {
  try {
    const raw = localStorage.getItem("pairedImanPad");
    return raw ? (JSON.parse(raw) as PairedPad) : null;
  } catch {
    return null;
  }
}

/**
 * ImanPad tab: pair a pad, "I Am An ImanPad" official mode for the pad itself,
 * and buying ImanFitness Pads / ImanClock by email (no public payment link).
 */
export function ImanPadLink({ onOpenDisplay, tier = "free", onUpgrade }: { onOpenDisplay?: () => void; tier?: Tier; onUpgrade?: () => void }) {
  const plus = hasPlus(tier); // ImanPad kiosk mode is Masjid Plus.
  const [pairCode, setPairCode] = useState<string>(() => {
    try { return localStorage.getItem("imanPadPairCode") ?? ""; } catch { return ""; }
  });
  const [enterCode, setEnterCode] = useState("");
  const [padName, setPadName] = useState("");
  const [paired, setPaired] = useState<PairedPad | null>(loadPaired);
  const [pairMsg, setPairMsg] = useState("");
  const [official, setOfficial] = useState<boolean>(() => {
    try { return localStorage.getItem("officialImanPad") === "on"; } catch { return false; }
  });
  const [battery, setBattery] = useState<string>("--%");

  useEffect(() => {
    const nav = navigator as Navigator & {
      getBattery?: () => Promise<{ level: number; charging: boolean; addEventListener: (t: string, f: () => void) => void }>;
    };
    let alive = true;
    nav.getBattery?.().then((b) => {
      const update = () => { if (alive) setBattery(`${Math.round(b.level * 100)}%${b.charging ? " ⚡" : ""}`); };
      update();
      b.addEventListener("levelchange", update);
      b.addEventListener("chargingchange", update);
    }).catch(() => {});
    return () => { alive = false; };
  }, []);

  const makeCode = () => {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    setPairCode(code);
    try { localStorage.setItem("imanPadPairCode", code); } catch { /* ignore */ }
    setPairMsg("Show this code, then type it on your phone in Pair an ImanPad below.");
  };

  const pair = () => {
    const code = enterCode.replace(/\D/g, "");
    if (code.length !== 6) {
      setPairMsg("Type the 6-number pair code shown on the ImanPad.");
      return;
    }
    const pad: PairedPad = {
      code,
      name: padName.trim() || "My ImanPad",
      pairedAt: new Date().toISOString(),
    };
    setPaired(pad);
    try { localStorage.setItem("pairedImanPad", JSON.stringify(pad)); } catch { /* ignore */ }
    setPairMsg(`✅ Paired with ${pad.name}. Pairing is saved on this device.`);
  };

  const unpair = () => {
    setPaired(null);
    try { localStorage.removeItem("pairedImanPad"); } catch { /* ignore */ }
    setPairMsg("Pad unpaired on this device.");
  };

  const toggleOfficial = (v: boolean) => {
    if (v && !plus) { onUpgrade?.(); return; }
    setOfficial(v);
    try {
      localStorage.setItem("officialImanPad", v ? "on" : "off");
    } catch { /* ignore */ }
    // Display only shows when ImanPad/Clock Mode is enabled; turning
    // Official Mode off hides the display again.
    setImanPadClockMode(v);
    if (v) onOpenDisplay?.();
  };

  const products = [
    {
      icon: Landmark,
      name: "ImanFitness Pad for Masjid",
      text: "Athan & iqamah display pad for the masjid wall: Salah times, masjid image, announcements, donation and Salah time changes — swipe between displays.",
    },
    {
      icon: Home,
      name: "ImanFitness Pad for Home",
      text: "The same ImanPad display for home: never miss Athan or iqamah, with announcements and Quran daily on screen.",
    },
    {
      icon: Clock3,
      name: "ImanClock",
      text: "ImanFitness clock display for Masjid & Home — big clock, next Athan countdown and Salah times.",
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      <section aria-labelledby="imanpad-pair-title" className="rounded-2xl border bg-card p-5">
        <h2 id="imanpad-pair-title" className="flex items-center gap-2 font-display text-2xl text-primary">
          <Tablet size={24} /> Pair Your ImanPad
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Pair an ImanFitness Pad with this device using the 6-number code shown on the pad.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-dashed p-4">
            <p className="font-semibold">On the ImanPad</p>
            <p className="mt-1 text-sm text-muted-foreground">Make a pair code on the pad, then type it on your phone.</p>
            {pairCode && (
              <p className="mt-3 text-center font-mono text-5xl font-bold tracking-[0.2em] text-primary" aria-label={`Pair code ${pairCode}`}>
                {pairCode}
              </p>
            )}
            <Button onClick={makeCode} variant="outline" className="mt-3 w-full gap-2">
              <Link2 size={16} /> {pairCode ? "Make a new pair code" : "Show my pair code"}
            </Button>
          </div>

          <div className="rounded-xl border p-4">
            <p className="font-semibold">On your phone</p>
            {paired ? (
              <>
                <p className="mt-2 text-lg font-bold">✅ {paired.name} paired</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Code {paired.code} · paired {new Date(paired.pairedAt).toLocaleDateString()}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {onOpenDisplay && isImanPadClockModeEnabled() && <Button onClick={onOpenDisplay}>Open display</Button>}
                  <Button onClick={unpair} variant="outline">Unpair</Button>
                </div>
                {!isImanPadClockModeEnabled() && <p className="mt-2 text-xs text-muted-foreground">Display only shows when ImanPad/Clock Mode is enabled above.</p>}
              </>
            ) : (
              <>
                <label className="mt-2 block text-sm font-medium" htmlFor="imanpad-pair-code">Pair code from the pad</label>
                <input
                  id="imanpad-pair-code"
                  inputMode="numeric"
                  maxLength={6}
                  value={enterCode}
                  onChange={(e) => setEnterCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="123456"
                  className="mt-1 w-full rounded-lg border bg-secondary px-3 py-2 text-center font-mono text-2xl tracking-[0.3em]"
                />
                <label className="mt-3 block text-sm font-medium" htmlFor="imanpad-pair-name">Pad name</label>
                <input
                  id="imanpad-pair-name"
                  value={padName}
                  onChange={(e) => setPadName(e.target.value)}
                  placeholder="Masjid ImanPad / Home ImanPad"
                  className="mt-1 w-full rounded-lg border bg-secondary px-3 py-2 text-sm"
                />
                <Button onClick={pair} className="mt-3 w-full gap-2">
                  <Link2 size={16} /> Pair ImanPad
                </Button>
              </>
            )}
          </div>
        </div>
        {pairMsg && <p className="mt-3 text-sm font-semibold text-primary" role="status">{pairMsg}</p>}

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border p-4">
            <h3 className="flex items-center gap-2 font-semibold">
              <Battery size={18} className="text-primary" /> This device battery
            </h3>
            <p className="mt-2 font-mono text-3xl tabular-nums">{battery}</p>
            <p className="mt-1 text-xs text-muted-foreground">Shown when this browser reports battery. Keep the pad plugged in on display.</p>
          </div>
          <div className="rounded-xl border p-4">
            <h3 className="font-semibold">Pad status</h3>
            <p className="mt-2 text-lg font-bold">{official && plus ? "🟢 Official ImanPad mode ON" : paired ? `Paired: ${paired.name}` : "No pad paired yet"}</p>
            <p className="mt-1 text-xs text-muted-foreground">Cloud battery & tracking for a pad in another place is coming soon — no live location data yet.</p>
          </div>
        </div>
      </section>

      <section aria-labelledby="official-imanpad-title" className="rounded-2xl border border-primary/50 bg-primary/5 p-5">
        <h2 id="official-imanpad-title" className="flex items-center gap-2 font-display text-2xl text-primary">
          <Tablet size={24} /> I Am An ImanPad — Official Mode
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Turn this on <strong>on the pad itself</strong>. This device becomes an official ImanPad:
          it opens the multiple displays (swipe left / right — Salah Times, Masjid Image,
          Announcements, Donation, Salah Changes), keeps the screen awake while displaying,
          and opens the display automatically when ImanFitness starts. It stays on until you press Close.
        </p>
        {!plus && <div className="mt-4"><Locked need="Masjid Plus" feature="ImanPad kiosk mode (Official Mode)" onUpgrade={onUpgrade} /></div>}
        <label className="mt-4 flex items-center justify-between rounded-xl border bg-card px-4 py-3 text-sm font-bold">
          I Am An ImanPad (Official Mode){plus ? "" : " — 🔒 Masjid Plus"}
          <input
            type="checkbox"
            disabled={!plus && !official}
            checked={official && plus}
            onChange={(e) => toggleOfficial(e.target.checked)}
            className="h-6 w-6 accent-primary"
            aria-label="I Am An ImanPad official mode"
          />
        </label>
        {official && plus && (
          <p className="mt-3 rounded-xl border border-primary/40 bg-accent px-4 py-3 text-sm font-bold text-primary" role="status">
            🟢 Official ImanPad — this device is set as an ImanPad for Masjid & Home.
          </p>
        )}
        {onOpenDisplay && official && plus && (
          <Button onClick={onOpenDisplay} className="mt-4 w-full py-3 font-bold">
            Open Official ImanPad Display
          </Button>
        )}
        {!(official && plus) && <p className="mt-3 text-xs text-muted-foreground">Display only shows when ImanPad/Clock Mode is enabled.</p>}
        <p className="mt-3 text-xs text-muted-foreground">
          Tip: set the tablet screen timeout to Never and keep ImanFitness open in Recent apps so Athan is never missed.
        </p>
      </section>

      <section aria-labelledby="buy-imanpad-title" className="rounded-2xl border bg-card p-5">
        <h2 id="buy-imanpad-title" className="flex items-center gap-2 font-display text-2xl text-primary">
          <HeartHandshake size={24} /> Buy ImanFitness Pads & ImanClock
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          ImanFitness Pads are available for <strong>Masjid & Home</strong>, and so is ImanClock.
          To buy, email us — there is <strong>no public payment link</strong>. We reply from{" "}
          <strong>{ORDER_EMAIL}</strong> with the price, availability and a secure Square or Stripe payment link.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {products.map(({ icon: Icon, name, text }) => (
            <div key={name} className="flex flex-col rounded-xl border p-4">
              <h3 className="flex items-center gap-2 font-semibold">
                <Icon size={18} className="text-primary" /> {name}
              </h3>
              <p className="mt-2 flex-1 text-sm text-muted-foreground">{text}</p>
              <a
                href={orderMailto(name)}
                className="mt-3 flex items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2.5 text-sm font-bold text-primary-foreground hover:opacity-90"
              >
                <Mail size={15} /> Email to buy
              </a>
            </div>
          ))}
        </div>
        <p className="mt-3 flex gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs leading-relaxed" role="note">
          <ShieldAlert size={16} className="mt-0.5 shrink-0" />
          <span>
            <strong>Stay safe:</strong> only trust a payment link sent in reply from the exact email{" "}
            <strong>{ORDER_EMAIL}</strong>. Never send card details by email. Donations by email also
            help make more ImanPads for masjids.
          </span>
        </p>
      </section>
    </div>
  );
}
