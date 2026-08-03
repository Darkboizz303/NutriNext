import { computeScore } from "@/lib/score";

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
  const fiberConsumed = app.todayLogs.reduce((s, l) => s + l.food.carbs * 0.1, 0);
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
