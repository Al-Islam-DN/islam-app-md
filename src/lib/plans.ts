// Masjid pricing tiers. Persisted tier IDs stay compatible with existing
// subscriptions and beta grants: "basic" = Masjid Pro, "nitro" = Masjid Plus.
// Homes are not priced yet — personal/home features stay on Community Free.
export type Tier = "free" | "basic" | "nitro";

export const CHECKOUT_EMAIL = "dawude627@gmail.com";
export const OWNER_EMAIL = "dawude627@gmail.com";
export const isOwnerEmail=(e?:string|null)=> (e??"").trim().toLowerCase()===OWNER_EMAIL;

export const PLANS = [
  {
    id: "free",
    name: "Community Free",
    month: "$0",
    year: "$0",
    monthNote: "free forever",
    yearNote: "free forever",
    bestFor: "Individuals & small musallas",
    perks: [
      "Prayer & Iqamah times",
      "Qibla compass",
      "Quran recitations & Mic Mode",
      "Basic masjid listing",
      "Athan alerts & personal notifications",
    ],
  },
  {
    id: "basic",
    name: "Masjid Pro",
    month: "$12/mo",
    year: "$115/yr",
    monthNote: "per masjid",
    yearNote: "$9.58/mo · save 20%",
    bestFor: "Growing masjids",
    perks: [
      "Everything in Community Free",
      "ImanPad Signage is now a separate app",
      "Custom masjid logo & colors",
      "Multi-screen announcements",
      "Monthly prayer timetable",
    ],
  },
  {
    id: "nitro",
    name: "Masjid Plus",
    month: "$29/mo",
    year: "$278/yr",
    monthNote: "per masjid",
    yearNote: "$23.17/mo · save 20%",
    bestFor: "Full-service masjids & schools",
    perks: [
      "Everything in Masjid Pro",
      "Push notifications to your congregation",
      "Stripe donation forms (0% platform fee)",
    ],
  },
] as const;

export type PlanId = (typeof PLANS)[number]["id"];

export const tierName = (tier: Tier) =>
  tier === "nitro" ? "Masjid Plus" : tier === "basic" ? "Masjid Pro" : "Community Free";

export const parseTier = (value: unknown): Tier =>
  value === "basic" || value === "nitro" ? value : "free";

/** Masjid Pro or higher (branding, timetable). */
export const hasPro = (tier: Tier) => tier === "basic" || tier === "nitro";
/** Masjid Plus only (congregation push, donation forms). */
export const hasPlus = (tier: Tier) => tier === "nitro";
// Back-compat aliases for older imports.
export const hasBasic = hasPro;
export const hasIhsan = hasPlus;

/**
 * Email checkout — there is no public payment link. The masjid emails us,
 * we reply from CHECKOUT_EMAIL with a secure Square/Stripe link, and the
 * plan is activated on the account email they signed in with.
 */
export function checkoutMailto(planName: string, billing: "monthly" | "yearly", price: string, accountEmail?: string | null) {
  const subject = encodeURIComponent(`ImanFitness ${planName} (${billing}) — masjid checkout`);
  const body = encodeURIComponent(
    `Assalamu alaikum,\n\nWe would like ImanFitness ${planName}, ${billing} (${price}).\n` +
      `Masjid name: \nCity / area: \nMy name: \n` +
      `ImanFitness account email (sign in with this email in the app): ${accountEmail ?? ""}\n\n` +
      `Please reply with a secure Square or Stripe payment link so we can pay and activate ${planName} on our account.\n\nJazakumullah khairan.`,
  );
  return `mailto:${CHECKOUT_EMAIL}?subject=${subject}&body=${body}`;
}

// Stripe price IDs (live account connected by the owner). Dormant: checkout
// is by email for now, no public payment link is shown in the app.
export const PRICE_IDS = {
  basic_month: "price_1UaN6nAUo3CBHx4gxzuklCVt",
  basic_year: "price_1UaN74AUo3CBHx4g7KVRFXjo",
  nitro_month: "price_1UaN7GAUo3CBHx4g38dkVATI",
  nitro_year: "price_1UaN7XAUo3CBHx4grxynt1hQ",
} as const;
export type PriceKey = keyof typeof PRICE_IDS;
export const tierForPrice = (priceId: unknown): "basic" | "nitro" | null => {
  const k = (Object.keys(PRICE_IDS) as PriceKey[]).find((x) => PRICE_IDS[x] === priceId);
  return k ? (k.startsWith("nitro") ? "nitro" : "basic") : null;
};
