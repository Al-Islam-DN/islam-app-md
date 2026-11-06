import { useEffect, useRef, useState } from "react";
import { Mic, MicOff, GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RecitationPractice } from "@/components/RecitationPractice";

function impulse(ctx: AudioContext, seconds = 2.5) {
  const len = ctx.sampleRate * seconds;
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  }
  return buf;
}

export function MicMode() {
  const [on, setOn] = useState(false);
  const [wet, setWet] = useState(0.6);
  const [dry, setDry] = useState(0.8);
  const ref = useRef<{ ctx: AudioContext; stream: MediaStream; wet: GainNode; dry: GainNode } | null>(null);

  const start = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true } });
    const ctx = new AudioContext();
    const src = ctx.createMediaStreamSource(stream);
    const conv = ctx.createConvolver(); conv.buffer = impulse(ctx);
    const w = ctx.createGain(); w.gain.value = wet;
    const d = ctx.createGain(); d.gain.value = dry;
    src.connect(conv).connect(w).connect(ctx.destination);
    src.connect(d).connect(ctx.destination);
    ref.current = { ctx, stream, wet: w, dry: d };
    setOn(true);
  };
  const stop = () => {
    ref.current?.stream.getTracks().forEach((t) => t.stop());
    void ref.current?.ctx.close();
    ref.current = null; setOn(false);
  };
  useEffect(() => stop, []);

  return (
    <section className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
      <h2 className="flex items-center gap-2 font-semibold text-primary"><Mic size={18} /> Mic Mode</h2>
      <p className="text-xs text-muted-foreground">Recite into your mic and hear yourself with a masjid echo. Use headphones.</p>
      <label className="text-xs">Masjid echo: {Math.round(wet * 100)}%
        <input type="range" min={0} max={1} step={0.05} value={wet} className="w-full accent-primary"
          onChange={(e) => { setWet(+e.target.value); if (ref.current) ref.current.wet.gain.value = +e.target.value; }} />
      </label>
      <label className="text-xs">Your voice: {Math.round(dry * 100)}%
        <input type="range" min={0} max={1} step={0.05} value={dry} className="w-full accent-primary"
          onChange={(e) => { setDry(+e.target.value); if (ref.current) ref.current.dry.gain.value = +e.target.value; }} />
      </label>
      <button onClick={on ? stop : () => void start().catch(() => alert("Microphone permission is needed."))}
        className={`flex items-center justify-center gap-2 rounded-xl py-2.5 font-semibold ${on ? "bg-destructive text-destructive-foreground" : "bg-primary text-primary-foreground"}`}>
        {on ? <><MicOff size={16} /> Stop Mic</> : <><Mic size={16} /> Start Mic</>}
      </button>
    </section>
  );
}

type Q = { prompt: string; sub: string; options: string[]; answer: string };
const rnd = (n: number) => 1 + Math.floor(Math.random() * n);
const shuffle = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5);
const getAyah = async (n: number) => {
  const response = await fetch(`https://api.alquran.cloud/v1/ayah/${n}`);
  if (!response.ok) throw new Error("Quran questions are unavailable. Try again.");
  const json = await response.json();
  if (!json.data?.text) throw new Error("Unable to load this ayah. Try again.");
  return json.data as { number: number; text: string; numberInSurah: number; surah: { englishName: string; numberOfAyahs: number } };
};

export function QuranTester() {
  const [mode, setMode] = useState<"next" | "surah" | "recite">("next");
  const [q, setQ] = useState<Q | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = async (m = mode) => {
    if (loading) return;
    setLoading(true); setPicked(null); setError(""); setQ(null);
    try {
      if (m === "recite") {
        const a = await getAyah(rnd(6236));
        setQ({ prompt: a.text, sub: `${a.surah.englishName} · Ayah ${a.numberInSurah}`, options: [], answer: a.text });
      } else if (m === "next") {
        let a = await getAyah(rnd(6235));
        while (a.numberInSurah === a.surah.numberOfAyahs) a = await getAyah(rnd(6235));
        const realNext = (await getAyah(a.number + 1)).text;
        const w1 = (await getAyah(rnd(6236))).text, w2 = (await getAyah(rnd(6236))).text;
        setQ({ prompt: a.text, sub: `What comes next? (${a.surah.englishName} ${a.numberInSurah})`, options: shuffle([realNext, w1, w2]), answer: realNext });
      } else {
        const a = await getAyah(rnd(6236));
        const names = new Set([a.surah.englishName]);
        while (names.size < 4) names.add((await getAyah(rnd(6236))).surah.englishName);
        setQ({ prompt: a.text, sub: "Which surah is this ayah from?", options: shuffle([...names]), answer: a.surah.englishName });
      }
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load a question."); }
    finally { setLoading(false); }
  };

  const choose = (o: string) => {
    if (picked || !q) return;
    setPicked(o);
    setScore((s) => ({ right: s.right + (o === q.answer ? 1 : 0), total: s.total + 1 }));
  };

  return (
    <section className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
      <h2 className="flex items-center gap-2 font-semibold text-primary"><GraduationCap size={18} /> Quran Tester <span className="ml-auto text-xs text-muted-foreground">{score.right}/{score.total}</span></h2>
      <div className="grid grid-cols-3 gap-1 border-b pb-2">
        {(["next", "surah", "recite"] as const).map((m) => (
          <Button key={m} size="sm" disabled={loading} variant={mode === m ? "default" : "ghost"} onClick={() => { setMode(m); void load(m); }} className="h-auto min-h-9 whitespace-normal px-1">
            {m === "next" ? "Next Ayah" : m === "surah" ? "Name the Surah" : "Recite"}
          </Button>
        ))}
      </div>
      {loading && <p className="text-xs text-muted-foreground">Loading question…</p>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {q && !loading && (
        <>
          <p dir="rtl" className="font-display text-2xl leading-loose">{q.prompt}</p>
          <p className="text-xs text-muted-foreground">{q.sub}</p>
          {mode === "recite" && <RecitationPractice key={q.prompt} expected={q.prompt} />}
          {q.options.map((o) => (
            <Button variant="outline" disabled={picked !== null} key={o} onClick={() => choose(o)} dir={mode === "next" ? "rtl" : "ltr"}
              className={`h-auto whitespace-normal p-3 text-left ${mode === "next" ? "font-display text-lg" : "text-sm"} ${picked && o === q.answer ? "border-primary bg-accent" : picked === o ? "border-destructive" : ""}`}>
              {o}
            </Button>
          ))}
        </>
      )}
      {picked && <p role="status" className="text-sm text-primary">{picked === q?.answer ? "Correct!" : "Not quite — the correct answer is highlighted."}</p>}
      <Button disabled={loading} onClick={() => void load()}>{q ? "Next question" : "Start test"}</Button>
    </section>
  );
}
