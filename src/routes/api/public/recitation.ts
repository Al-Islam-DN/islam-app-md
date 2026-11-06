import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";

export const Route = createFileRoute("/api/public/recitation")({
  server: { handlers: { POST: async ({ request }) => {
    const url = process.env["SUPABASE_URL"], key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) return Response.json({ error: "Account service is unavailable." }, { status: 503 });
    const authorization = request.headers.get("authorization");
    if (!authorization?.startsWith("Bearer ")) return Response.json({ error: "Sign in to check your recitation." }, { status: 401 });
    const client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: authorization } },
    });
    const { data: user, error: authError } = await client.auth.getUser(authorization.slice(7));
    if (authError || !user.user) return Response.json({ error: "Please sign in again." }, { status: 401 });
    const { data: tier, error: tierError } = await client.rpc("get_my_tier");
    if (tierError || tier !== "nitro") return Response.json({ error: "Recitation checks require Ihsan." }, { status: 403 });
    // Bound the entire body before parsing, including chunked uploads.
    const max = 8 * 1024 * 1024;
    if (Number(request.headers.get("content-length")) > max) return Response.json({ error: "Recording must be under 8 MB." }, { status: 413 });
    const reader = request.body?.getReader();
    if (!reader) return Response.json({ error: "Choose a recording." }, { status: 400 });
    const chunks: Uint8Array[] = []; let size = 0;
    while (true) {
      const part = await reader.read(); if (part.done) break;
      size += part.value.length;
      if (size > max) { await reader.cancel(); return Response.json({ error: "Recording must be under 8 MB." }, { status: 413 }); }
      chunks.push(part.value);
    }
    const bytes = new Uint8Array(size); let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
    let form: FormData;
    try { form = await new Request(request.url, { method: "POST", headers: { "content-type": request.headers.get("content-type") ?? "" }, body: bytes }).formData(); }
    catch { return Response.json({ error: "Invalid recording upload." }, { status: 400 }); }
    const file = form.get("file");
    if (!(file instanceof File) || file.size < 2048 || !file.type.startsWith("audio/")) return Response.json({ error: "Choose a non-empty audio recording." }, { status: 400 });
    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) return Response.json({ error: "Voice checking is not configured." }, { status: 503 });
    const { transcribe } = await import("@/lib/transcribe.server");
    try {
      const response = await transcribe({ baseURL: "https://ai.gateway.lovable.dev", apiKey, model: "openai/gpt-transcribe", maxFileBytes: max, audioOnly: true }, file, { signal: request.signal });
      const headers = new Headers({ "content-type": response.headers.get("content-type") ?? "text/event-stream", "cache-control": "no-store" });
      response.headers.forEach((value, name) => { if (name.toLowerCase().startsWith("x-lovable-aig-")) headers.set(name, value); });
      return new Response(response.body, { status: response.status, headers });
    } catch (error) {
      if (request.signal.aborted) return new Response(null, { status: 499 });
      console.error("Recitation transcription unavailable", error instanceof Error ? error.name : "Unknown error");
      return Response.json({ error: "Voice checking is temporarily unavailable." }, { status: 503 });
    }
  } } },
});