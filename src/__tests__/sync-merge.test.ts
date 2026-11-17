import { describe, it, expect } from "vitest";
import { mergeSnapshots, toMillis } from "../lib/sync-merge.ts";

const log = (id: string, loggedAt: number) => ({ id, foodId: "banana", meal: "Lunch", date: "2026-11-09", time: "12:00", loggedAt, quantity: 1 });

describe("cloud sync merge", () => {
  it("keeps meals logged on both devices", () => {
    const phone = { logs: [log("a", 1), log("b", 3)] };
    const laptop = { logs: [log("a", 1), log("c", 2)] };
    const merged = mergeSnapshots(phone, laptop);
    expect((merged.logs as any[]).map((l) => l.id)).toEqual(["a", "c", "b"]);
  });

  it("keeps custom foods, fasts, cheat days and pantry from both sides", () => {
    const merged = mergeSnapshots(
      { customFoods: [{ id: "custom-1" }], fasts: [{ date: "2026-11-01", mode: "water" }], cheatDates: ["2026-11-03"], pantry: ["rice"] },
      { customFoods: [{ id: "custom-2" }], fasts: [{ date: "2026-11-02", mode: "water" }], cheatDates: ["2026-11-01"], pantry: ["rice", "dal"] },
    );
    expect((merged.customFoods as any[]).length).toBe(2);
    expect((merged.fasts as any[]).length).toBe(2);
    expect(merged.cheatDates).toEqual(["2026-11-01", "2026-11-03"]);
    expect(merged.pantry).toEqual(["rice", "dal"]);
  });

  it("keeps weight check-ins from both devices and follows the newest weight", () => {
    const merged = mergeSnapshots(
      { user: { name: "A", weight: 70 }, weightLog: [{ date: "2026-11-02", weight: 70 }] },
      { user: { name: "A", weight: 71 }, weightLog: [{ date: "2026-11-01", weight: 71 }, { date: "2026-11-09", weight: 69.5 }] },
    );
    expect((merged.weightLog as any[]).map((e) => e.date)).toEqual(["2026-11-01", "2026-11-02", "2026-11-09"]);
    expect((merged.user as any).weight).toBe(69.5);
  });

  it("keeps this device's single values", () => {
    const merged = mergeSnapshots({ diet: "Vegan", user: { name: "A" } }, { diet: "Vegetarian", user: { name: "B" } });
    expect(merged.diet).toBe("Vegan");
    expect((merged.user as any).name).toBe("A");
  });

  it("merges water by day", () => {
    expect(mergeSnapshots({ water: 3, waterDate: "2026-11-09" }, { water: 5, waterDate: "2026-11-09" }).water).toBe(5);
    expect(mergeSnapshots({ water: 3, waterDate: "2026-11-08" }, { water: 1, waterDate: "2026-11-09" }).water).toBe(1);
    expect(mergeSnapshots({ water: 4, waterDate: "2026-11-09" }, { water: 9, waterDate: "2026-11-08" }).water).toBe(4);
  });

  it("copes with missing lists", () => {
    const merged = mergeSnapshots({}, {});
    expect(merged.logs).toEqual([]);
  });

  it("turns date text into milliseconds", () => {
    expect(toMillis("2026-11-09T10:00:00.000Z")).toBe(Date.parse("2026-11-09T10:00:00.000Z"));
    expect(toMillis("2026-11-09T10:00:00+00:00")).toBe(toMillis("2026-11-09T10:00:00.000Z"));
    expect(toMillis(null)).toBe(0);
  });
});
