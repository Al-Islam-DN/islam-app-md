import { describe, expect, it } from "vitest";
import { PLANS, hasBasic, hasIhsan, parseTier } from "@/lib/plans";
import { compareRecitation } from "@/lib/recitation";

describe("Premium rules", () => {
  it("keeps Basic at $2 monthly", () => expect(PLANS[0].month).toBe("$2"));
  it("keeps Basic at $29.99 yearly", () => expect(PLANS[0].year).toBe("$29.99"));
  it("keeps the higher plan at $9.99 monthly", () => expect(PLANS[1].month).toBe("$9.99"));
  it("keeps the higher plan at $99.99 yearly", () => expect(PLANS[1].year).toBe("$99.99"));
  it("Basic includes Mic Mode and Masjid adding", () => { expect(hasBasic("basic")).toBe(true); expect(hasBasic("free")).toBe(false); });
  it("the higher plan includes all Basic access", () => expect(hasBasic("nitro")).toBe(true));
  it("only the higher plan includes Quran Tester", () => { expect(hasIhsan("nitro")).toBe(true); expect(hasIhsan("basic")).toBe(false); expect(hasIhsan("free")).toBe(false); });
  it("unknown and missing tiers never grant premium", () => { expect(parseTier("admin")).toBe("free"); expect(parseTier(null)).toBe("free"); });
});
describe("Recitation comparison", () => {
  it("ignores Arabic vowel marks", () => expect(compareRecitation("بِسْمِ اللَّهِ", "بسم الله")).toBe(100));
  it("does not report silence or unrelated speech as correct", () => { expect(compareRecitation("بسم الله", "")).toBe(0); expect(compareRecitation("بسم الله", "الحمد لله")).toBe(0); });
  it("detects a missing word", () => expect(compareRecitation("بسم الله الرحمن الرحيم", "بسم الله الرحمن")).toBe(75));
});import { tierForPrice, PRICE_IDS } from "@/lib/plans";
describe("Stripe price mapping", () => {
  it("Ihsan yearly price grants Ihsan", () => expect(tierForPrice(PRICE_IDS.nitro_year)).toBe("nitro"));
  it("Basic monthly price grants Basic", () => expect(tierForPrice(PRICE_IDS.basic_month)).toBe("basic"));
  it("unknown price grants nothing", () => expect(tierForPrice("price_other")).toBe(null));
});
