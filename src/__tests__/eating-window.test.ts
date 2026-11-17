import { describe, it, expect } from "vitest";
import { isInsideWindow, isValidWindow, windowStatus, formatHM, toMinutes, windowHours, WINDOW_PRESETS } from "../lib/eating-window.ts";

const at = (h: number, m = 0) => new Date(2026, 10, 20, h, m);
const w = { start: "12:00", end: "20:00" };

describe("eating window", () => {
  it("is open inside and closed outside", () => {
    expect(isInsideWindow(at(12), w)).toBe(true);
    expect(isInsideWindow(at(19, 59), w)).toBe(true);
    expect(isInsideWindow(at(20), w)).toBe(false);
    expect(isInsideWindow(at(11, 59), w)).toBe(false);
    expect(isInsideWindow(at(3), w)).toBe(false);
  });
  it("handles a window that runs past midnight", () => {
    const night = { start: "18:00", end: "02:00" };
    expect(isInsideWindow(at(23), night)).toBe(true);
    expect(isInsideWindow(at(1), night)).toBe(true);
    expect(isInsideWindow(at(10), night)).toBe(false);
  });
  it("checks that a window makes sense", () => {
    expect(isValidWindow(w)).toBe(true);
    expect(isValidWindow({ start: "12:00", end: "12:00" })).toBe(false);
    expect(isValidWindow({ start: "25:00", end: "12:00" })).toBe(false);
    expect(isValidWindow(null)).toBe(false);
    expect(WINDOW_PRESETS.every((p) => isValidWindow(p))).toBe(true);
  });
  it("a broken window never blocks food", () => {
    expect(isInsideWindow(at(3), { start: "oops", end: "20:00" })).toBe(true);
  });
  it("formats times", () => {
    expect(formatHM("12:00")).toBe("12:00 pm");
    expect(formatHM("08:30")).toBe("8:30 am");
    expect(formatHM("00:15")).toBe("12:15 am");
    expect(toMinutes("07:05")).toBe(425);
    expect(windowHours(w)).toBe(8);
    expect(windowHours({ start: "18:00", end: "02:00" })).toBe(8);
  });
  it("says what is happening", () => {
    expect(windowStatus(at(14), w).text).toBe("Eating window open until 8:00 pm");
    expect(windowStatus(at(9), w).text).toBe("Fasting window · eating opens at 12:00 pm");
    expect(windowStatus(at(22), w).text).toBe("Fasting window · eating opens tomorrow at 12:00 pm");
  });
});
