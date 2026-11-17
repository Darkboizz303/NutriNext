import { describe, it, expect } from "vitest";
import { upsertWeight, changeSinceStart, weeklyChange, daysSinceLast, assessProgress, daysBetween, type WeightEntry } from "../lib/weight-progress.ts";

const TODAY = "2026-11-30";
const day = (back: number) => {
  const d = new Date(Date.UTC(2026, 10, 30) - back * 86_400_000);
  return d.toISOString().slice(0, 10);
};
// one check-in a week, weights given from oldest to newest
const weekly = (...weights: number[]): WeightEntry[] =>
  weights.map((w, i) => ({ date: day((weights.length - 1 - i) * 7), weight: w }));
const check = (goal: "Lose Weight" | "Gain Weight" | "Maintain Weight", log: WeightEntry[], age = 30) =>
  assessProgress({ goal, age, log, today: TODAY, units: "Metric" });

describe("weight log", () => {
  it("replaces the same day and keeps the list sorted", () => {
    let log = upsertWeight([], "2026-11-10", 70);
    log = upsertWeight(log, "2026-11-03", 71);
    log = upsertWeight(log, "2026-11-10", 69.5);
    expect(log).toEqual([{ date: "2026-11-03", weight: 71 }, { date: "2026-11-10", weight: 69.5 }]);
  });
  it("tells the change since the start", () => {
    expect(changeSinceStart(weekly(70, 69, 68))).toEqual({ start: 70, latest: 68, diff: -2 });
    expect(changeSinceStart([])).toBe(null);
  });
  it("counts days", () => {
    expect(daysBetween("2026-11-23", TODAY)).toBe(7);
    expect(daysSinceLast(weekly(70, 69), TODAY)).toBe(0);
    expect(daysSinceLast([], TODAY)).toBe(null);
  });
});

describe("weekly change", () => {
  it("needs two check-ins a week apart", () => {
    expect(weeklyChange(weekly(70), TODAY)).toBe(null);
    expect(weeklyChange([{ date: day(3), weight: 70 }, { date: day(0), weight: 69 }], TODAY)).toBe(null);
  });
  it("measures a steady loss", () => {
    expect(weeklyChange(weekly(72, 71.5, 71, 70.5), TODAY)).toBe(-0.5);
  });
  it("ignores check-ins older than 4 weeks", () => {
    const log = [{ date: day(60), weight: 90 }, ...weekly(70, 70, 70)];
    expect(weeklyChange(log, TODAY)).toBe(0);
  });
});

describe("is the person on track?", () => {
  it("losing: on track at 0.5 kg a week", () => {
    expect(check("Lose Weight", weekly(72, 71.5, 71, 70.5)).status).toBe("on-track");
  });
  it("losing: too slow when flat, wrong way when rising, too fast when over 1 kg", () => {
    expect(check("Lose Weight", weekly(70, 70, 70)).status).toBe("too-slow");
    expect(check("Lose Weight", weekly(70, 70.5, 71)).status).toBe("wrong-direction");
    expect(check("Lose Weight", weekly(74, 72.5, 71)).status).toBe("too-fast");
  });
  it("gaining: on track at 0.3 kg a week", () => {
    expect(check("Gain Weight", weekly(50, 50.3, 50.6, 50.9)).status).toBe("on-track");
    expect(check("Gain Weight", weekly(50, 50, 50)).status).toBe("too-slow");
    expect(check("Gain Weight", weekly(50, 49.5, 49)).status).toBe("wrong-direction");
    expect(check("Gain Weight", weekly(50, 51, 52)).status).toBe("too-fast");
  });
  it("maintaining: steady is on track, drifting is not", () => {
    expect(check("Maintain Weight", weekly(65, 65.1, 65)).status).toBe("on-track");
    expect(check("Maintain Weight", weekly(65, 66, 67)).status).toBe("wrong-direction");
  });
  it("not enough data yet", () => {
    expect(check("Lose Weight", weekly(70)).status).toBe("not-enough-data");
  });
  it("under 18: never judged as on or off track", () => {
    expect(check("Lose Weight", weekly(50, 50.5, 51), 14).status).toBe("growing");
  });
  it("uses the chosen units in the message", () => {
    const msg = assessProgress({ goal: "Lose Weight", age: 30, log: weekly(72, 71.5, 71, 70.5), today: TODAY, units: "Imperial" }).message;
    expect(msg.includes("lb")).toBe(true);
  });
});
