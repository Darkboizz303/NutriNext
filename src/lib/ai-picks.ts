// Pure helpers for AI food recommendations (no server or React imports, so they can be tested).
// The AI chooses WHICH foods to suggest; this file decides which foods it is allowed to choose from
// and checks everything it sends back.

import { foodsForDiet, isHealthyPick, type FoodItem } from "../data/foods.ts";
import { judgeFood, type ConditionId } from "../data/conditions.ts";

export type Diet = "Vegetarian" | "Non Vegetarian" | "Vegan" | "Eggetarian";
export type Gaps = { calories: number; protein: number; carbs: number; fat: number };
export type AiPick = { id: string; reason: string };

/**
 * The foods the AI may pick from. Safety rules stay in code, so the AI can never suggest
 * a food that breaks the diet or a selected health condition, or something already eaten today.
 */
export function buildCandidates(args: {
  diet: Diet;
  conditions: ConditionId[];
  loggedIds: string[];
  caloriesLeft: number;
}): FoodItem[] {
  const logged = new Set(args.loggedIds);
  let pool = foodsForDiet(args.diet).filter(
    (f) => isHealthyPick(f) && !logged.has(f.id) && !judgeFood(f, args.conditions).blocked,
  );
  // Foods that fit the conditions better (e.g. lighter on carbs for diabetes), if enough remain.
  const gentler = pool.filter((f) => judgeFood(f, args.conditions).delta >= 0);
  if (gentler.length >= 15) pool = gentler;
  // Foods that don't blow far past the calories still left today, if enough remain.
  const fits = pool.filter((f) => f.calories <= Math.max(args.caloriesLeft, 0) + 150);
  if (fits.length >= 10) pool = fits;
  return pool;
}

/** Every way a number may be written in the facts we gave the AI (5, 5.0, 10.5 ...). */
export function addFact(facts: Set<string>, n: number) {
  facts.add(String(n));
  facts.add(String(Math.round(n)));
  facts.add(String(Math.round(n * 10) / 10));
}

/** True if every number in the sentence appears in the facts (and no look-alike digits sneak in). */
export function numbersAreFromFacts(sentence: string, facts: Set<string>): boolean {
  if (/[\u0966-\u096F\u0660-\u0669]/.test(sentence)) return false; // Hindi/Arabic digits can't be verified
  const nums = sentence.match(/\d+(?:\.\d+)?/g) ?? [];
  return nums.every((n) => facts.has(n));
}

/** A plain, always-correct explanation used when the AI's own sentence can't be trusted. */
export function builtInReason(f: FoodItem, gaps: Gaps): string {
  const r = (n: number) => Math.round(n);
  if (gaps.protein > 10 && f.protein >= 5) return `Adds ${r(f.protein)} g protein — you're ${r(gaps.protein)} g short today`;
  if (gaps.carbs > 20 && f.carbs >= 10) return `Adds ${r(f.carbs)} g carbs — you're ${r(gaps.carbs)} g short today`;
  if (gaps.fat > 5 && f.fat >= 3) return `Adds ${r(f.fat)} g fat — you're ${r(gaps.fat)} g short today`;
  return `Adds ${r(f.calories)} kcal — you have ${r(Math.max(gaps.calories, 0))} kcal left today`;
}

/** Keeps only real, allowed, different foods from the AI's answer, and only reasons that are safe to show. */
export function validateAiPicks(raw: unknown, candidates: FoodItem[], gaps: Gaps, max = 5): AiPick[] {
  const list = (raw as { picks?: unknown } | null)?.picks;
  if (!Array.isArray(list)) return [];

  const byId = new Map(candidates.map((f) => [f.id, f]));
  const facts = new Set<string>();
  for (const n of [gaps.protein, gaps.carbs, gaps.fat, gaps.calories]) addFact(facts, n);
  for (const f of candidates) for (const n of [f.calories, f.protein, f.carbs, f.fat]) addFact(facts, n);

  const out: AiPick[] = [];
  const seen = new Set<string>();
  for (const item of list) {
    if (out.length >= max) break;
    const id = (item as { id?: unknown })?.id;
    if (typeof id !== "string" || seen.has(id)) continue;
    const food = byId.get(id);
    if (!food) continue; // invented or not allowed
    seen.add(id);

    const text = (item as { reason?: unknown }).reason;
    const clean = typeof text === "string" ? text.replace(/\s+/g, " ").trim() : "";
    const usable = clean && clean.split(/\s+/).length <= 18 && numbersAreFromFacts(clean, facts);
    out.push({ id, reason: usable ? clean : builtInReason(food, gaps) });
  }
  return out;
}
