import { useEffect, useState } from "react";
import { HeartHandshake, Mail, ShieldAlert, X } from "lucide-react";

const KEY = "imanfitness-donate-popup-dismissed-v1";
const TO = "dawude627@gmail.com";
const subject = encodeURIComponent("Donate to help release ImanPad");
const body = encodeURIComponent(
  "Assalamu alaikum,\n\nI would like to donate to help release ImanPad for Masjid & Home. Please reply with a secure Square or Stripe payment link.\n\nAmount I am thinking of (optional): \nName (optional): \n\nJazakumullah khairan."
);
const providers = [
  { name: "Gmail", href: `https://mail.google.com/mail/?view=cm&fs=1&to=${TO}&su=${subject}&body=${body}` },
  { name: "Outlook", href: `https://outlook.live.com/mail/0/deeplink/compose?to=${TO}&subject=${subject}&body=${body}` },
  { name: "Yahoo Mail", href: `https://compose.mail.yahoo.com/?to=${TO}&subject=${subject}&body=${body}` },
  { name: "Apple Mail / Other mail app", href: `mailto:${TO}?subject=${subject}&body=${body}` },
];

export function DonatePopup() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try {
      if (!localStorage.getItem(KEY)) {
        const t = setTimeout(() => setOpen(true), 2500);
        return () => clearTimeout(t);
      }
    } catch {}
  }, []);
  const dismiss = () => {
    setOpen(false);
    try { localStorage.setItem(KEY, String(Date.now())); } catch {}
  };
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="Donate to help release ImanPad"
        className="fixed right-3 top-[calc(env(safe-area-inset-top)+0.75rem)] z-50 flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-lg ring-2 ring-amber-300/70 hover:bg-emerald-500 md:bottom-5 md:left-3 md:right-auto md:top-auto">
        <HeartHandshake size={18} /> Donate
      </button>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 p-3 sm:items-center" role="dialog" aria-modal="true" aria-label="Donate to help release ImanPad">
          <div className="relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl border border-emerald-500/40 bg-background p-6 shadow-2xl">
            <button type="button" onClick={dismiss} aria-label="Close donate popup" className="absolute right-3 top-3 rounded-full p-2 hover:bg-muted"><X size={18} /></button>
            <h2 className="flex items-center gap-2 pr-8 font-display text-2xl text-primary"><HeartHandshake size={24} /> Help Release ImanPad</h2>
            <p className="mt-3 text-sm leading-relaxed">Donate so we can release <strong>ImanPad</strong> — Athan &amp; Iqamah display pads for Masjid &amp; Home, <strong>releasing soon</strong> — and keep ImanFitness free for everyone.</p>
            <p className="mt-2 text-sm leading-relaxed">For safety, there is <strong>no payment link inside the app</strong>. Email <strong>dawude627@gmail.com</strong> and we will reply with a secure payment link through <strong>Square or Stripe</strong>.</p>
            <p className="mt-4 text-sm font-bold">Which mail do you use?</p>
            <p className="text-xs text-muted-foreground">Choose one and we will open it with the donation email ready to send to dawude627@gmail.com.</p>
            <div className="mt-3 grid gap-2">
              {providers.map((p) => (
                <a key={p.name} href={p.href} target={p.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" onClick={dismiss}
                  className="flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground hover:opacity-90">
                  <Mail size={16} /> {p.name}
                </a>
              ))}
            </div>
            <p className="mt-3 flex gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs leading-relaxed" role="note"><ShieldAlert size={16} className="mt-0.5 shrink-0" /><span><strong>Stay safe:</strong> only trust a payment link sent in reply from the exact email <strong>dawude627@gmail.com</strong>. Never send card details by email.</span></p>
            <button type="button" onClick={dismiss} className="mt-3 w-full rounded-xl border px-4 py-2 text-sm font-semibold hover:bg-muted">Not now</button>
          </div>
        </div>
      )}
    </>
  );
}
