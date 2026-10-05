import { useEffect, useRef, useState } from "react";
import { Pause, Play, Volume2, Repeat } from "lucide-react";
import { RECITERS, surahUrl, type ReciterId } from "@/lib/athan";

type Surah = { number: number; name: string; englishName: string; englishNameTranslation: string };
const t = (s: number) => (isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00");

export function QuranTab() {
  const [surahs, setSurahs] = useState<Surah[]>([]);
  const [reciter, setReciter] = useState<ReciterId>("maher");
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

  return (
    <div className="flex flex-col gap-4 pb-48">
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

      {current != null && (
        <div className="fixed inset-x-0 bottom-20 z-30 mx-auto max-w-md animate-in slide-in-from-bottom px-3">
          <div className="glow rounded-2xl border bg-card p-4">
            <div className="flex items-center gap-3">
              <button onClick={toggle} className="grid h-12 w-12 place-items-center rounded-full bg-primary text-primary-foreground">
                {playing ? <Pause /> : <Play />}
              </button>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{sel?.englishName ?? `Surah ${current}`}</p>
                <p className="text-xs text-muted-foreground">{RECITERS.find((r) => r.id === reciter)!.label}</p>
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
