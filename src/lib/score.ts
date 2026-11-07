// NutriNext Daily Nutrition Score (0–100)
// Weights: Calories 30, Protein 20, Carbs 15, Fat 15, Fiber 10, Water 5, Micronutrients 5

export type ScoreInputs = {
  calories: { consumed: number; required: number };
  protein: { consumed: number; required: number };
  carbs: { consumed: number; required: number };
  fat: { consumed: number; required: number };
  fiber: { consumed: number; required: number };
  water: { consumed: number; required: number }; // glasses
  micronutrients: { consumed: number; required: number }; // 0..N "rich" items eaten
};

export type ScoreBreakdown = {
  total: number;
  parts: { key: string; score: number; max: number; ratio: number; consumed: number; required: number }[];
  rating: { label: string; emoji: string; color: string };
};

// Standard score: full points within healthy band, gradual penalty above 110%.
function standardScore(weight: number, ratio: number): number {
  if (ratio <= 0) return 0;
  if (ratio < 1.0) return weight * ratio;
  if (ratio <= 1.1) return weight;
  const penalty = 1 - (ratio - 1.1) / 0.4;
  return weight * Math.max(0, penalty);
}

// Water, fiber and micronutrients: more is never penalised — full points once the target is met.
function cappedScore(weight: number, ratio: number): number {
  if (ratio <= 0) return 0;
  return weight * Math.min(1, ratio);
}

// Protein: full points from the target up to 150%, only tapering off for extreme amounts.
function proteinScore(weight: number, ratio: number): number {
  if (ratio <= 0) return 0;
  if (ratio < 1.0) return weight * ratio;
  if (ratio <= 1.5) return weight;
  return weight * Math.max(0, 1 - (ratio - 1.5) / 0.5);
}
// Calories use a special table per the spec.
function caloriesScore(weight: number, ratio: number): number {
  const pct = ratio * 100;
  let f = 0;
  if (pct >= 95 && pct <= 105) f = 1.0;
  else if (pct >= 90 && pct < 95) f = 0.9;
  else if (pct >= 80 && pct < 90) f = 0.75;
  else if (pct > 105 && pct <= 115) f = 0.85;
  else if (pct > 115 && pct <= 125) f = 0.65;
  else if (pct > 125 && pct <= 140) f = 0.4;
  else if (pct < 80) f = Math.max(0, ratio * (0.75 / 0.8)); // proportional below 80%, meeting the 0.75 band at exactly 80% so the score never drops as you eat more
  else f = 0; // > 140%
  return weight * f;
}

export function computeScore(i: ScoreInputs): ScoreBreakdown {
  const safe = (n: number, d: number) => (d > 0 ? n / d : 0);
  const parts = [
    { key: "Calories", max: 30, ratio: safe(i.calories.consumed, i.calories.required), score: 0, consumed: i.calories.consumed, required: i.calories.required },
    { key: "Protein",  max: 20, ratio: safe(i.protein.consumed, i.protein.required),   score: 0, consumed: i.protein.consumed,  required: i.protein.required },
    { key: "Carbs",    max: 15, ratio: safe(i.carbs.consumed, i.carbs.required),       score: 0, consumed: i.carbs.consumed,    required: i.carbs.required },
    { key: "Fat",      max: 15, ratio: safe(i.fat.consumed, i.fat.required),           score: 0, consumed: i.fat.consumed,      required: i.fat.required },
    { key: "Fiber",    max: 10, ratio: safe(i.fiber.consumed, i.fiber.required),       score: 0, consumed: i.fiber.consumed,    required: i.fiber.required },
    { key: "Water",    max: 5,  ratio: safe(i.water.consumed, i.water.required),       score: 0, consumed: i.water.consumed,    required: i.water.required },
    { key: "Micros",   max: 5,  ratio: safe(i.micronutrients.consumed, i.micronutrients.required), score: 0, consumed: i.micronutrients.consumed, required: i.micronutrients.required },
  ];
  for (const p of parts) {
        p.score =
      p.key === "Calories" ? caloriesScore(p.max, p.ratio)
      : p.key === "Protein" ? proteinScore(p.max, p.ratio)
      : p.key === "Water" || p.key === "Fiber" || p.key === "Micros" ? cappedScore(p.max, p.ratio)
      : standardScore(p.max, p.ratio);
  }
  const total = Math.round(parts.reduce((s, p) => s + p.score, 0));
  return { total, parts, rating: ratingFor(total) };
}

export function ratingFor(score: number) {
  if (score >= 95) return { label: "Perfect Nutrition", emoji: "🌟", color: "#16a34a" };
  if (score >= 85) return { label: "Excellent",         emoji: "🟢", color: "#22c55e" };
  if (score >= 70) return { label: "Good",              emoji: "🔵", color: "#3b82f6" };
  if (score >= 55) return { label: "Fair",              emoji: "🟡", color: "#eab308" };
  if (score >= 40) return { label: "Needs Improvement", emoji: "🟠", color: "#f97316" };
  return            { label: "Poor Nutrition",          emoji: "🔴", color: "#ef4444" };
}
