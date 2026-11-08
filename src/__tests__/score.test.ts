import { describe, it, expect } from "vitest";
import { computeScore, ratingFor } from "../lib/score.ts";

const day = (cal: number, others = 1) =>
  computeScore({
    calories: { consumed: cal, required: 100 },
    protein: { consumed: others, required: 1 },
    carbs: { consumed: others, required: 1 },
    fat: { consumed: others, required: 1 },
    fiber: { consumed: others, required: 1 },
    water: { consumed: others, required: 1 },
    micronutrients: { consumed: others, required: 1 },
  });

describe("daily nutrition score", () => {
  it("gives 100 for a perfect day", () => {
    expect(day(100).total).toBe(100);
  });

  it("gives 0 for an empty day", () => {
    expect(day(0, 0).total).toBe(0);
  });

  it("never drops as calories rise from 0% up to the target", () => {
    let prev = -1;
    for (let pct = 0; pct <= 100; pct++) {
      const calories = day(pct).parts[0].score;
      expect(calories).toBeGreaterThanOrEqual(prev);
      prev = calories;
    }
  });

  it("is continuous at the 80% band edge (no dip)", () => {
    const at79 = day(79.9).parts[0].score;
    const at80 = day(80).parts[0].score;
    expect(at79).toBeLessThanOrEqual(at80);
    expect(at80 - at79).toBeLessThanOrEqual(0.1);
  });

  it("penalises big calorie overshoots", () => {
    expect(day(150).parts[0].score).toBe(0);
    expect(day(120).parts[0].score).toBeLessThanOrEqual(day(100).parts[0].score);
  });

  it("maps scores to rating labels", () => {
    expect(ratingFor(100).label).toBe("Perfect Nutrition");
    expect(ratingFor(90).label).toBe("Excellent");
    expect(ratingFor(70).label).toBe("Good");
    expect(ratingFor(10).label).toBe("Poor Nutrition");
  });
});
