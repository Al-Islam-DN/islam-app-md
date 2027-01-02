import { HeartHandshake, Mail, ShieldAlert } from "lucide-react";

const subject = encodeURIComponent("Donate to ImanFitness / ImanPad for Masjid & Home");
const body = encodeURIComponent(
  "Assalamu alaikum,\n\nI would like to donate to help make ImanPad for Masjid & Home. Please reply with a secure Square or Stripe payment link.\n\nAmount I am thinking of (optional): \nName (optional): \n\nJazakumullah khairan."
);

export function DonateCard() {
  return (
    <section aria-label="Donate" className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-5">
      <h2 className="flex items-center gap-2 font-display text-2xl text-primary">
        <HeartHandshake size={22} /> Donate — Help Make ImanPads for Masjids
      </h2>
      <p className="mt-2 text-sm leading-relaxed">
        Donations help us make <strong>ImanPads</strong> — Athan & Iqamah display pads for Masjid & Home, releasing soon — and keep ImanFitness free for everyone.
      </p>
      <p className="mt-2 text-sm leading-relaxed">
        For safety, there is <strong>no payment link inside the app</strong>. Email{" "}
        <strong>dawude627@gmail.com</strong> and we will reply with a secure Square or Stripe payment link.
      </p>
      <a
        href={`mailto:dawude627@gmail.com?subject=${subject}&body=${body}`}
        className="mt-4 flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-bold text-primary-foreground hover:opacity-90"
      >
        <Mail size={16} /> Email dawude627@gmail.com to donate
      </a>
      <p className="mt-3 flex gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs leading-relaxed" role="note">
        <ShieldAlert size={16} className="mt-0.5 shrink-0" />
        <span>
          <strong>Stay safe:</strong> only trust a donation link sent in reply from the exact email{" "}
          <strong>dawude627@gmail.com</strong>. Never send card details by email.
        </span>
      </p>
    </section>
  );
}
