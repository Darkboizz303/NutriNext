import { describe, it, expect } from "vitest";
import { buildCandidates, validateAiPicks, builtInReason, numbersAreFromFacts, addFact } from "../lib/ai-picks.ts";
import { FOODS } from "../data/foods.ts";

const gaps = { calories: 800, protein: 40, carbs: 90, fat: 20 };
const pool = buildCandidates({ diet: "Vegetarian", conditions: [], loggedIds: [], caloriesLeft: 800 });
const a = pool[0], b = pool[1], c = pool[2], d = pool[3];

describe("AI food picks: what the AI may choose from", () => {
  it("vegetarians never get meat or fish", () => {
    expect(pool.every((f) => f.category === "veg" || f.category === "egg")).toBe(true);
  });
  it("foods already eaten are removed", () => {
    const withLogged = buildCandidates({ diet: "Vegetarian", conditions: [], loggedIds: [a.id], caloriesLeft: 800 });
    expect(withLogged.some((f) => f.id === a.id)).toBe(false);
  });
  it("foods that break a health condition are removed", () => {
    const diabetic = buildCandidates({ diet: "Vegetarian", conditions: ["diabetes"], loggedIds: [], caloriesLeft: 800 });
    expect(diabetic.some((f) => /gulab jamun|jalebi/i.test(f.name))).toBe(false);
  });
  it("foods far above the calories left are removed", () => {
    const small = buildCandidates({ diet: "Vegetarian", conditions: [], loggedIds: [], caloriesLeft: 200 });
    expect(small.every((f) => f.calories <= 350)).toBe(true);
  });
  it("is never empty for a normal user", () => {
    expect(pool.length).toBeGreaterThanOrEqual(10);
    expect(FOODS.length).toBeGreaterThan(pool.length);
  });
});

describe("AI food picks: checking the AI's answer", () => {
  it("keeps valid picks and their safe reasons", () => {
    const reason = `Adds ${Math.round(a.protein)} g protein for you`;
    const out = validateAiPicks({ picks: [{ id: a.id, reason }, { id: b.id, reason: "Light and filling" }] }, pool, gaps);
    expect(out.length).toBe(2);
    expect(out[0].reason).toBe(reason);
  });
  it("drops invented foods and foods outside the allowed list", () => {
    const nonVeg = FOODS.find((f) => f.category === "nonveg")!;
    const out = validateAiPicks({ picks: [{ id: "made-up-dish", reason: "x" }, { id: nonVeg.id, reason: "x" }, { id: a.id, reason: "ok" }] }, pool, gaps);
    expect(out.map((p) => p.id)).toEqual([a.id]);
  });
  it("drops duplicates and keeps at most 5", () => {
    const many = [a, b, c, d, pool[4], pool[5], pool[6]].map((f) => ({ id: f.id, reason: "ok" }));
    expect(validateAiPicks({ picks: [{ id: a.id, reason: "ok" }, ...many] }, pool, gaps).length).toBe(5);
  });
  it("replaces a reason that contains an invented number", () => {
    const out = validateAiPicks({ picks: [{ id: a.id, reason: "Gives you 999 grams of protein" }] }, pool, gaps);
    expect(out[0].reason).toBe(builtInReason(a, gaps));
  });
  it("replaces a reason that is too long", () => {
    const long = "this is a very long reason that keeps going and going well past the limit of words we allow here";
    expect(validateAiPicks({ picks: [{ id: a.id, reason: long }] }, pool, gaps)[0].reason).toBe(builtInReason(a, gaps));
  });
  it("returns nothing for garbage", () => {
    expect(validateAiPicks(null, pool, gaps)).toEqual([]);
    expect(validateAiPicks({ picks: "nope" }, pool, gaps)).toEqual([]);
    expect(validateAiPicks("text", pool, gaps)).toEqual([]);
  });
  it("number check accepts rounded facts only", () => {
    const facts = new Set<string>();
    addFact(facts, 12.5);
    expect(numbersAreFromFacts("Adds 12.5 g", facts)).toBe(true);
    expect(numbersAreFromFacts("Adds 13 g", facts)).toBe(true);
    expect(numbersAreFromFacts("Adds 40 g", facts)).toBe(false);
  });
});
