import { describe, it, expect } from "vitest";
import { FOODS, foodsForDiet } from "../data/foods.ts";
import { PHALAHAR_IDS } from "../data/fasts.ts";
import { MEAL_TYPICAL } from "../data/meal-picks.ts";

const ids = new Set(FOODS.map((f) => f.id));

describe("food database", () => {
  it("has unique ids", () => {
    expect(ids.size).toBe(FOODS.length);
  });

  it("has sane nutrition numbers (calories roughly match macros)", () => {
    for (const f of FOODS) {
      expect(f.calories).toBeGreaterThanOrEqual(0);
      for (const n of [f.protein, f.carbs, f.fat]) expect(n).toBeGreaterThanOrEqual(0);
      const derived = f.protein * 4 + f.carbs * 4 + f.fat * 9;
      if (derived > 20) expect(Math.abs(f.calories - derived) / derived).toBeLessThanOrEqual(0.3);
    }
  });

  it("only references foods that exist (upwas list, meal picks)", () => {
    for (const id of PHALAHAR_IDS) expect(ids.has(id)).toBe(true);
    for (const list of Object.values(MEAL_TYPICAL)) for (const id of list) expect(ids.has(id)).toBe(true);
  });

  it("no longer has the 2-piece and 3-piece chapati entries", () => {
    expect(ids.has("chapati-2")).toBe(false);
    expect(ids.has("chapati-3")).toBe(false);
  });

  it("filters foods by diet", () => {
    expect(foodsForDiet("Vegan").every((f) => f.category === "veg")).toBe(true);
    expect(foodsForDiet("Vegetarian").every((f) => f.category === "veg")).toBe(true);
    expect(foodsForDiet("Non Vegetarian").length).toBe(FOODS.length);
  });
});
