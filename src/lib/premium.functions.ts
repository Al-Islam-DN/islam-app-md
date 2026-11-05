import { createServerFn } from "@tanstack/react-start";

// Owner Unlock: password is checked on the server against a secret, never shipped to the browser.
export const ownerUnlock = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string; email: string; tier: "basic" | "nitro" }) => {
    const email = String(d.email ?? "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255) throw new Error("Enter a valid email");
    if (d.tier !== "basic" && d.tier !== "nitro") throw new Error("Bad plan");
    return { password: String(d.password ?? "").slice(0, 100), email, tier: d.tier };
  })
  .handler(async ({ data }) => {
    const expected = process.env["OWNER_UNLOCK_PASSWORD"];
    if (!expected || data.password !== expected) return { ok: false as const, error: "Wrong owner password" };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("beta_grants").delete().eq("email", data.email);
    const { error } = await supabaseAdmin.from("beta_grants").insert({ email: data.email, tier: data.tier });
    if (error) { console.error(error); return { ok: false as const, error: "Could not save" }; }
    return { ok: true as const };
  });
