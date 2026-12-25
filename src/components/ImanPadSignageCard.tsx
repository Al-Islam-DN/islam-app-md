import { useEffect, useId, useState } from "react";
import { CheckCircle2, ExternalLink, Link2, MonitorPlay } from "lucide-react";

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
export function ImanPadSignageCard() {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const codeId = `imanpad-pair-code-${uid}`;
  const nameId = `imanpad-pair-name-${uid}`;

  const [paired, setPaired] = useState<PairedPad | null>(null);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [pairing, setPairing] = useState(false);
  const [message, setMessage] = useState("");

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
    </section>
  );
}
