import { useMemo, useState } from "react";
import { Copy, Mail, MessageCircle, QrCode, Share2, Smartphone } from "lucide-react";

const APP = "https://islam-app-md.lovable.app";
type InviteKind = "app" | "family" | "masjid" | "challenge" | "tester";

export function InviteCenter({ familyCode, familyName, streak }: {
  familyCode?: string; familyName?: string; streak?: number;
}) {
  const [kind, setKind] = useState<InviteKind>(familyCode ? "family" : "app");
  const [copied, setCopied] = useState("");
  const link = useMemo(() => {
    if (kind === "family" && familyCode) return `${APP}/?family=${familyCode}`;
    return `${APP}/?invite=${kind}`;
  }, [kind, familyCode]);
  const text = useMemo(() => {
    switch (kind) {
      case "family":
        return familyCode
          ? `Assalamu alaikum! Join our family circle${familyName ? ` "${familyName}"` : ""} on ImanFitness — we track prayers, habits and dhikr together, all free. Open ${link} and join with code ${familyCode}.`
          : `Assalamu alaikum! Join me on ImanFitness — prayer tracker, habits, dhikr and family circle, all free: ${link}`;
      case "masjid":
        return `Assalamu alaikum! Add your masjid to ImanFitness free — iqamah times, announcements, TV display mode and a masjid badge for your team: ${link}`;
      case "challenge":
        return `Assalamu alaikum! Tracker challenge: keep a prayer streak with me on ImanFitness${streak ? ` (I'm on ${streak} days)` : ""} — prayers, habits, dhikr, golden days, all free: ${link}`;
      case "tester":
        return `Assalamu alaikum! I'm testing ImanFitness on Google Play (prayer times, Athan, Quran, masjids, tracker — all free). Want to be a tester? Reply with your Play Store Gmail and I'll add you to closed testing. App: ${link}`;
      default:
        return `Assalamu alaikum! Try ImanFitness — prayer times, Athan, Quran, masjids and a free prayer/habit tracker: ${link}`;
    }
  }, [kind, link, familyCode, familyName, streak]);

  const copy = async (what: string, value: string) => {
    try { await navigator.clipboard.writeText(value); setCopied(what); }
    catch { setCopied(""); }
  };
  const share = async () => {
    if (navigator.share) {
      try { await navigator.share({ title: "ImanFitness invite", text, url: link }); } catch { /* user cancelled */ }
    } else void copy("invite", text);
  };
  const kinds: Array<[InviteKind, string]> = [
    ["app", "📱 App"], ["family", "👨‍👩‍👧 Family"], ["masjid", "🕌 Masjid"],
    ["challenge", "🔥 Challenge"], ["tester", "🧪 Play tester"],
  ];
  return (
    <section className="rounded-2xl border bg-card p-5">
      <h3 className="flex items-center gap-2 font-display text-xl"><Share2 size={18} /> Invite family & friends</h3>
      <p className="mt-1 text-xs text-muted-foreground">You tap share — nothing is sent automatically. No spam, just people you choose.</p>
      <div className="mt-3 flex flex-wrap gap-1">
        {kinds.map(([k, label]) => (
          <button key={k} onClick={() => setKind(k)} aria-pressed={kind === k}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${kind === k ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground"}`}>
            {label}
          </button>
        ))}
      </div>
      {kind === "family" && !familyCode && (
        <p className="mt-2 text-xs text-muted-foreground">Create a family circle below first — then this invite carries your family code.</p>
      )}
      <p className="mt-3 rounded-xl bg-secondary p-3 text-sm">{text}</p>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <button onClick={() => void share()} className="flex items-center justify-center gap-1 rounded-xl bg-primary py-2.5 text-sm font-semibold text-primary-foreground">
          <Share2 size={16} /> Share
        </button>
        <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer"
          className="flex items-center justify-center gap-1 rounded-xl border py-2.5 text-sm font-semibold">
          <MessageCircle size={16} /> WhatsApp
        </a>
        <a href={`sms:?&body=${encodeURIComponent(text)}`}
          className="flex items-center justify-center gap-1 rounded-xl border py-2.5 text-sm font-semibold">
          <Smartphone size={16} /> SMS
        </a>
        <a href={`mailto:?subject=${encodeURIComponent("Invitation: ImanFitness")}&body=${encodeURIComponent(text)}`}
          className="flex items-center justify-center gap-1 rounded-xl border py-2.5 text-sm font-semibold">
          <Mail size={16} /> Email
        </a>
      </div>
      <div className="mt-2 flex gap-2">
        <button onClick={() => void copy("invite", text)} className="flex flex-1 items-center justify-center gap-1 rounded-xl border py-2 text-sm">
          <Copy size={14} /> {copied === "invite" ? "Copied ✓" : "Copy invite text"}
        </button>
        <button onClick={() => void copy("link", link)} className="flex flex-1 items-center justify-center gap-1 rounded-xl border py-2 text-sm">
          <Copy size={14} /> {copied === "link" ? "Copied ✓" : "Copy link"}
        </button>
        {familyCode && kind === "family" && (
          <button onClick={() => void copy("code", familyCode)} className="flex flex-1 items-center justify-center gap-1 rounded-xl border py-2 text-sm">
            <Copy size={14} /> {copied === "code" ? "Copied ✓" : `Code ${familyCode}`}
          </button>
        )}
      </div>
      <div className="mt-4 text-center">
        <p className="flex items-center justify-center gap-1 text-xs font-semibold text-muted-foreground">
          <QrCode size={14} /> QR invite — let them scan
        </p>
        <img
          src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=8&data=${encodeURIComponent(link)}`}
          alt={`QR code for ${link}`} width={200} height={200}
          className="mx-auto mt-2 rounded-xl border bg-white p-1" loading="lazy" />
        <p className="mt-1 break-all text-[11px] text-muted-foreground">{link}</p>
      </div>
    </section>
  );
}
