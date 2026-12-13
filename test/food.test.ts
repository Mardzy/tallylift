import { describe, expect, it } from "vitest";
import { totals } from "../lib/ai/food";

describe("food totals", () => {
  it("sums and rounds kcal and macros", () => {
    expect(totals([{ kcal: 181, protein: 15, fat: 2.2, carbs: 22.7 }, { kcal: 105.02, protein: 1.3, fat: 0.35, carbs: 27.14 }])).toEqual({ kcal: 286, protein: 16, fat: 3, carbs: 50 });
  });
  it("is zero for an empty day", () => expect(totals([])).toEqual({ kcal: 0, protein: 0, fat: 0, carbs: 0 }));
});
