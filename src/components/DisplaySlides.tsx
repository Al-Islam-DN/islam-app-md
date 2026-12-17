import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { httpsOnly, parseDonationMethods, type Masjid } from "@/components/MasjidTab";
import { AYATS, DUAS, dayIndex } from "@/lib/content";

const PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;
const SALAH_CHANGE_RE = /(salah|iqamah|athan|prayer|jumu|time\s*change|changing|new\s+time|changed)/i;

type Props = {
  masjid: Masjid | null;
  /** The main Salah-times display, shown as the first slide. */
  main: ReactNode;
  athanTimes?: Record<string, string> | null;
  onClose?: () => void;
};

/**
 * Multiple swipeable displays for ImanPad / TV:
 * Salah Times → Masjid Image → Announcements → Image Announcements + Ayat & Dua of the Day → Donation Methods → Salah Time Changes.
 * Swipe left for the next display, swipe right to go back.
 * Arrow buttons, dots and keyboard arrows work too.
 */
export function DisplaySlides({ masjid, main, athanTimes, onClose }: Props) {
  const announcements = masjid?.events ?? [];
  const salahChanges = announcements.filter((a) => SALAH_CHANGE_RE.test(`${a.title} ${a.when}`));
  const donationMethods = masjid?.donationMethods?.length ? masjid.donationMethods : parseDonationMethods(null, masjid?.donationUrl);
  const imageAnnouncements = announcements.filter((a) => a.imageUrl);
  const ayat = AYATS[dayIndex(AYATS.length)]!;
  const dua = DUAS[dayIndex(DUAS.length)]!;
  const customUrl = httpsOnly(masjid?.customButtonUrl);

  const slides: { id: string; label: string; content: ReactNode }[] = [
    { id: "salah", label: "🕌 Salah Times", content: main },
    {
      id: "image",
      label: "🖼️ Masjid Image",
      content: (
        <div className="flex w-full max-w-5xl flex-col items-center gap-5">
          <p className="text-xs font-bold uppercase tracking-[0.35em] text-primary">Masjid Image</p>
          {masjid?.imageUrl ? (
            <img src={masjid.imageUrl} alt={masjid.name} className="max-h-[62vh] w-full rounded-3xl border object-cover shadow-2xl" />
          ) : (
            <div className="flex min-h-[40vh] w-full flex-col items-center justify-center gap-3 rounded-3xl border bg-black/20 p-8">
              <p className="text-7xl">🕌</p>
              <p className="text-2xl font-bold">{masjid ? "No masjid image yet" : "No Local Masjid"}</p>
              <p className="max-w-xl text-sm opacity-80">Masjid staff can add a picture in the Masjid tab and it will show here on the display.</p>
            </div>
          )}
          <h3 className="font-display text-4xl text-primary sm:text-6xl">{masjid?.name ?? "ImanFitness"}</h3>
          {(masjid?.address || masjid?.area) && <p className="text-sm uppercase tracking-[0.25em] opacity-80">{masjid.address || masjid.area}</p>}
          {masjid?.description && <p className="max-w-3xl text-lg opacity-90">{masjid.description}</p>}
        </div>
      ),
    },
    {
      id: "announcements",
      label: "📢 Announcements",
      content: (
        <div className="flex w-full max-w-4xl flex-col items-center gap-5">
          <p className="text-xs font-bold uppercase tracking-[0.35em] text-primary">Announcements</p>
          <h3 className="font-display text-4xl text-primary sm:text-6xl">{masjid?.name ?? "ImanFitness"}</h3>
          {!masjid ? (
            <p className="text-3xl font-bold">No Local Masjid</p>
          ) : announcements.length === 0 ? (
            <p className="text-3xl font-bold">No Announcements</p>
          ) : (
            <ul className="w-full space-y-3 text-left">
              {announcements.map((a, i) => (
                <li key={i} className="rounded-3xl border bg-card/90 p-5">
                  {a.imageUrl && <img src={a.imageUrl} alt={a.title} className="mb-3 max-h-[38vh] w-full rounded-2xl border object-cover" />}
                  <p className="text-2xl font-bold">📢 {a.title.replace(/^!\s*/, "")}</p>
                  <p className="mt-1 text-base opacity-80">{a.when}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      ),
    },
    {
      id: "image-announcements",
      label: "🖼️ Image Announcements",
      content: (
        <div className="flex w-full max-w-6xl flex-col items-center gap-5">
          <p className="text-xs font-bold uppercase tracking-[0.35em] text-primary">Image Announcements</p>
          <h3 className="font-display text-4xl text-primary sm:text-6xl">{masjid?.name ?? "ImanFitness"}</h3>
          {!masjid ? <p className="text-3xl font-bold">No Local Masjid</p> : imageAnnouncements.length === 0 ? (
            <p className="max-w-2xl text-2xl font-bold">No image announcements yet</p>
          ) : (
            <div className="grid w-full gap-4 sm:grid-cols-2">
              {imageAnnouncements.map((a, i) => (
                <figure key={i} className="overflow-hidden rounded-3xl border bg-card/90 text-left">
                  <img src={a.imageUrl!} alt={a.title} className="max-h-[42vh] w-full object-cover" />
                  <figcaption className="p-4"><p className="text-xl font-bold">📢 {a.title.replace(/^!\s*/, "")}</p><p className="mt-1 text-sm opacity-80">{a.when}</p></figcaption>
                </figure>
              ))}
            </div>
          )}
          <div className="grid w-full gap-4 text-left sm:grid-cols-2">
            <section className="rounded-3xl border border-primary/50 bg-card/90 p-5">
              <p className="text-xs font-bold uppercase tracking-[0.3em] text-primary">📖 Ayat of the Day</p>
              <p dir="rtl" className="mt-3 text-3xl leading-relaxed">{ayat.ar}</p>
              <p className="mt-3 text-lg">“{ayat.en}”</p>
              <p className="mt-2 text-sm font-bold text-primary">{ayat.ref}</p>
            </section>
            <section className="rounded-3xl border border-primary/50 bg-card/90 p-5">
              <p className="text-xs font-bold uppercase tracking-[0.3em] text-primary">🤲 Dua of the Day · {dua.title}</p>
              <p dir="rtl" className="mt-3 text-3xl leading-relaxed">{dua.ar}</p>
              <p className="mt-3 text-lg">“{dua.en}”</p>
              <p className="mt-2 text-sm font-bold text-primary">{dua.ref}</p>
            </section>
          </div>
        </div>
      ),
    },
    {
      id: "donation",
      label: "🤲 Donation",
      content: (
        <div className="flex w-full max-w-4xl flex-col items-center gap-5">
          <p className="text-xs font-bold uppercase tracking-[0.35em] text-primary">Donation</p>
          <p className="text-7xl">🤲</p>
          <h3 className="font-display text-4xl text-primary sm:text-6xl">Support {masjid?.name ?? "Your Masjid"}</h3>
          {donationMethods.length ? (
            <div className="grid w-full gap-4 sm:grid-cols-2">
              {donationMethods.map((d) => (
                <div key={d.label + d.url} className="flex flex-col items-center gap-3 rounded-3xl border bg-card/90 p-5">
                  <p className="text-2xl font-bold text-primary">{d.label}</p>
                  <img src={`https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(d.url)}`} alt={`Scan to donate — ${d.label}`} className="h-52 w-52 rounded-3xl border bg-white p-3" />
                  <p className="text-base font-semibold">Scan with your phone camera</p>
                  <a href={d.url} target="_blank" rel="noopener noreferrer" className="rounded-2xl bg-primary px-6 py-3 text-lg font-bold text-primary-foreground hover:opacity-90">{d.label}</a>
                  <p className="max-w-full break-all text-xs opacity-80">{d.url}</p>
                </div>
              ))}
            </div>
          ) : (
            <>
              <p className="max-w-2xl text-2xl font-bold">{masjid ? "No donation methods added yet" : "No Local Masjid"}</p>
              <p className="max-w-2xl text-base opacity-80">Masjid staff can add donation methods (Zakat, Sadaqah, Building Fund…) in the Masjid tab or employee area. Scan-to-donate QR codes will then show here.</p>
            </>
          )}
          {customUrl && (
            <a href={customUrl} target="_blank" rel="noopener noreferrer" className="rounded-2xl border border-primary/60 px-6 py-3 text-base font-bold text-primary hover:bg-accent">
              {masjid?.customButtonLabel || "Visit"}
            </a>
          )}
          <p className="text-sm opacity-80">May Allah reward you for supporting the masjid.</p>
        </div>
      ),
    },
    {
      id: "salah-changes",
      label: "🕐 Salah Changes",
      content: (
        <div className="flex w-full max-w-5xl flex-col items-center gap-5">
          <p className="text-xs font-bold uppercase tracking-[0.35em] text-primary">Salah Time Changes</p>
          <h3 className="font-display text-4xl text-primary sm:text-6xl">{masjid?.name ?? "ImanFitness"}</h3>
          {salahChanges.length > 0 ? (
            <ul className="w-full max-w-4xl space-y-3 text-left">
              {salahChanges.map((a, i) => (
                <li key={i} className="rounded-3xl border border-primary/60 bg-card/90 p-5">
                  <p className="text-2xl font-bold">🕐 {a.title.replace(/^!\s*/, "")}</p>
                  <p className="mt-1 text-base opacity-80">{a.when}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-2xl font-bold">{masjid ? "No Salah time changes announced" : "No Local Masjid"}</p>
          )}
          <p className="text-sm font-bold uppercase tracking-[0.25em] opacity-80">Current times</p>
          <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-5">
            {PRAYERS.map((p) => (
              <div key={p} className="rounded-3xl border bg-card/90 p-4">
                <p className="text-sm uppercase tracking-widest opacity-80">{p}</p>
                {athanTimes && (
                  <>
                    <p className="mt-1 text-xs uppercase tracking-widest opacity-70">Athan</p>
                    <p className="font-mono text-3xl font-bold tabular-nums">{athanTimes[p] ?? "—"}</p>
                  </>
                )}
                <p className="mt-2 text-xs uppercase tracking-widest opacity-70">Iqamah</p>
                <p className="font-mono text-3xl font-bold tabular-nums text-primary">{masjid?.iqamah?.[p] ?? "—"}</p>
              </div>
            ))}
          </div>
          {masjid?.jumuahTime && <p className="text-2xl font-bold text-primary">🕌 Jumu'ah iqamah: {masjid.jumuahTime}</p>}
          <p className="max-w-2xl text-sm opacity-80">When masjid staff change a Salah or iqamah time and post it as an announcement, it shows on this display automatically.</p>
        </div>
      ),
    },
  ];

  const [index, setIndex] = useState(0);
  const touchX = useRef<number | null>(null);
  const go = useCallback(
    (dir: 1 | -1) => setIndex((i) => (i + dir + slides.length) % slides.length),
    [slides.length],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, onClose]);

  const active = slides[Math.min(index, slides.length - 1)];

  return (
    <div
      className="relative flex h-full w-full flex-col"
      aria-label="Multiple displays — swipe left or right"
      onTouchStart={(e) => { touchX.current = e.touches[0]?.clientX ?? null; }}
      onTouchEnd={(e) => {
        const start = touchX.current;
        touchX.current = null;
        const end = e.changedTouches[0]?.clientX;
        if (start == null || end == null) return;
        const dx = end - start;
        if (dx <= -45) go(1); // swipe left → next display
        else if (dx >= 45) go(-1); // swipe right → previous display
      }}
    >
      {onClose && (
        <button aria-label="Close display" onClick={onClose} className="absolute right-4 top-4 z-20 opacity-80 hover:opacity-100">
          <X size={30} />
        </button>
      )}
      <button aria-label="Previous display" onClick={() => go(-1)} className="absolute left-2 top-1/2 z-20 -translate-y-1/2 rounded-full border bg-black/25 px-3 py-2 text-3xl font-bold leading-none backdrop-blur hover:bg-black/45">
        ‹
      </button>
      <button aria-label="Next display" onClick={() => go(1)} className="absolute right-2 top-1/2 z-20 -translate-y-1/2 rounded-full border bg-black/25 px-3 py-2 text-3xl font-bold leading-none backdrop-blur hover:bg-black/45">
        ›
      </button>

      <div key={active.id} className="flex flex-1 flex-col items-center overflow-auto px-12 py-6 text-center">
        {active.content}
      </div>

      <nav aria-label="Choose display" className="flex flex-col items-center gap-2 pb-4 pt-1">
        <div className="flex flex-wrap justify-center gap-2 px-3">
          {slides.map((s, i) => (
            <button
              key={s.id}
              onClick={() => setIndex(i)}
              aria-pressed={i === index}
              className={`rounded-full border px-3 py-1.5 text-xs font-bold backdrop-blur ${i === index ? "bg-primary text-primary-foreground" : "bg-black/25 opacity-85 hover:opacity-100"}`}
            >
              {s.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5" aria-hidden="true">
          {slides.map((s, i) => (
            <span key={s.id} className={`h-2 rounded-full transition-all ${i === index ? "w-6 bg-primary" : "w-2 bg-current opacity-40"}`} />
          ))}
        </div>
        <p className="text-[11px] uppercase tracking-[0.25em] opacity-70">Swipe left / right · {index + 1} of {slides.length} displays</p>
      </nav>
    </div>
  );
}
