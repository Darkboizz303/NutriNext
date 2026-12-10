// Shared (browser + server) logic for the photo meal feature. Pure functions only, so it is easy to test.

// ---------- Saved-food identity ----------

export type PhotoFoodIdentity = {
  name: string;
  serving: string;
  calories: number;
};

const normalize = (value: string) => value.trim().normalize("NFKC").replace(/\s+/g, " ").toLowerCase();

/** Stable identity for reusing an already-saved scanned food. */
export function photoFoodKey(food: PhotoFoodIdentity): string {
  return JSON.stringify([normalize(food.name), normalize(food.serving), Math.round(food.calories * 10) / 10]);
}

/**
 * Finds a food the user already saved that is the same as a scanned one: same name and portion,
 * and calories within about 10% (AI estimates vary a little from photo to photo).
 * This stops the food list from filling up with near-identical copies of the same dish.
 */
export function findSavedFood<T extends PhotoFoodIdentity>(saved: readonly T[], item: PhotoFoodIdentity): T | undefined {
  const key = photoFoodKey(item);
  const exact = saved.find((f) => photoFoodKey(f) === key);
  if (exact) return exact;
  const name = normalize(item.name);
  const serving = normalize(item.serving);
  const tolerance = Math.max(10, item.calories * 0.1);
  return saved.find((f) => normalize(f.name) === name && normalize(f.serving) === serving && Math.abs(f.calories - item.calories) <= tolerance);
}

/** Merges identical items from one photo (e.g. two rotis) into one entry with a quantity. */
export function groupScannedItems<T extends PhotoFoodIdentity>(items: readonly T[]): { item: T; quantity: number }[] {
  const groups = new Map<string, { item: T; quantity: number }>();
  for (const item of items) {
    const key = photoFoodKey(item);
    const g = groups.get(key);
    if (g) g.quantity += 1;
    else groups.set(key, { item, quantity: 1 });
  }
  return [...groups.values()];
}

// ---------- Scanned item model & portions ----------

/** What kind of portion a food is measured in. Decides which portion choices the user sees. */
export const PHOTO_UNITS = ["piece", "slice", "bowl", "katori", "plate", "cup", "glass", "spoon", "serving"] as const;
export type PhotoUnit = (typeof PHOTO_UNITS)[number];

export const PHOTO_CONFIDENCE = ["high", "medium", "low"] as const;
export type PhotoConfidence = (typeof PHOTO_CONFIDENCE)[number];

export type Nutrition = { calories: number; protein: number; carbs: number; fat: number };

export type PhotoFoodItem = {
  name: string;
  emoji: string;
  /** What the AI saw: ingredients, cooking method, sauces, toppings. */
  description: string;
  unit: PhotoUnit;
  /** Singular word for one portion unit, e.g. "burger", "roti", "bowl". */
  unitName: string;
  /** How many units the AI saw in the photo (0.25 steps). */
  quantity: number;
  /** Weight (or volume in ml, when isLiquid) of ONE unit. */
  gramsPerUnit: number;
  isLiquid: boolean;
  /** Nutrition for ONE unit. */
  perUnit: Nutrition;
  confidence: PhotoConfidence;
};

/** Common portion choices for each kind of unit. The amount the AI saw is always added to the list. */
export const PORTION_STEPS: Record<PhotoUnit, number[]> = {
  piece: [1, 2, 3, 4, 5, 6],
  slice: [1, 2, 3, 4],
  bowl: [0.5, 1, 1.5, 2, 3],
  katori: [0.5, 1, 1.5, 2, 3],
  plate: [0.5, 1, 1.5, 2],
  cup: [0.5, 1, 1.5, 2],
  glass: [0.5, 1, 1.5, 2],
  spoon: [1, 2, 3, 4],
  serving: [0.5, 1, 1.5, 2],
};

export function portionOptions(unit: PhotoUnit, aiQuantity: number): number[] {
  const set = new Set(PORTION_STEPS[unit] ?? PORTION_STEPS.serving);
  if (aiQuantity > 0) set.add(Math.round(aiQuantity * 4) / 4);
  return [...set].sort((a, b) => a - b);
}

/** 0.5 -> "½", 1.5 -> "1½", 2 -> "2". */
export function formatQty(q: number): string {
  const quarters = Math.round(Math.max(0, q) * 4);
  const whole = Math.floor(quarters / 4);
  const frac = quarters % 4;
  const sym = ["", "¼", "½", "¾"][frac];
  if (whole === 0) return sym || "0";
  return `${whole}${sym}`;
}

/** "burger" -> "burgers" (only when more than one). */
export function pluralize(word: string, qty: number): string {
  if (qty <= 1) return word;
  if (/(s|x|z|ch|sh)$/i.test(word)) return `${word}es`;
  if (/[^aeiou]y$/i.test(word)) return `${word.slice(0, -1)}ies`;
  return `${word}s`;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Nutrition for `qty` units of the item. */
export function itemTotals(item: Pick<PhotoFoodItem, "perUnit">, qty: number): Nutrition {
  const p = item.perUnit;
  return {
    calories: Math.round(p.calories * qty),
    protein: round1(p.protein * qty),
    carbs: round1(p.carbs * qty),
    fat: round1(p.fat * qty),
  };
}

/** English serving text saved with the food, e.g. "1½ bowls (~225 g)". */
export function servingText(item: Pick<PhotoFoodItem, "unitName" | "gramsPerUnit" | "isLiquid">, qty: number): string {
  let text = `${formatQty(qty)} ${pluralize(item.unitName, qty)}`;
  if (item.gramsPerUnit > 0) {
    const total = item.gramsPerUnit * qty;
    const shown = total >= 20 ? Math.round(total / 5) * 5 : Math.round(total);
    text += ` (~${shown} ${item.isLiquid ? "ml" : "g"})`;
  }
  return text;
}

// ---------- Messages (English). Hindi versions live in photo-i18n.ts, keyed by these exact strings. ----------

export const PHOTO_REASONS = {
  noKey: "Photo scanning isn't set up yet (missing GEMINI_API_KEY).",
  providerLimit: "Too many requests right now — please try again in a minute.",
  keyRejected: "Photo scanning isn't available right now (the API key was rejected).",
  badPhoto: "That photo couldn't be processed. Try a different one.",
  blocked: "That photo couldn't be analysed. Try a different one.",
  unreadable: "We couldn't read that photo. Try a clearer one.",
  tooComplex: "That photo has too much in it to read in one go. Try a closer photo of fewer items.",
  badAnswer: "Couldn't read the AI's answer. Please try another photo.",
  noFood: "We couldn't spot any food in that photo. Try a clearer, closer picture.",
  network: "Photo scanning failed. Check your connection and try again.",
  noModel: "No AI model is available for this API key right now. Set GEMINI_MODEL to a model your key can use.",
  busy: "The AI service is busy right now. Please try again in a moment.",
  burst: "Too many scans in a short time — please wait a few minutes and try again.",
  dailyAnon: "You've used today's free photo scans. Sign in to get more, or try again tomorrow.",
  dailyUser: "You've reached today's photo scan limit. Please try again tomorrow.",
  dailyGlobal: "Photo scanning is very busy today. Please try again tomorrow.",
} as const;
