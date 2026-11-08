import { describe, it, expect } from "vitest";
import { localDateKey, shiftDateKey } from "../lib/dates.ts";

describe("date helpers", () => {
  it("formats a local date as yyyy-mm-dd", () => {
    expect(localDateKey(new Date(2026, 10, 7))).toBe("2026-11-07");
    expect(localDateKey(new Date(2026, 0, 5))).toBe("2026-01-05");
  });

  it("moves across month and year boundaries", () => {
    expect(shiftDateKey("2026-12-31", 1)).toBe("2027-01-01");
    expect(shiftDateKey("2026-03-01", -1)).toBe("2026-02-28");
    expect(shiftDateKey("2026-11-07", -7)).toBe("2026-10-31");
  });

  it("handles leap years", () => {
    expect(shiftDateKey("2028-03-01", -1)).toBe("2028-02-29");
  });
});
