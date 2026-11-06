// Keep persisted tier IDs compatible with existing subscriptions and beta grants.
export type Tier = "free" | "basic" | "nitro";
export const PLANS = [
  { id: "basic", name: "Basic", month: "$2", year: "$29.99", perks: ["Mic Mode in Quran recitation", "Add your Masjid"] },
  { id: "nitro", name: "Ihsan", month: "$9.99", year: "$99.99", perks: ["Everything in Basic", "Quran Tester", "Recitation practice check"] },
] as const;
export const tierName = (tier: Tier) => tier === "nitro" ? "Ihsan" : tier === "basic" ? "Basic" : "Free";
export const parseTier = (value: unknown): Tier => value === "basic" || value === "nitro" ? value : "free";
export const hasBasic = (tier: Tier) => tier === "basic" || tier === "nitro";
export const hasIhsan = (tier: Tier) => tier === "nitro";