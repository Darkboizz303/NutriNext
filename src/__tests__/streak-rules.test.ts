import { describe, it, expect } from "vitest";
import { goalHints, meetsGoal, STREAK_LIMITS, STRICT_STREAK_START } from "../lib/streak-rules.ts";

const target = { calories: 1800, protein: 90, carbs: 225, fat: 50 };
const day = (over: Partial<typeof target> = {}) => ({ ...target, ...over });

describe("goal-based streak rules", () => {
  it("a perfect day counts", () => {
    expect(meetsGoal(day(), target)).toBe(true);
  });

  it("calories: 300 under counts, 301 under does not", () => {
    expect(meetsGoal(day({ calories: 1500 }), target)).toBe(true);
    expect(meetsGoal(day({ calories: 1499 }), target)).toBe(false);
  });

  it("calories: 200 over counts, 201 over does not", () => {
    expect(meetsGoal(day({ calories: 2000 }), target)).toBe(true);
    expect(meetsGoal(day({ calories: 2001 }), target)).toBe(false);
  });

  it("protein: 10 g short counts, 11 g short does not, extra is always fine", () => {
    expect(meetsGoal(day({ protein: 80 }), target)).toBe(true);
    expect(meetsGoal(day({ protein: 79 }), target)).toBe(false);
    expect(meetsGoal(day({ protein: 200 }), target)).toBe(true);
  });

  it("carbs and fat have a window either way", () => {
    expect(meetsGoal(day({ carbs: 285 }), target)).toBe(true);
    expect(meetsGoal(day({ carbs: 286 }), target)).toBe(false);
    expect(meetsGoal(day({ carbs: 165 }), target)).toBe(true);
    expect(meetsGoal(day({ carbs: 164 }), target)).toBe(false);
    expect(meetsGoal(day({ fat: 70 }), target)).toBe(true);
    expect(meetsGoal(day({ fat: 71 }), target)).toBe(false);
    expect(meetsGoal(day({ fat: 30 }), target)).toBe(true);
    expect(meetsGoal(day({ fat: 29 }), target)).toBe(false);
  });

  it("a day with a single small meal does not count", () => {
    expect(meetsGoal({ calories: 250, protein: 8, carbs: 40, fat: 6 }, target)).toBe(false);
    expect(meetsGoal(undefined, target)).toBe(false);
  });

  it("tells you exactly what is still missing", () => {
    const hints = goalHints({ calories: 1000, protein: 40, carbs: 225, fat: 50 }, target);
    expect(hints).toEqual(["500 more kcal", "40 g more protein"]);
  });

  it("uses the documented limits and a start date", () => {
    expect(STREAK_LIMITS.caloriesUnder).toBe(300);
    expect(STREAK_LIMITS.proteinUnder).toBe(10);
    expect(STRICT_STREAK_START).toBe("2026-11-12");
  });
});
