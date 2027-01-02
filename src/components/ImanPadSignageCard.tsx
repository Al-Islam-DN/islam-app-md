import { useEffect, useId, useState } from "react";
import { Building2, CheckCircle2, ExternalLink, HeartHandshake, Home, Link2, Mail, MonitorPlay, Phone, Radar, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type PairedPad = { code: string; name: string; pairedAt: string };

const STORAGE_KEY = "pairedImanPad";
const SIGNAGE_URL = "https://imanpad-signage.vercel.app";
const PAIR_API_URL = "https://imanpad-signage.vercel.app/api/pair";

function loadPaired(): PairedPad | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PairedPad>;
    if (!parsed.code || !parsed.pairedAt) return null;
    return {
      code: String(parsed.code),
      name: String(parsed.name || "My ImanPad"),
      pairedAt: String(parsed.pairedAt),
    };
  } catch {
    return null;
  }
}

/**
 * Pair ImanPad: the pad shows a 6-digit code in the separate ImanPad
 * Signage app; typing that code here pairs it with this device.
 * Display screens themselves stay in the separate Signage app —
 * this card does not open a display inside ImanFitness.
 */
function ImanPadSignageCardClosed() {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const codeId = `imanpad-pair-code-${uid}`;
  const nameId = `imanpad-pair-name-${uid}`;

  const [paired, setPaired] = useState<PairedPad | null>(null);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [pairing, setPairing] = useState(false);
  const [message, setMessage] = useState("");
  const [found, setFound] = useState<{ code: string; name: string }[]>([]);

  const claimCode = async (digits: string, padName: string) => {
    const pad: PairedPad = { code: digits, name: padName || "My ImanPad", pairedAt: new Date().toISOString() };
    let confirmed = false;
    try {
      const res = await fetch(PAIR_API_URL, { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "claim", code: digits }) });
      confirmed = res.ok;
      if (confirmed) {
        // Push this device's announcements/name to the pad (kiosk sync).
        let announcements: string[] = [];
        try { announcements = JSON.parse(localStorage.getItem("imanpadAnnouncements") || "[]"); } catch { /* ignore */ }
        void fetch(PAIR_API_URL, { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "config", code: digits, config: { name: pad.name, announcements } }) }).catch(() => {});
      }
    } catch { /* saved locally below, message says so */ }
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(pad)); } catch { /* ignore */ }
    setPaired(pad); setFound([]); notifyChanged();
    setMessage(confirmed ? `Paired ✓ ${pad.name} is paired with this device.`
      : `Saved on this device: ${pad.name}. The pad backend did not confirm yet — open the pad and it will sync.`);
  };

  // Auto-detect: QR scan (?pair=CODE) claims instantly; same Wi-Fi /
  // same account pads are found with no typing at all.
  useEffect(() => {
    if (loadPaired()) return;
    const q = new URLSearchParams(window.location.search).get("pair");
    if (q && /^\d{6}$/.test(q)) { void claimCode(q, "My ImanPad"); return; }
    let stop = false;
    (async () => {
      let emailHash = "";
      try {
        const { data } = await supabase.auth.getUser();
        const email = data.user?.email?.trim().toLowerCase();
        if (email) {
          const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("imanpad:" + email));
          emailHash = [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, "0")).join("");
        }
      } catch { /* guest: Wi-Fi detection still works */ }
      for (let i = 0; i < 6 && !stop; i++) {
        try {
          const res = await fetch(`${PAIR_API_URL}?discover=1${emailHash ? `&emailHash=${emailHash}` : ""}`);
          const j = await res.json();
          if (Array.isArray(j.pads) && j.pads.length) { if (!stop) setFound(j.pads); break; }
        } catch { /* offline */ }
        await new Promise((r) => setTimeout(r, 8000));
      }
    })();
    return () => { stop = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setPaired(loadPaired());
    const sync = () => setPaired(loadPaired());
    window.addEventListener("storage", sync);
    window.addEventListener("paired-imanpad-changed", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("paired-imanpad-changed", sync);
    };
  }, []);

  const notifyChanged = () =>
    window.dispatchEvent(new Event("paired-imanpad-changed"));

  const pair = async () => {
    const digits = code.replace(/\D/g, "");
    if (digits.length !== 6) {
      setMessage("Type the 6-digit code shown on your ImanPad.");
      return;
    }

    const pad: PairedPad = {
      code: digits,
      name: name.trim() || "My ImanPad",
      pairedAt: new Date().toISOString(),
    };

    setPairing(true);
    setMessage("Pairing…");

    let confirmed = false;
    let backendNote = "";
    try {
      const res = await fetch(PAIR_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "claim", code: digits }),
      });
      if (res.ok) {
        confirmed = true;
      } else {
        backendNote = `The ImanPad Signage backend did not confirm this code (status ${res.status}).`;
      }
    } catch {
      backendNote =
        "Could not reach the ImanPad Signage backend from here, so the pairing was not confirmed by the pad yet.";
    }

    // Save on this device either way, but say honestly whether the
    // Signage backend confirmed it.
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(pad));
    } catch {
      /* storage unavailable — still show the paired state for this session */
    }
    setPaired(pad);
    notifyChanged();
    setPairing(false);
    setMessage(
      confirmed
        ? `Paired ✓ ${pad.name} is paired with this device.`
        : `Saved on this device: ${pad.name} (code ${pad.code}). ${backendNote} Check the code on the pad and pair again if the pad does not show as paired.`,
    );
  };

  const unpair = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
    setPaired(null);
    setCode("");
    notifyChanged();
    setMessage("ImanPad unpaired on this device.");
  };

  return (
    <section
      aria-label="Pair ImanPad"
      className="rounded-2xl border border-primary/40 bg-primary/5 p-5"
    >
      <h2 className="flex items-center gap-2 font-display text-2xl text-primary">
        <MonitorPlay size={22} /> Pair ImanPad
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Connect your ImanPad display to this device. Display screens run in
        the separate ImanPad Signage app.
      </p>

      <ol className="mt-4 space-y-2 text-sm">
        <li className="flex gap-3">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
            1
          </span>
          <span>
            Open <strong>ImanPad Signage</strong> on the pad and get the{" "}
            <strong>6-digit code</strong> shown there.
          </span>
        </li>
        <li className="flex gap-3">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
            2
          </span>
          <span>Type that code here and press Pair.</span>
        </li>
        <li className="flex gap-3">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
            3
          </span>
          <span>Paired — your pad is linked to this device.</span>
        </li>
      </ol>

      {paired ? (
        <div className="mt-4 rounded-xl border border-primary/40 bg-card p-4">
          <p className="flex items-center gap-2 text-lg font-bold text-primary">
            <CheckCircle2 size={20} /> Paired ✓ {paired.name}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Code{" "}
            <span className="font-mono font-bold tracking-[0.2em] text-foreground">
              {paired.code}
            </span>{" "}
            · paired{" "}
            {new Date(paired.pairedAt).toLocaleDateString(undefined, {
              year: "numeric",
              month: "short",
              day: "numeric",
            })}
          </p>
          <button
            type="button"
            onClick={unpair}
            className="mt-3 rounded-lg border border-primary/50 px-4 py-2 text-sm font-bold text-primary hover:bg-primary/10"
          >
            Unpair
          </button>
        </div>
      ) : (
        <div className="mt-4">
          {found.length > 0 && (
            <div className="mb-4 rounded-xl border border-primary/50 bg-card p-4">
              <p className="flex items-center gap-2 font-bold text-primary"><Radar size={18} /> ImanPad found nearby — no code needed</p>
              {found.map((f) => (
                <button key={f.code} type="button" onClick={() => void claimCode(f.code, f.name)}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-bold text-primary-foreground hover:opacity-90">
                  <Link2 size={16} /> Pair {f.name} automatically
                </button>
              ))}
            </div>
          )}
          <p className="mb-2 text-sm text-muted-foreground">Scan the QR on the pad, or open this page on the same Wi-Fi and we find the pad for you. Code below is only a backup.</p>
          <label htmlFor={codeId} className="block text-sm font-medium">
            6-digit code from the pad
          </label>
          <input
            id={codeId}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="123456"
            className="mt-1 w-full rounded-lg border bg-card px-3 py-3 text-center font-mono text-2xl tracking-[0.3em]"
          />
          <label htmlFor={nameId} className="mt-3 block text-sm font-medium">
            Pad name <span className="text-muted-foreground">(optional)</span>
          </label>
          <input
            id={nameId}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Masjid ImanPad / Home ImanPad"
            className="mt-1 w-full rounded-lg border bg-card px-3 py-2.5 text-sm"
          />
          <button
            type="button"
            onClick={pair}
            disabled={pairing}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-bold text-primary-foreground hover:opacity-90 disabled:opacity-60"
          >
            <Link2 size={16} /> {pairing ? "Pairing…" : "Pair ImanPad"}
          </button>
        </div>
      )}

      {message && (
        <p className="mt-3 text-sm font-semibold text-primary" role="status">
          {message}
        </p>
      )}

      <a
        href={SIGNAGE_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-primary/50 px-4 py-3 text-sm font-bold text-primary hover:bg-primary/10"
      >
        Open ImanPad Signage <ExternalLink size={16} />
      </a>

      <div className="mt-5 rounded-xl border border-primary/40 bg-card p-4">
        <h3 className="flex items-center gap-2 text-lg font-bold text-primary">
          <Home size={20} /> Get an ImanPad for Home (ImanFitness Clock)
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">
          The ImanFitness Clock for your home is included in the{" "}
          <strong className="text-foreground">FREE tier</strong> — there is no
          extra app or subscription charge. You pay only for the pad/clock
          hardware itself.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          To order, or to ask about a home ImanPad, contact us:
        </p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <a
            href="tel:+15169122020"
            className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-bold text-primary-foreground hover:opacity-90"
          >
            <Phone size={16} /> Call / text +1 516 912 2020
          </a>
          <a
            href="mailto:dawude627@gmail.com"
            className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-primary/50 px-4 py-3 text-sm font-bold text-primary hover:bg-primary/10"
          >
            <Mail size={16} /> dawude627@gmail.com
          </a>
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-primary/40 bg-card p-4">
        <h3 className="text-lg font-bold text-primary">Setup steps</h3>

        <h4 className="mt-3 flex items-center gap-2 font-bold">
          <Building2 size={18} className="text-primary" /> Masjid setup — phone first, then laptop
        </h4>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
          <li>
            <strong className="text-foreground">On your phone:</strong> open
            ImanFitness, sign in, and set up / claim your masjid with its
            prayer and iqamah times.
          </li>
          <li>
            <strong className="text-foreground">On a laptop:</strong> open{" "}
            <a href={SIGNAGE_URL} target="_blank" rel="noopener noreferrer" className="font-bold text-primary underline">
              ImanPad Signage
            </a>{" "}
            full-screen on the display, look up your masjid, and check the
            times and announcements show correctly.
          </li>
          <li>Pair the pad using the 6-digit code above, then leave the display on the Signage screen.</li>
        </ol>

        <h4 className="mt-4 flex items-center gap-2 font-bold">
          <Home size={18} className="text-primary" /> Home setup — all on your phone
        </h4>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
          <li>Open the ImanFitness app on your phone — no laptop needed.</li>
          <li>
            Use the <strong className="text-foreground">directory lookup in the ImanFitness app</strong>{" "}
            to find and select your masjid (or your home location) so the
            clock shows the right prayer times.
          </li>
          <li>Pair your ImanPad / ImanFitness Clock with the 6-digit code above and you are done.</li>
        </ol>

        <p className="mt-4 text-sm text-muted-foreground">
          Need help with setup? Call or text support at{" "}
          <a href="tel:+15169122020" className="font-bold text-primary underline">
            +1 516 912 2020
          </a>
          .
        </p>
      </div>
    </section>
  );
}

