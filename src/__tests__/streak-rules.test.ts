import { describe, it, expect } from "vitest";
import { goalHints, meetsGoal, STREAK_LIMITS, STRICT_STREAK_START } from "../lib/streak-rules.ts";

const target = { calories: 1800, protein: 90, carbs: 225, fat: 50 };
const day = (over: Partial<typeof target> = {}) => ({ ...target, ...over });

describe("goal-based streak rules", () => {
  it("a perfect day counts", () => {
    expect(meetsGoal(day(), target)).toBe(true);
  });

  it("calories: 800 under counts, 801 under does not", () => {
    expect(meetsGoal(day({ calories: 1000 }), target)).toBe(true);
    expect(meetsGoal(day({ calories: 999 }), target)).toBe(false);
  });

  it("calories: 800 over counts, 801 over does not", () => {
    expect(meetsGoal(day({ calories: 2600 }), target)).toBe(true);
    expect(meetsGoal(day({ calories: 2601 }), target)).toBe(false);
  });

  it("protein: 10 g short counts, 11 g short does not, extra is always fine", () => {
    expect(meetsGoal(day({ protein: 80 }), target)).toBe(true);
    expect(meetsGoal(day({ protein: 79 }), target)).toBe(false);
    expect(meetsGoal(day({ protein: 200 }), target)).toBe(true);
  });

  it("carbs and fat have a window either way (±100 g carbs, ±15 g fat)", () => {
    expect(meetsGoal(day({ carbs: 325 }), target)).toBe(true);
    expect(meetsGoal(day({ carbs: 326 }), target)).toBe(false);
    expect(meetsGoal(day({ carbs: 125 }), target)).toBe(true);
    expect(meetsGoal(day({ carbs: 124 }), target)).toBe(false);
    expect(meetsGoal(day({ fat: 65 }), target)).toBe(true);
    expect(meetsGoal(day({ fat: 66 }), target)).toBe(false);
    expect(meetsGoal(day({ fat: 35 }), target)).toBe(true);
    expect(meetsGoal(day({ fat: 34 }), target)).toBe(false);
  });

  it("a day with a single small meal does not count", () => {
    expect(meetsGoal({ calories: 250, protein: 8, carbs: 40, fat: 6 }, target)).toBe(false);
    expect(meetsGoal(undefined, target)).toBe(false);
  });

  it("tells you exactly what is still missing", () => {
    const hints = goalHints({ calories: 900, protein: 40, carbs: 225, fat: 50 }, target);
    expect(hints).toEqual(["100 more kcal", "40 g more protein"]);
  });

  it("uses the documented limits and a start date", () => {
    expect(STREAK_LIMITS.caloriesUnder).toBe(800);
    expect(STREAK_LIMITS.caloriesOver).toBe(800);
    expect(STREAK_LIMITS.proteinUnder).toBe(10);
    expect(STREAK_LIMITS.carbsOff).toBe(100);
    expect(STREAK_LIMITS.fatOff).toBe(15);
    expect(STRICT_STREAK_START).toBe("2026-11-12");
  });
});
