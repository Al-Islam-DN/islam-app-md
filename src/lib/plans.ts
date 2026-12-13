// Keep persisted tier IDs compatible with existing subscriptions and beta grants.
export type Tier = "free" | "basic" | "nitro";
export const PLANS = [
  { id: "basic", name: "Free", month: "$0", year: "$0", perks: ["Mic Mode in Quran recitation", "Add your Masjid — free"] },
  { id: "nitro", name: "Free", month: "$0", year: "$0", perks: ["Everything is free", "Quran Tester", "Recitation practice check"] },
] as const;
export const tierName = (_tier: Tier) => "Free";
export const parseTier = (value: unknown): Tier => value === "basic" || value === "nitro" ? value : "free";
// Everything is free: no premium gates anywhere in ImanFitness.
export const hasBasic = (_tier: Tier) => true;
export const hasIhsan = (_tier: Tier) => true;// Stripe price IDs (live account connected by the owner).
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
