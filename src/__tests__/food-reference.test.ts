import { describe, it, expect } from "vitest";
import { FOODS } from "../data/foods.ts";

const food = (id: string) => FOODS.find((f) => f.id === id)!;
const near = (actual: number, expected: number, pct: number) => Math.abs(actual - expected) / expected <= pct;

// Anchor foods checked against published values (USDA FoodData Central, packaged-food labels).
describe("food data vs published reference values", () => {
  it("walnuts: 28 g is about 185 kcal", () => {
    expect(near(food("walnuts").calories, 185, 0.1)).toBe(true);
  });
  it("almonds: 15 almonds is about 105 kcal", () => {
    expect(near(food("almonds").calories, 105, 0.15)).toBe(true);
  });
  it("cooked chicken breast: 100 g is about 165 kcal and 31 g protein", () => {
    expect(near(food("chicken-breast").calories, 165, 0.05)).toBe(true);
    expect(near(food("chicken-breast").protein, 31, 0.05)).toBe(true);
  });
  it("ghee: 1 tbsp is about 125 kcal", () => {
    expect(near(food("ghee").calories, 125, 0.05)).toBe(true);
  });
  it("Maggi masala noodles: a 70 g pack is about 300-310 kcal", () => {
    expect(near(food("instant-noodles").calories, 305, 0.08)).toBe(true);
  });
  it("a masala bean curry has more fat than plain boiled beans", () => {
    expect(food("rajma-masala").fat).toBeGreaterThan(food("rajma").fat);
  });
});
