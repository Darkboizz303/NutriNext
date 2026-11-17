// Weight check-ins: storing them and judging whether the person is moving the right way.
// Pure functions (no React), so they can be tested.

import { formatWeight, type Units } from "./units.ts";

export type WeightEntry = { date: string; weight: number }; // date = yyyy-mm-dd, weight in kg
export type WeightGoal = "Maintain Weight" | "Lose Weight" | "Gain Weight";

export type ProgressStatus = "growing" | "not-enough-data" | "on-track" | "too-slow" | "too-fast" | "wrong-direction";
export type Progress = { status: ProgressStatus; weeklyChange: number | null; message: string };

const MAX_ENTRIES = 730; // about two years of weekly check-ins is plenty

const dayNumber = (date: string) => {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d) / 86_400_000;
};

export const daysBetween = (from: string, to: string) => Math.round(dayNumber(to) - dayNumber(from));

/** Adds a weight for a day (replacing that day's entry), keeping the list sorted by date. */
export function upsertWeight(log: WeightEntry[], date: string, weight: number): WeightEntry[] {
  const rest = log.filter((e) => e.date !== date);
  return [...rest, { date, weight }].sort((a, b) => (a.date < b.date ? -1 : 1)).slice(-MAX_ENTRIES);
}

/** First and latest weight. */
export function changeSinceStart(log: WeightEntry[]): { start: number; latest: number; diff: number } | null {
  if (log.length === 0) return null;
  const start = log[0].weight;
  const latest = log[log.length - 1].weight;
  return { start, latest, diff: Math.round((latest - start) * 10) / 10 };
}

/**
 * Average change in kg per week over the last `windowDays` days (straight-line fit through the check-ins).
 * Returns null until there are two check-ins at least 6 days apart.
 */
export function weeklyChange(log: WeightEntry[], today: string, windowDays = 28): number | null {
  const recent = log.filter((e) => {
    const age = daysBetween(e.date, today);
    return age >= 0 && age <= windowDays;
  });
  if (recent.length < 2) return null;
  const xs = recent.map((e) => dayNumber(e.date));
  const span = Math.max(...xs) - Math.min(...xs);
  if (span < 6) return null;
  const n = recent.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = recent.reduce((a, e) => a + e.weight, 0) / n;
  let num = 0;
  let den = 0;
  recent.forEach((e, i) => {
    num += (xs[i] - mx) * (e.weight - my);
    den += (xs[i] - mx) ** 2;
  });
  return den === 0 ? null : Math.round((num / den) * 7 * 100) / 100;
}

/** Days since the last check-in (null if there has never been one). */
export function daysSinceLast(log: WeightEntry[], today: string): number | null {
  if (log.length === 0) return null;
  return daysBetween(log[log.length - 1].date, today);
}

/** Is the person moving the right way for their goal? */
export function assessProgress(args: { goal: WeightGoal; age: number; log: WeightEntry[]; today: string; units: Units }): Progress {
  const { goal, age, log, today, units } = args;
  const f = (kg: number) => formatWeight(kg, units);

  if (age < 18) {
    return {
      status: "growing",
      weeklyChange: weeklyChange(log, today),
      message: "While you are growing, your weight changes naturally. A doctor can tell you if it is healthy for your age.",
    };
  }

  const r = weeklyChange(log, today);
  if (r === null) {
    return {
      status: "not-enough-data",
      weeklyChange: null,
      message: "Log your weight about once a week. After a week or so we will show whether you are on track.",
    };
  }
  const a = Math.abs(r);

  if (goal === "Lose Weight") {
    if (r < -1) return { status: "too-fast", weeklyChange: r, message: `You are losing about ${f(a)} a week. That is faster than is safe for most people (over ${f(1)}). Make sure you eat enough.` };
    if (r <= -0.2) return { status: "on-track", weeklyChange: r, message: `On track: you are losing about ${f(a)} a week.` };
    if (r <= 0.1) return { status: "too-slow", weeklyChange: r, message: "Your weight is hardly changing. Check your portion sizes and cooking oil, and try to log every meal." };
    return { status: "wrong-direction", weeklyChange: r, message: `Your weight is going up by about ${f(a)} a week. Check portions, snacks and sweet drinks.` };
  }
  if (goal === "Gain Weight") {
    if (r > 0.6) return { status: "too-fast", weeklyChange: r, message: `You are gaining about ${f(a)} a week, which is faster than ideal (over ${f(0.5)}). More of it may be fat than muscle.` };
    if (r >= 0.1) return { status: "on-track", weeklyChange: r, message: `On track: you are gaining about ${f(a)} a week.` };
    if (r >= -0.1) return { status: "too-slow", weeklyChange: r, message: "Your weight is hardly changing. Try adding a nutritious snack such as peanuts, milk or a banana." };
    return { status: "wrong-direction", weeklyChange: r, message: `Your weight is going down by about ${f(a)} a week. Try to eat all of your daily calories.` };
  }
  if (a <= 0.3) return { status: "on-track", weeklyChange: r, message: "Steady: your weight is staying about the same." };
  return {
    status: "wrong-direction",
    weeklyChange: r,
    message: `Your weight is ${r > 0 ? "going up" : "going down"} by about ${f(a)} a week, but your goal is to stay the same.`,
  };
}
