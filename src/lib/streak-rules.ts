// When does a day count toward the streak? Pure functions (no React) so they can be tested.

/** Days before this date keep the old, forgiving rule (any logged day counts), so nobody's streak resets by surprise. */
export const STRICT_STREAK_START = "2026-11-12";

/**
 * How far from the daily goals a day may be and still count.
 * Calories is the main check; the others only stop very lopsided days.
 */
export const STREAK_LIMITS = {
  caloriesUnder: 300, // up to 300 kcal below the goal
  caloriesOver: 200, // up to 200 kcal above the goal (going over hurts more than going under)
  proteinUnder: 10, // at most 10 g short of the protein goal; more protein is always fine
  carbsOff: 60, // within 60 g either way
  fatOff: 20, // within 20 g either way
} as const;

export type Totals = { calories: number; protein: number; carbs: number; fat: number };

/** What is still off on this day. An empty list means the day counts. */
export function goalHints(tot: Totals | undefined, targets: Totals): string[] {
  const t = tot ?? { calories: 0, protein: 0, carbs: 0, fat: 0 };
  const L = STREAK_LIMITS;
  const hints: string[] = [];

  const cal = t.calories - targets.calories;
  if (cal < -L.caloriesUnder) hints.push(`${Math.ceil(-cal - L.caloriesUnder)} more kcal`);
  else if (cal > L.caloriesOver) hints.push(`${Math.ceil(cal - L.caloriesOver)} kcal too many`);

  const protein = t.protein - targets.protein;
  if (protein < -L.proteinUnder) hints.push(`${Math.ceil(-protein - L.proteinUnder)} g more protein`);

  const carbs = t.carbs - targets.carbs;
  if (carbs < -L.carbsOff) hints.push(`${Math.ceil(-carbs - L.carbsOff)} g more carbs`);
  else if (carbs > L.carbsOff) hints.push(`${Math.ceil(carbs - L.carbsOff)} g too many carbs`);

  const fat = t.fat - targets.fat;
  if (fat < -L.fatOff) hints.push(`${Math.ceil(-fat - L.fatOff)} g more fat`);
  else if (fat > L.fatOff) hints.push(`${Math.ceil(fat - L.fatOff)} g too much fat`);

  return hints;
}

/** True when the day's totals are close enough to the goals. */
export function meetsGoal(tot: Totals | undefined, targets: Totals): boolean {
  return goalHints(tot, targets).length === 0;
}
