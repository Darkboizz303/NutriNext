import { describe, it, expect } from "vitest";
import { kgToLb, lbToKg, weightFromKg, weightToKg, formatWeight, weightLabel } from "../lib/units.ts";

describe("weight units", () => {
  it("converts kg and lb", () => {
    expect(Math.round(kgToLb(100) * 10) / 10).toBe(220.5);
    expect(Math.round(lbToKg(220.5) * 10) / 10).toBe(100);
  });
  it("shows the number in the chosen units", () => {
    expect(weightFromKg(65, "Metric")).toBe(65);
    expect(weightFromKg(65, "Imperial")).toBe(143.3);
    expect(weightToKg(65, "Metric")).toBe(65);
    expect(Math.round(weightToKg(143.3, "Imperial") * 10) / 10).toBe(65);
  });
  it("formats with a label", () => {
    expect(formatWeight(65, "Metric")).toBe("65 kg");
    expect(formatWeight(65, "Imperial")).toBe("143.3 lb");
    expect(weightLabel("Imperial")).toBe("lb");
  });
});