/**
 * ImanPad is closed for now (Dawud, Jan 1 2027): pairing, ordering and
 * display entry points are hidden. The full pairing card above is kept
 * (ImanPadSignageCardClosed) so it can be re-enabled at release.
 * For now users only see "ImanPad — Releasing Soon" and a way to donate.
 */
export function ImanPadSignageCard() {
  const subject = encodeURIComponent("Donate to help release ImanPad");
  const body = encodeURIComponent(
    "Assalamu alaikum,\n\nI would like to donate to help release ImanPad for Masjid & Home. Please reply with a secure Square or Stripe payment link.\n\nAmount I am thinking of (optional): \nName (optional): \n\nJazakumullah khairan."
  );
  return (
    <section aria-label="ImanPad releasing soon" className="rounded-2xl border border-primary/40 bg-primary/5 p-5 text-center">
      <h2 className="flex items-center justify-center gap-2 font-display text-2xl text-primary">
        <Sparkles size={22} /> ImanPad — Releasing Soon
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
        ImanPad, the Athan &amp; Iqamah display pad for Masjid &amp; Home, is
        releasing soon, in shaa Allah. Pairing and ordering are closed for
        now while we get it ready.
      </p>
      <a
        href={`mailto:dawude627@gmail.com?subject=${subject}&body=${body}`}
        className="mx-auto mt-4 flex max-w-md items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-bold text-primary-foreground hover:opacity-90"
      >
        <HeartHandshake size={16} /> Donate to help release ImanPad
      </a>
      <p className="mx-auto mt-3 max-w-md text-xs text-muted-foreground">
        For safety there is no payment link inside the app. Email{" "}
        <strong className="text-foreground">dawude627@gmail.com</strong> and we
        will reply with a secure Square or Stripe payment link. Only trust a
        link sent in reply from that exact email — never send card details by email.
      </p>
    </section>
  );
}
