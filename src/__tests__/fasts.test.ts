import { describe, it, expect } from "vitest";
import { canLogDuringFast, MAX_CONSECUTIVE_FASTS } from "../data/fasts.ts";

describe("fasting rules", () => {
  it("allows at most 2 fasting days in a row", () => {
    expect(MAX_CONSECUTIVE_FASTS).toBe(2);
  });

  it("only allows upwas foods and custom foods in phalahar", () => {
    expect(canLogDuringFast("phalahar", "banana")).toBe(true);
    expect(canLogDuringFast("phalahar", "custom-abc123")).toBe(true);
    expect(canLogDuringFast("phalahar", "chapati")).toBe(false);
  });

  it("blocks all food in the other modes", () => {
    for (const mode of ["water", "nirjala", "intermittent"] as const) {
      expect(canLogDuringFast(mode, "banana")).toBe(false);
    }
  });
});
