import { useEffect, useRef, useState } from "react";
import { Pause, Play, Square, Volume2, Repeat, BookMarked } from "lucide-react";
import { RECITERS, surahUrl, type ReciterId } from "@/lib/athan";
import type { Tier } from "@/hooks/use-tier";
import { MicMode, QuranTester } from "@/components/QuranPremium";

type Surah = { number: number; name: string; englishName: string; englishNameTranslation: string };
const t = (s: number) => (isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00");

// Number of ayahs per surah (1-indexed by surah number).
const AYAH_COUNTS = [
  7, 286, 200, 176, 120, 165, 206, 75, 129, 109, 123, 111, 43, 52, 99, 128, 111, 110, 98, 135,
  112, 78, 118, 64, 77, 227, 93, 88, 69, 60, 34, 30, 73, 54, 45, 83, 182, 88, 75, 85,
  54, 53, 89, 59, 37, 35, 38, 29, 18, 45, 60, 49, 62, 55, 78, 96, 29, 22, 24, 13,
  14, 11, 11, 18, 12, 12, 30, 52, 52, 44, 28, 28, 20, 56, 40, 31, 50, 40, 46, 42,
  29, 19, 36, 25, 22, 17, 19, 26, 30, 20, 15, 21, 11, 8, 8, 19, 5, 8, 8, 11,
  11, 8, 3, 9, 5, 4, 7, 3, 6, 3, 5, 4, 5, 6,
];
// Global ayah number of the first ayah of each surah (1-indexed).
const AYAH_OFFSETS = AYAH_COUNTS.reduce<number[]>((acc, c, i) => {
  acc.push(i === 0 ? 1 : (acc[i - 1] ?? 0) + (AYAH_COUNTS[i - 1] ?? 0));
  return acc;
}, []);
// Per-ayah recitation by Yasser Al-Dosari via EveryAyah, as in Al-Quran Al Ghani.
const ayahAudioUrl = (surah: number, ayah: number) =>
  `https://everyayah.com/data/Yasser_Ad-Dussary_128kbps/${String(surah).padStart(3, "0")}${String(ayah).padStart(3, "0")}.mp3`;
const ayahFallbackUrl = (globalAyah: number) =>
  `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${globalAyah}.mp3`;

export function QuranTab({ tier: _tier = "free" }: { tier?: Tier }) {
  const [surahs, setSurahs] = useState<Surah[]>([]);
  const [reciter, setReciter] = useState<ReciterId>("yasser");
  const [current, setCurrent] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(0);
  const [vol, setVol] = useState(1);
  const [auto, setAuto] = useState(true);
  const audio = useRef<HTMLAudioElement | null>(null);
  const autoRef = useRef(auto);
  autoRef.current = auto;

  useEffect(() => {
    const c = localStorage.getItem("surahs");
    if (c) return setSurahs(JSON.parse(c));
    fetch("https://api.alquran.cloud/v1/surah").then((r) => r.json()).then((j) => {
      setSurahs(j.data);
      localStorage.setItem("surahs", JSON.stringify(j.data));
    });
  }, []);

  useEffect(() => {
    if (current == null) return;
    audio.current ??= new Audio();
    const a = audio.current;
    a.src = surahUrl(reciter, current);
    a.volume = vol;
    a.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    a.ontimeupdate = () => setTime(a.currentTime);
    a.onloadedmetadata = () => setDur(a.duration);
    a.onended = () => {
      if (autoRef.current && current < 114) setCurrent(current + 1);
      else setPlaying(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, reciter]);

  useEffect(() => () => audio.current?.pause(), []);

  const toggle = () => {
    const a = audio.current;
    if (!a) return;
    if (a.paused) { a.play(); setPlaying(true); } else { a.pause(); setPlaying(false); }
  };
  const sel = surahs.find((s) => s.number === current);

  // ---- Ayah Memorization Toolkit ----
  const [memoSurah, setMemoSurah] = useState(1);
  const [fromAyah, setFromAyah] = useState(1);
  const [toAyah, setToAyah] = useState(7);
  const [repeatCount, setRepeatCount] = useState(3);
  const [memoRunning, setMemoRunning] = useState(false);
  const [memoStatus, setMemoStatus] = useState("");
  const memoAudio = useRef<HTMLAudioElement | null>(null);
  const memoStop = useRef(false);

  const maxAyah = AYAH_COUNTS[memoSurah - 1] ?? 7;
  const memoValid =
    fromAyah >= 1 && toAyah >= fromAyah && toAyah <= maxAyah && repeatCount >= 1 && repeatCount <= 1000;

  const stopMemo = () => {
    memoStop.current = true;
    memoAudio.current?.pause();
    setMemoRunning(false);
    setMemoStatus("");
  };

  const startMemo = () => {
    if (!memoValid || memoRunning) return;
    memoStop.current = false;
    setMemoRunning(true);
    audio.current?.pause();
    setPlaying(false);
    const base = AYAH_OFFSETS[memoSurah - 1] ?? 1;
    let rep = 0;
    let ayah = fromAyah;
    const playNext = () => {
      if (memoStop.current) return;
      if (ayah > toAyah) {
        rep += 1;
        if (rep >= repeatCount) {
          setMemoRunning(false);
          setMemoStatus("Memorization session complete. Well done!");
          return;
        }
        ayah = fromAyah;
      }
      setMemoStatus(`Round ${rep + 1} of ${repeatCount} — Ayah ${ayah}`);
      memoAudio.current ??= new Audio();
      const a = memoAudio.current;
      a.src = ayahAudioUrl(memoSurah, ayah);
      a.volume = vol;
      a.onended = () => { ayah += 1; playNext(); };
      a.onerror = () => { if (!a.src.includes("islamic.network")) { a.src = ayahFallbackUrl(base + ayah - 1); a.play().catch(() => { ayah += 1; playNext(); }); } else { ayah += 1; playNext(); } };
      a.play().catch(() => { ayah += 1; playNext(); });
    };
    playNext();
  };

  useEffect(() => () => { memoStop.current = true; memoAudio.current?.pause(); }, []);

  return (
    <div className="flex flex-col gap-4 pb-48">
      <section data-tour="quran-powered" className="rounded-2xl border border-primary/50 bg-secondary p-4 text-center">
        <p className="font-display text-xl text-primary">Quran Recitations — Free</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Powered by <a className="font-bold text-primary underline" href="https://al-quran-al-ghani.vercel.app" target="_blank" rel="noopener noreferrer">Al-Quran Al Ghani</a>
          {" "}· Yasser Al-Dosari and more reciters · Mic Mode & Quran Tester included free
        </p>
      </section>
      <MicMode />
      <QuranTester />
      <label className="flex flex-col gap-1 rounded-2xl border bg-card p-3 text-xs text-muted-foreground">
        Reciter
        <select value={reciter} onChange={(e) => setReciter(e.target.value as ReciterId)}
          className="rounded-xl border bg-secondary px-3 py-2 text-sm font-semibold text-foreground">
          {RECITERS.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
        </select>
      </label>
      {!surahs.length && <p className="text-center text-muted-foreground">Loading surahs…</p>}
      <ul className="divide-y rounded-2xl border bg-card">
        {surahs.map((s) => (
          <li key={s.number}>
            <button onClick={() => setCurrent(s.number)}
              className={`flex w-full items-center gap-4 px-4 py-3 text-left hover:bg-accent ${current === s.number ? "text-primary" : ""}`}>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border text-xs tabular-nums">{s.number}</span>
              <span className="flex-1">
                <span className="block font-semibold">{s.englishName}</span>
                <span className="block text-xs text-muted-foreground">{s.englishNameTranslation}</span>
              </span>
              <span className="font-display text-xl">{s.name}</span>
            </button>
          </li>
        ))}
      </ul>

      <section className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
        <h2 className="flex items-center gap-2 font-semibold text-primary">
          <BookMarked size={18} /> Ayah Memorization Toolkit
        </h2>
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          Surah
          <select value={memoSurah}
            onChange={(e) => {
              const n = +e.target.value;
              setMemoSurah(n);
              setFromAyah(1);
              setToAyah(AYAH_COUNTS[n - 1] ?? 7);
            }}
            className="rounded-xl border bg-secondary px-3 py-2 text-sm font-semibold text-foreground">
            {surahs.map((s) => <option key={s.number} value={s.number}>{s.number}. {s.englishName}</option>)}
          </select>
        </label>
        <div className="grid grid-cols-3 gap-2">
          {([
            ["From Ayah", fromAyah, setFromAyah, 1, maxAyah],
            ["To Ayah", toAyah, setToAyah, 1, maxAyah],
            ["Repeat Count", repeatCount, setRepeatCount, 1, 1000],
          ] as const).map(([label, value, set, min, max]) => (
            <label key={label} className="flex flex-col gap-1 text-xs text-muted-foreground">
              {label}
              <input type="number" min={min} max={max} value={value}
                onChange={(e) => set(Math.max(min, Math.min(max, +e.target.value || min)))}
                className="rounded-xl border bg-secondary px-2 py-2 text-sm font-semibold text-foreground" />
            </label>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          This surah has {maxAyah} ayahs. The range plays in order and repeats {repeatCount} {repeatCount === 1 ? "time" : "times"}.
        </p>
        {!memoValid && (
          <p className="text-xs text-destructive">Check the range: From must be at least 1, To must be within the surah, and Repeat must be 1–1000.</p>
        )}
        {memoStatus && <p className="text-sm font-semibold text-primary">{memoStatus}</p>}
        {memoRunning ? (
          <button onClick={stopMemo}
            className="flex items-center justify-center gap-2 rounded-xl bg-destructive px-4 py-2.5 font-semibold text-destructive-foreground">
            <Square size={16} /> Stop Memorization
          </button>
        ) : (
          <button onClick={startMemo} disabled={!memoValid}
            className="flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 font-semibold text-primary-foreground disabled:opacity-50">
            <Play size={16} /> Start Memorization
          </button>
        )}
      </section>

      {current != null && (
        <div className="fixed inset-x-0 bottom-20 z-30 mx-auto max-w-md animate-in slide-in-from-bottom px-3">
          <div className="glow rounded-2xl border bg-card p-4">
            <div className="flex items-center gap-3">
              <button onClick={toggle} className="grid h-12 w-12 place-items-center rounded-full bg-primary text-primary-foreground">
                {playing ? <Pause /> : <Play />}
              </button>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{sel?.englishName ?? `Surah ${current}`}</p>
                <p className="text-xs text-muted-foreground">{RECITERS.find((r) => r.id === reciter)?.label}</p>
              </div>
              <button onClick={() => setAuto(!auto)} aria-label="Auto-play next"
                className={`flex items-center gap-1 rounded-full border px-3 py-1 text-xs ${auto ? "border-primary text-primary" : "text-muted-foreground"}`}>
                <Repeat size={14} /> Auto
              </button>
            </div>
            <input type="range" min={0} max={dur || 0} step={1} value={time}
              onChange={(e) => { if (audio.current) audio.current.currentTime = +e.target.value; }}
              className="mt-3 w-full accent-primary" />
            <div className="flex justify-between text-xs tabular-nums text-muted-foreground">
              <span>{t(time)}</span><span>{t(dur)}</span>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <Volume2 size={16} className="text-muted-foreground" />
              <input type="range" min={0} max={1} step={0.01} value={vol}
                onChange={(e) => { setVol(+e.target.value); if (audio.current) audio.current.volume = +e.target.value; }}
                className="w-full accent-primary" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
