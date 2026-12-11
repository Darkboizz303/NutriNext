import { describe, it, expect } from "vitest";
import {
  streakPointsForDay,
  dailyScorePointsBreakdown,
  evaluateRank1Change,
  SHOP_ITEMS,
} from "../lib/nutri-points.ts";

describe("Nutri Points: daily streak rewards", () => {
  it("gives 0 for no streak", () => {
    expect(streakPointsForDay(0)).toBe(0);
  });

  it("adds +10 per day from Day 1 (50) through Day 7 (110)", () => {
    expect(streakPointsForDay(1)).toBe(50);
    expect(streakPointsForDay(2)).toBe(60);
    expect(streakPointsForDay(3)).toBe(70);
    expect(streakPointsForDay(7)).toBe(110);
  });

  it("adds +15 per day in week 2 (days 8..14), then +20 in week 3, +25 in week 4", () => {
    expect(streakPointsForDay(8)).toBe(125);
    expect(streakPointsForDay(14)).toBe(215);
    expect(streakPointsForDay(15)).toBe(235);
    expect(streakPointsForDay(21)).toBe(355);
    expect(streakPointsForDay(22)).toBe(380);
  });
});

describe("Nutri Points: daily score rewards", () => {
  it("awards 5 for logging a meal, plus non-stacking tier bonuses", () => {
    expect(dailyScorePointsBreakdown(false, 0).total).toBe(0);
    expect(dailyScorePointsBreakdown(true, 55).total).toBe(5);
    expect(dailyScorePointsBreakdown(true, 70).total).toBe(15);
    expect(dailyScorePointsBreakdown(true, 80).total).toBe(15);
    expect(dailyScorePointsBreakdown(true, 81).total).toBe(20);
    expect(dailyScorePointsBreakdown(true, 89).total).toBe(20);
    expect(dailyScorePointsBreakdown(true, 90).total).toBe(25);
    expect(dailyScorePointsBreakdown(true, 100).total).toBe(25);
  });
});

describe("Nutri Points: leaderboard #1 reward", () => {
  it("awards 100 once per #1 stint and only re-awards after dropping below #1", () => {
    const first = evaluateRank1Change({ score: false, streak: false }, { score: true, streak: false });
    expect(first.awarded).toBe(100);
    expect(first.next).toEqual({ score: true, streak: false });

    const stay = evaluateRank1Change(first.next, { score: true, streak: false });
    expect(stay.awarded).toBe(0);

    const dropped = evaluateRank1Change(stay.next, { score: false, streak: false });
    expect(dropped.awarded).toBe(0);
    expect(dropped.next).toEqual({ score: false, streak: false });

    const reclaimed = evaluateRank1Change(dropped.next, { score: true, streak: false });
    expect(reclaimed.awarded).toBe(100);
  });
});

describe("Shop catalog prices", () => {
  it("has the exact 5 shop items and prices", () => {
    expect(SHOP_ITEMS.map((i) => [i.id, i.price])).toEqual([
      ["silver-badge", 500],
      ["gold-badge", 1000],
      ["platinum-badge", 2000],
      ["diamond-badge", 5000],
      ["streak-saver", 1000],
    ]);
  });
});
