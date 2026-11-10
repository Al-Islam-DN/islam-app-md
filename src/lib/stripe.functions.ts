import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { PRICE_IDS, tierForPrice, type PriceKey } from "@/lib/plans";

async function stripe(path: string, method: "GET" | "POST", params?: Record<string, string>) {
  const key = process.env["STRIPE_SECRET_KEY"];
  if (!key) throw new Error("Payments are not configured");
  const body = params ? new URLSearchParams(params).toString() : undefined;
  const url = `https://api.stripe.com/v1/${path}${method === "GET" && body ? `?${body}` : ""}`;
  const res = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/x-www-form-urlencoded", "Stripe-Version": "2025-08-27.basil" },
    body: method === "POST" && body ? body : null,
  });
  const json = (await res.json()) as any;
  if (!res.ok) { console.error("[stripe]", path, json?.error?.message); throw new Error("Payment service error"); }
  return json;
}

async function findCustomer(email: string): Promise<string | undefined> {
  const r = await stripe("customers", "GET", { email, limit: "1" });
  return r.data?.[0]?.id;
}

const originOf = () => {
  const h = getRequest()?.headers;
  return h?.get("origin") ?? (h?.get("host") ? `https://${h.get("host")}` : "");
};

export const createCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { price: PriceKey }) => {
    if (!(d?.price in PRICE_IDS)) throw new Error("Bad plan");
    return { price: d.price };
  })
  .handler(async ({ data, context }) => {
    const email = String(context.claims.email ?? "");
    if (!email) throw new Error("Your account needs an email");
    const customer = await findCustomer(email);
    const origin = originOf();
    const params: Record<string, string> = {
      mode: "subscription",
      "line_items[0][price]": PRICE_IDS[data.price],
      "line_items[0][quantity]": "1",
      success_url: `${origin}/?checkout=success`,
      cancel_url: `${origin}/?checkout=cancel`,
      client_reference_id: context.userId,
    };
    if (customer) params["customer"] = customer; else params["customer_email"] = email;
    const s = await stripe("checkout/sessions", "POST", params);
    return { url: s.url as string };
  });

export const syncSubscription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const email = String(context.claims.email ?? "");
    const customer = email ? await findCustomer(email) : undefined;
    let tier: "basic" | "nitro" | null = null, end: string | null = null, subId: string | null = null;
    if (customer) {
      const subs = await stripe("subscriptions", "GET", { customer, status: "active", limit: "10" });
      for (const s of subs.data ?? []) {
        const item = s.items?.data?.[0];
        const t = tierForPrice(item?.price?.id);
        if (!t) continue;
        if (!tier || t === "nitro") {
          tier = t; subId = s.id;
          const pe = item?.current_period_end ?? s.current_period_end;
          end = pe ? new Date(pe * 1000).toISOString() : null;
        }
      }
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (tier) {
      await supabaseAdmin.from("subscriptions").upsert({ user_id: context.userId, tier, status: "active", stripe_customer_id: customer ?? null, stripe_subscription_id: subId, current_period_end: end, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
    } else {
      await supabaseAdmin.from("subscriptions").update({ status: "inactive", updated_at: new Date().toISOString() }).eq("user_id", context.userId);
    }
    return { tier, end, hasCustomer: !!customer };
  });

export const openPortal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const customer = await findCustomer(String(context.claims.email ?? ""));
    if (!customer) throw new Error("No subscription found for this account");
    const p = await stripe("billing_portal/sessions", "POST", { customer, return_url: `${originOf()}/` });
    return { url: p.url as string };
  });
