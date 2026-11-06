import { useEffect, useRef, useState } from "react";
import { createParser } from "eventsource-parser";
import { Mic, Square, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { recordWav } from "@/lib/record-wav";
import { compareRecitation } from "@/lib/recitation";

export function RecitationPractice({ expected }: { expected: string }) {
  const [recording, setRecording] = useState(false), [busy, setBusy] = useState(false);
  const [heard, setHeard] = useState(""), [error, setError] = useState("");
  const [complete, setComplete] = useState(false);
  const recorder = useRef<Awaited<ReturnType<typeof recordWav>> | null>(null);
  const controller = useRef<AbortController | null>(null);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false; controller.current?.abort();
      if (timeout.current) clearTimeout(timeout.current);
      void recorder.current?.stop().catch(() => {});
    };
  }, []);
  const check = async (file: File) => {
    setBusy(true); setError(""); setHeard(""); setComplete(false);
    controller.current = new AbortController();
    try {
      if (file.size > 8 * 1024 * 1024) throw new Error("Choose a recording smaller than 8 MB.");
      const { data } = await supabase.auth.getSession();
      if (!data.session) throw new Error("Sign in to check your recitation.");
      const form = new FormData(); form.append("file", file);
      const response = await fetch("/api/public/recitation", { method: "POST", headers: { Authorization: `Bearer ${data.session.access_token}` }, body: form, signal: controller.current.signal });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.message ?? body.error?.message ?? body.error ?? `Voice checking failed (${response.status}).`);
      }
      const reader = response.body?.getReader();
      if (!reader) throw new Error("No transcript was returned.");
      let transcript = "", done = false;
      const parser = createParser({ onEvent(event) {
        if (event.data === "[DONE]") return;
        const item = JSON.parse(event.data);
        if (item.type === "error" || item.error) throw new Error(item.error?.message ?? item.message ?? "Transcription failed.");
        if (item.type === "transcript.text.delta") transcript += item.delta ?? "";
        if (item.type === "transcript.text.done") { transcript = item.text ?? transcript; done = true; }
        if (active.current) setHeard(transcript);
      } });
      const decoder = new TextDecoder();
      while (true) { const part = await reader.read(); if (part.done) break; parser.feed(decoder.decode(part.value, { stream: true })); }
      parser.feed(decoder.decode());
      if (!done || !transcript.trim()) throw new Error("No clear recitation was detected. Please record again.");
      if (active.current) setComplete(true);
    } catch (e) {
      if (active.current) setError(e instanceof Error && e.name === "AbortError" ? "Check cancelled." : e instanceof Error ? e.message : "Unable to check recording.");
    } finally { if (active.current) setBusy(false); }
  };
  const finish = async () => {
    if (timeout.current) clearTimeout(timeout.current);
    const current = recorder.current; recorder.current = null; setRecording(false);
    if (!current) return;
    try { const file = await current.stop(); if (active.current) await check(file); }
    catch (e) { if (active.current) setError(e instanceof Error ? e.message : "Recording failed."); }
  };
  const start = async () => {
    setError(""); setComplete(false); setHeard("");
    try {
      recorder.current = await recordWav();
      if (!active.current) { await recorder.current.stop(); return; }
      setRecording(true); timeout.current = setTimeout(() => void finish(), 30000);
    } catch { setError("Microphone access is needed to record."); }
  };
  return <div className="space-y-3 border-t pt-3">
    <h3 className="font-semibold">Recitation practice</h3>
    <div className="flex flex-wrap gap-2">
      <Button disabled={busy} variant={recording ? "destructive" : "default"} onClick={() => void (recording ? finish() : start())}>{recording ? <Square /> : <Mic />}{recording ? "Stop & check" : "Record ayah"}</Button>
      <Button asChild variant="outline" className={recording || busy ? "pointer-events-none opacity-50" : ""}><label><Upload /> Upload recording<input aria-label="Upload recitation recording" type="file" accept="audio/*" className="sr-only" disabled={recording || busy} onChange={(e) => { const file = e.target.files?.[0]; if (file) void check(file); e.target.value = ""; }} /></label></Button>
      {busy && <Button variant="ghost" onClick={() => controller.current?.abort()}><Square /> Cancel check</Button>}
    </div>
    {recording && <p role="status" className="text-sm text-primary">Recording…</p>}
    {busy && <p role="status" className="text-sm text-muted-foreground">Checking recitation…</p>}
    {heard && <p dir="rtl" className="font-display text-xl leading-loose">{heard}</p>}
    {complete && <p role="status" className="text-sm text-primary">Word match: {compareRecitation(expected, heard)}%</p>}
    <p className="text-xs text-muted-foreground">AI word matching can make mistakes and does not assess tajweed or pronunciation. Recordings are sent for transcription.</p>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
  </div>;
}