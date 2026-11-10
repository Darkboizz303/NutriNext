import { describe, it, expect } from "vitest";
import { estimateFibre } from "../lib/fibre.ts";

describe("fibre estimate", () => {
  it("counts more fibre for dal, vegetables and fruit than for rice or sweets", () => {
    expect(estimateFibre("Toor Dal", 28)).toBeGreaterThan(estimateFibre("Plain Rice", 45));
    expect(estimateFibre("Apple", 25)).toBeGreaterThan(estimateFibre("Jalebi", 75));
  });

  it("never returns a negative amount", () => {
    expect(estimateFibre("Water", -5)).toBe(0);
  });

  it("a normal vegetarian day lands near the 25 g goal", () => {
    const day =
      estimateFibre("Poha", 42) + estimateFibre("Toor Dal", 28) * 2 + estimateFibre("Chapati (Whole Wheat)", 22) * 3 +
      estimateFibre("Mixed Vegetable Sabzi", 15) * 2 + estimateFibre("Apple", 25) * 2 + estimateFibre("Plain Rice", 45);
    expect(day).toBeGreaterThanOrEqual(15);
    expect(day).toBeLessThanOrEqual(35);
  });
});
