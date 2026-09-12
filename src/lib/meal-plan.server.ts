import { streamText, Output, NoObjectGeneratedError } from "ai";
import { z } from "zod";
import { createLovableAiGatewayProvider } from "./ai-gateway.server";

export type RankedItem = {
  name: string;
  healthScore: number; // 0-100, higher = healthier
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  why: string;
};

export type PlannedMeal = {
  meal: string; // Breakfast / Lunch / Evening / Dinner
  dish: string;
  uses: string[];
  calories: number;
  protein: number;
  note: string;
};

export type MealPlanResult =
  | { ok: false; reason: string }
  | {
      ok: true;
      ranked: RankedItem[];
      plan: PlannedMeal[];
      missing: string[];
      summary: string;
    };

const Schema = z.object({
  ranked: z.array(
    z.object({
      name: z.string(),
      healthScore: z.number(),
      calories: z.number(),
      protein: z.number(),
      carbs: z.number(),
      fat: z.number(),
      why: z.string(),
    }),
  ),
  plan: z.array(
    z.object({
      meal: z.string(),
      dish: z.string(),
      uses: z.array(z.string()),
      calories: z.number(),
      protein: z.number(),
      note: z.string(),
    }),
  ),
  missing: z.array(z.string()),
  summary: z.string(),
});

export type PlanContext = {
  items: string[];
  diet: string;
  goal: string;
  calorieTarget: number;
  proteinTarget: number;
  carbsTarget: number;
  fatTarget: number;
  language: string;
  age?: number;
  gender?: string;
  heightCm?: number;
  weightKg?: number;
  activity?: string;
};

function gatewayMessage(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  const status = /"statusCode"\s*:\s*(\d{3})/.exec(raw)?.[1] ?? /\b(\d{3})\b/.exec(raw)?.[1];
  const body = /"responseBody"\s*:\s*"((?:[^"\\]|\\.)*)"/.exec(raw);
  let detail = "";
  if (body) {
    try {
      const parsed = JSON.parse(JSON.parse(`"${body[1]}"`));
      detail = parsed?.error?.message ?? parsed?.message ?? "";
    } catch {
      detail = body[1];
    }
  }
  if (status === "402") return detail || "AI credits are exhausted — the app owner needs to top up Lovable AI credits.";
  if (status === "403") return detail || "Meal planning is blocked by workspace policy right now.";
  if (status === "401") return "Meal planning is misconfigured (invalid API key).";
  if (status === "429") return "Too many requests — try again in a moment.";
  return "Meal planning failed. Please try again.";
}

