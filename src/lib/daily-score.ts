import { computeScore } from "@/lib/score";
import { estimateFibre } from "@/lib/fibre";

type AppLike = {
  todayLogs: { food: { id: string; name: string; carbs: number } }[];
  totals: { calories: number; protein: number; carbs: number; fat: number };
  calorieTarget: number;
  proteinTarget: number;
  carbsTarget: number;
  fatTarget: number;
  water: number;
  waterTarget: number;
};

const MICRO_RICH =
  /palak|methi|moong|guava|orange|mosambi|curd|yogurt|milk|paneer|egg|salmon|tuna|spinach|beetroot|drumstick|pomegranate|kiwi/i;

/** Today's Daily Nutrition Score (0–100) — same formula as the dashboard ring. */
export function dailyScoreTotal(app: AppLike): number {
  // Estimated (the food list has no fibre column): high-fibre foods count 15% of their carbs, others 3%.
  const fiberConsumed = app.todayLogs.reduce((s, l) => s + estimateFibre(l.food.name, l.food.carbs) * ((l as { quantity?: number }).quantity ?? 1), 0);
  const microRich = new Set(
    app.todayLogs.filter((l) => MICRO_RICH.test(l.food.name)).map((l) => l.food.id),
  ).size;
  return computeScore({
    calories: { consumed: app.totals.calories, required: app.calorieTarget },
    protein: { consumed: app.totals.protein, required: app.proteinTarget },
    carbs: { consumed: app.totals.carbs, required: app.carbsTarget },
    fat: { consumed: app.totals.fat, required: app.fatTarget },
    fiber: { consumed: fiberConsumed, required: 25 },
    water: { consumed: app.water, required: app.waterTarget },
    micronutrients: { consumed: microRich, required: 3 },
  }).total;
}
