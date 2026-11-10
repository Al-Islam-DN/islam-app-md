import { expect, test } from "vitest";
import { zakatDue } from "@/lib/zakat";

test("2.5% of net wealth above nisab", () => expect(zakatDue(10000, 2000, 6000)).toBe(200));
test("nothing due below nisab", () => expect(zakatDue(5000, 0, 6000)).toBe(0));
