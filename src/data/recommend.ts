import { foodsForDiet, isHealthyPick, todaySeed, type FoodItem } from "@/data/foods";
import { judgeFood, type ConditionId } from "@/data/conditions";

type Diet = "Vegetarian" | "Non Vegetarian" | "Vegan" | "Eggetarian";
type Goal = "Maintain Weight" | "Lose Weight" | "Gain Weight";
type Macros = { calories: number; protein: number; carbs: number; fat: number };

export type RecommendationPick = { id: string; reason: string; score: number };

const KINDS: [string, RegExp][] = [
  ["moong", /moong/i], ["dal", /\bdal\b|lentil|rajma|chana|chole|sambar/i], ["curd", /curd|yogurt|dahi|raita|lassi|buttermilk|chaas/i],
  ["paneer", /paneer/i], ["chicken", /chicken/i], ["fish", /fish|salmon|tuna|prawn/i], ["egg", /egg|omelette/i],
  ["roti", /roti|chapati|phulka/i], ["rice", /rice|pulao|khichdi/i], ["tea", /chai|\btea\b|coffee/i], ["milk", /\bmilk\b/i], ["oats", /oats|dalia|porridge/i],
  ["fruit", /apple|banana|guava|orange|papaya|kiwi|pomegranate|mosambi|fruit/i], ["nuts", /almond|walnut|cashew|\bnuts?\b/i],
  ["sprouts", /sprout/i], ["soya", /soya|tofu/i],
];
const MICRO_RICH = /palak|methi|moong|guava|orange|mosambi|curd|yogurt|milk|paneer|egg|salmon|tuna|spinach|beetroot|drumstick|pomegranate|kiwi|sprout/i;
const BREAKFAST = /poha|upma|idli|dosa|oats|chilla|milk|egg|omelette|sprout|fruit|banana|curd|tea|coffee|dalia/i;
const MAIN = /dal|roti|chapati|rice|sabzi|curry|paneer|chicken|fish|rajma|chana|khichdi|sambar/i;
const SNACK = /fruit|guava|apple|banana|orange|sprout|chana|makhana|nut|almond|peanut|buttermilk|chaas|curd|roasted/i;

function kindOf(f: FoodItem): string {
  for (const [k, re] of KINDS) if (re.test(f.name)) return k;
  return f.id;
}

function jitter(id: string, seed: number): number {
  let h = seed;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return (h % 1000) / 1000;
}

export function getRecommendationPicks(args: {
  diet: Diet;
  goal: Goal;
  totals: Macros;
  targets: Macros;
  loggedFoodIds: string[];
  hour: number;
  conditions?: ConditionId[];
}): RecommendationPick[] {
  const { diet, goal, totals, targets, loggedFoodIds, hour } = args;
  const conds = args.conditions ?? [];
  const kidney = conds.includes("kidney"); // never push protein for kidney disease
  const left = {
    calories: targets.calories - totals.calories,
    protein: targets.protein - totals.protein,
    carbs: targets.carbs - totals.carbs,
    fat: targets.fat - totals.fat,
  };
  const short = {
    protein: !kidney && left.protein > targets.protein * 0.2,
    carbs: left.carbs > targets.carbs * 0.3,
    calories: left.calories > targets.calories * 0.4,
    fat: left.fat > targets.fat * 0.4,
  };
  if (!short.protein && !short.carbs && !short.calories && !short.fat) return [];

  const logged = new Set(loggedFoodIds);
  const all = foodsForDiet(diet);
  const eatenKinds = new Set(all.filter((f) => logged.has(f.id)).map(kindOf));
  const microEaten = all.some((f) => logged.has(f.id) && MICRO_RICH.test(f.name));
  const seed = todaySeed();
  const moment = hour < 11 ? "breakfast" : hour < 15 ? "lunch" : hour < 19 ? "evening" : "dinner";

  // Weight the nutrients that are actually short.
  const w = {
    protein: kidney ? 0.1 : short.protein ? 3 : 0.5,
    carbs: short.carbs ? 1.5 : 0.3,
    fat: short.fat ? 1.2 : 0.2,
    calories: short.calories ? 1.5 : 0.3,
  };
  const keys = ["protein", "carbs", "fat", "calories"] as const;

  // Don't recommend foods that would blow far past the calories still left (fallback if that leaves too few).
  // Foods that clearly break a selected health condition are never recommended.
  const candidates = all.filter((f) => isHealthyPick(f) && !logged.has(f.id) && !judgeFood(f, conds).blocked);
  const withinCalories = candidates.filter((f) => f.calories <= Math.max(left.calories, 0) + 150);
  const pool = withinCalories.length >= 3 ? withinCalories : candidates;

  const scored = pool
    .map((f) => {
      let s = 0;
      for (const k of keys) {
        const rem = Math.max(left[k], 0);
        const target = Math.max(targets[k], 1);
        const fill = Math.min(f[k], rem) / target;
        const over = Math.max(0, f[k] - rem) / target;
        s += w[k] * fill * 10 - w[k] * over * 6;
      }
      const pDensity = f.protein / Math.max(f.calories, 1) * 100; // g per 100 kcal
      s += kidney ? 0 : pDensity * (goal === "Lose Weight" ? 0.6 : 0.25);
      if (goal === "Lose Weight") s -= Math.max(0, f.calories - 250) / 100;
      if (goal === "Gain Weight") s += f.calories / 200;

      if (moment === "breakfast" && BREAKFAST.test(f.name)) s += 1.5;
      if ((moment === "lunch" || moment === "dinner") && MAIN.test(f.name)) s += 1.5;
      if (moment === "evening") { if (SNACK.test(f.name)) s += 1.5; if (f.calories > 250) s -= 1.5; }
      if (moment === "dinner" && f.calories > 400) s -= 1.5;

      if (/sweet|sugar|jalebi|gulab|halwa|kheer|ladoo|laddu/i.test(f.name)) s -= 3; // keep picks healthy
      if (!microEaten && MICRO_RICH.test(f.name)) s += 1;
      s += judgeFood(f, conds).delta; // e.g. diabetes: favour fibre/protein, avoid heavy carbs
      const kind = kindOf(f);
      if (eatenKinds.has(kind)) s -= 2.5;
      s += jitter(f.id, seed) * 2.5; // rotates the top picks from day to day
      return { f, kind, score: s };
    })
    .sort((a, b) => b.score - a.score);

  const picks: RecommendationPick[] = [];
  const usedKinds = new Set<string>();
  for (const c of scored) {
    if (picks.length >= 5) break;
    if (c.score < 1) break; // nothing useful left to suggest
    if (usedKinds.has(c.kind)) continue;
    usedKinds.add(c.kind);
    picks.push({ id: c.f.id, reason: reasonFor(c.f, left, short), score: Math.round(c.score * 10) / 10 });
  }
  return picks;
}

function reasonFor(f: FoodItem, left: Macros, short: Record<keyof Macros, boolean>): string {
  const r = (n: number) => Math.round(n);
  if (short.protein && f.protein >= 5) return `Adds ${r(f.protein)} g protein — you're ${r(left.protein)} g short today`;
  if (short.carbs && f.carbs >= 10) return `Adds ${r(f.carbs)} g carbs — you're ${r(left.carbs)} g short today`;
  if (short.fat && f.fat >= 3) return `Adds ${r(f.fat)} g fat — you're ${r(left.fat)} g short today`;
  return `Adds ${r(f.calories)} kcal — you have ${r(Math.max(left.calories, 0))} kcal left today`;
}
