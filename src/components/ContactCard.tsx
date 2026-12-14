import { useState } from "react";
import {
  Briefcase, Check, Copy, ExternalLink, Globe, GraduationCap,
  LifeBuoy, Mail, Smartphone, Users,
} from "lucide-react";
import { DonateCard } from "./DonateCard";

// Al-Islam MD contact directory — categorized AgentMail inboxes.
// Email + web only. No phone numbers.
export const CONTACTS = [
  { category: "Main & Owner Inquiries", email: "al-islam-md@agentmail.to", note: "General questions, owner inquiries", Icon: Mail },
  { category: "Careers & Jobs", email: "jobs-al-islam-md@agentmail.to", note: "Jobs, hiring and applications", Icon: Briefcase },
  { category: "Partnerships", email: "partnerships-al-islam-md@agentmail.to", note: "Partnerships and collaborations", Icon: Users },
  { category: "Apps & Google Play", email: "al-islam-md-apps@agentmail.to", note: "ImanFitness app and Google Play help", Icon: Smartphone },
  { category: "Client Support & Updates", email: "support-al-islam-md@agentmail.to", note: "Client support, updates and masjid listing help", Icon: LifeBuoy },
  { category: "D Webskill Academy Admissions", email: "al-islam-md-webskill-academy@agentmail.to", note: "Webskill Academy admissions and courses", Icon: GraduationCap },
] as const;

export function ContactCard() {
  const [copied, setCopied] = useState<string | null>(null);

  const copy = async (email: string) => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(email);
      setTimeout(() => setCopied((c) => (c === email ? null : c)), 2000);
    } catch {
      setCopied(null);
    }
  };

  return (
    <>
    <DonateCard />
    <section aria-label="Contact Al-Islam MD" className="rounded-2xl border bg-card p-5">
      <h2 className="flex items-center gap-2 font-display text-2xl text-primary">
        <Mail size={22} /> Contact Al-Islam MD
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Email us by category — tap an address to write, or copy it. Made by Al-Islam MD.
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {CONTACTS.map(({ category, email, note, Icon }) => (
          <div key={email} className="rounded-2xl border bg-background p-4">
            <p className="flex items-center gap-2 text-sm font-bold">
              <Icon size={17} className="shrink-0 text-primary" /> {category}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{note}</p>
            <div className="mt-3 flex items-center gap-2">
              <a
                href={`mailto:${email}`}
                className="min-w-0 flex-1 truncate rounded-lg bg-primary px-3 py-2 text-center text-xs font-semibold text-primary-foreground hover:opacity-90"
              >
                {email}
              </a>
              <button
                type="button"
                onClick={() => copy(email)}
                aria-label={`Copy ${email}`}
                className="flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-2 text-xs font-semibold hover:bg-accent"
              >
                {copied === email ? <Check size={14} className="text-primary" /> : <Copy size={14} />}
                {copied === email ? "Copied" : "Copy"}
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <a
          href="https://al-islam-md.netlify.app"
          target="_blank" rel="noopener noreferrer"
          className="flex items-center gap-3 rounded-2xl border bg-background p-4 hover:border-primary"
        >
          <Globe size={20} className="shrink-0 text-primary" />
          <span className="min-w-0">
            <span className="block text-sm font-bold">Al-Islam MD — Business Website</span>
            <span className="block truncate text-xs text-muted-foreground">al-islam-md.netlify.app</span>
          </span>
          <ExternalLink size={15} className="ml-auto shrink-0 text-muted-foreground" />
        </a>
        <a
          href="https://business-1-phi.vercel.app"
          target="_blank" rel="noopener noreferrer"
          className="flex items-center gap-3 rounded-2xl border bg-background p-4 hover:border-primary"
        >
          <Globe size={20} className="shrink-0 text-primary" />
          <span className="min-w-0">
            <span className="block text-sm font-bold">Al-Islam MD — Business Web</span>
            <span className="block truncate text-xs text-muted-foreground">business-1-phi.vercel.app</span>
          </span>
          <ExternalLink size={15} className="ml-auto shrink-0 text-muted-foreground" />
        </a>
      </div>

      <p className="mt-4 text-center text-xs text-muted-foreground">
        Quran recitations powered by{" "}
        <a className="font-bold text-primary underline" href="https://al-quran-al-ghani.vercel.app" target="_blank" rel="noopener noreferrer">
          Al-Quran Al Ghani
        </a>{" "}
        · Made by Al-Islam MD
      </p>
    </section>
    </>
  );
}