export async function buildMealPlan(input: PlanContext): Promise<MealPlanResult> {
  const key = process.env["LOVABLE_API_KEY"];
  if (!key) return { ok: false, reason: "Meal planning is unavailable right now." };

  const items = input.items.map((i) => i.trim()).filter(Boolean).slice(0, 60);
  if (items.length === 0) return { ok: false, reason: "Add at least one item you have available." };

  const gateway = createLovableAiGatewayProvider(key);

  // BMI + category — standard WHO ranges.
  const bmi =
    input.heightCm && input.weightKg
      ? Math.round((input.weightKg / Math.pow(input.heightCm / 100, 2)) * 10) / 10
      : null;
  const bmiCategory =
    bmi == null ? null : bmi < 18.5 ? "underweight" : bmi < 25 ? "healthy" : bmi < 30 ? "overweight" : "obese";

  const profile = [
    input.age ? `Age ${input.age}` : null,
    input.gender ?? null,
    input.heightCm ? `Height ${input.heightCm} cm` : null,
    input.weightKg ? `Weight ${input.weightKg} kg` : null,
    bmi != null ? `BMI ${bmi} (${bmiCategory})` : null,
    input.activity ? `Activity: ${input.activity}` : null,
  ]
    .filter(Boolean)
    .join(", ");

  const prompt = [
    "You are a careful Indian nutritionist building a one-day meal plan from ONLY the ingredients a user has at home.",
    profile ? `User profile: ${profile}.` : "",
    bmiCategory === "overweight" || bmiCategory === "obese"
      ? "The user's BMI is high — keep the plan light, high-protein, high-fibre and low in oil/sugar."
      : bmiCategory === "underweight"
        ? "The user's BMI is low — make the plan calorie-dense and protein-rich."
        : "",
    `Available items: ${items.join(", ")}.`,
    `Diet preference: ${input.diet}. Never use ingredients that break this diet.`,
    `Goal: ${input.goal}.`,
    `Daily targets — calories ${input.calorieTarget} kcal, protein ${input.proteinTarget} g, carbs ${input.carbsTarget} g, fat ${input.fatTarget} g.`,
    "",
    "1) `ranked`: rank EVERY available item from healthiest to least healthy for this user (healthScore 0-100, 100 = healthiest). Give realistic per-common-serving calories (kcal) and protein/carbs/fat (grams) based on standard nutrition data, plus a short `why` (max 12 words).",
    "2) `plan`: 3-4 meals with meal names exactly one of Breakfast, Lunch, Evening, Dinner. Each dish must be cookable from the available items only. Include estimated calories and protein and a one-line `note`. Total calories should land close to the daily calorie target.",
    "3) `missing`: up to 4 cheap, healthy items they should buy to make the plan better. Empty array if none.",
    "4) `summary`: two sentences on how healthy this pantry is and what to prioritise.",
    "Never suggest junk/fried street food as a recommended meal. Prefer whole foods, dals, vegetables, curd, fruits, and whole grains.",
    input.language === "Hindi" ? "Write all dish names, why-text, notes and summary in Hindi (Devanagari)." : "",
  ]
    .filter(Boolean)
    .join("\n");

  try {
    // Streaming keeps the connection alive while the model thinks, then we
    // consume the structured result server-side.
    const result = streamText({
      model: gateway("google/gemini-3.8-flash"),
      output: Output.object({ schema: Schema }),
      prompt,
    });
    const output = await result.output;

    if (!output || !output.ranked?.length) return { ok: false, reason: "Could not build a plan from those items." };

    const num = (n: unknown) => {
      const v = Number(n);
      return Number.isFinite(v) && v >= 0 ? Math.round(v * 10) / 10 : 0;
    };

    return {
      ok: true,
      ranked: output.ranked
        .map((r) => ({
          name: String(r.name ?? "").slice(0, 60),
          healthScore: Math.max(0, Math.min(100, Math.round(Number(r.healthScore) || 0))),
          calories: Math.round(num(r.calories)),
          protein: num(r.protein),
          carbs: num(r.carbs),
          fat: num(r.fat),
          why: String(r.why ?? "").slice(0, 120),
        }))
        .filter((r) => r.name)
        .sort((a, b) => b.healthScore - a.healthScore),
      plan: (output.plan ?? [])
        .map((p) => ({
          meal: String(p.meal ?? "").slice(0, 20),
          dish: String(p.dish ?? "").slice(0, 80),
          uses: (p.uses ?? []).map((u) => String(u).slice(0, 40)).slice(0, 8),
          calories: Math.round(num(p.calories)),
          protein: num(p.protein),
          note: String(p.note ?? "").slice(0, 160),
        }))
        .filter((p) => p.dish),
      missing: (output.missing ?? []).map((m) => String(m).slice(0, 40)).slice(0, 4),
      summary: String(output.summary ?? "").slice(0, 400),
    };
  } catch (error) {
    if (NoObjectGeneratedError.isInstance(error)) return { ok: false, reason: "Could not build a plan. Please try again." };
    return { ok: false, reason: gatewayMessage(error) };
  }
}

/**
 * Check whether a typed pantry entry is a real, recognizable food/ingredient.
 * Used to keep nonsense out of the item list.
 */
export async function validatePantryItem(name: string): Promise<{ valid: boolean; reason?: string }> {
  const key = process.env["LOVABLE_API_KEY"];
  if (!key) return { valid: false, reason: "Item check is unavailable right now." };
  const gateway = createLovableAiGatewayProvider(key);
  const ItemSchema = z.object({ valid: z.boolean(), corrected: z.string() });
  try {
    const result = streamText({
      model: gateway("google/gemini-3.8-flash"),
      output: Output.object({ schema: ItemSchema }),
      prompt: [
        `A user wants to add "${name}" to a list of food items they have at home.`,
        "Decide if this is a real, edible food, drink, ingredient or dish (any cuisine, especially Indian, including Hindi/regional names).",
        "Set valid=true for real foods (e.g. 'chawal', 'dahi', 'maggi'). Set valid=false for gibberish, random letters, non-food objects, or people/places.",
        "`corrected` = the properly spelled/capitalized name of the item (same as input if already fine).",
      ].join("\n"),
    });
    const output = await result.output;
    if (!output) return { valid: false, reason: "Could not verify that item. Try again." };
    return output.valid ? { valid: true } : { valid: false, reason: `"${name}" doesn't look like a real food item.` };
  } catch (error) {
    return { valid: false, reason: gatewayMessage(error) };
  }
}
