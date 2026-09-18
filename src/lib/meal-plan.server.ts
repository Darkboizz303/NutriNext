import { generateText, Output, NoObjectGeneratedError } from "ai";
import { z } from "zod";
import { createLovableAiGatewayProvider } from "./ai-gateway.server";

const MODEL = "google/gemini-3.5-flash";

function num(n: unknown) {
  const v = Number(n);
  return Number.isFinite(v) && v >= 0 ? Math.round(v * 10) / 10 : 0;
}

function failure(error: unknown, fallback: string) {
  if (NoObjectGeneratedError.isInstance(error)) return fallback;
  const message = error instanceof Error ? error.message : "";
  if (message.includes("429")) return "Too many requests — try again in a moment.";
  if (message.includes("402")) return "AI usage limit reached. Please try again later.";
  return fallback;
}

/* ---------------------------------------------------------------- item check */

export type ItemCheck =
  | { exists: false; reason: string }
  | { exists: true; name: string; note: string };

const ItemSchema = z.object({
  exists: z.boolean(),
  name: z.string(),
  note: z.string(),
});

export async function verifyItem(raw: string): Promise<ItemCheck> {
  const key = process.env["LOVABLE_API_KEY"];
  if (!key) return { exists: false, reason: "Item checking is unavailable right now." };

  const query = raw.trim().slice(0, 60);
  if (!query) return { exists: false, reason: "Enter an item name." };

  const gateway = createLovableAiGatewayProvider(key);

  const prompt = [
    `A user typed this as a food ingredient or item they have at home: "${query}".`,
    "Decide whether this is a real, recognizable edible ingredient, food, spice or drink (any cuisine, especially Indian).",
    "If it is gibberish, a non-food object, a person, or not edible, set exists=false.",
    "If it is real, set exists=true, put the properly capitalized common name in `name` (keep the user's language), and a max-8-word `note` about it.",
  ].join("\n");

  try {
    const { output } = await generateText({
      model: gateway(MODEL),
      output: Output.object({ schema: ItemSchema }),
      prompt,
    });

    if (!output?.exists || !output.name?.trim()) {
      return { exists: false, reason: `"${query}" does not look like a real food item.` };
    }
    return {
      exists: true,
      name: output.name.trim().slice(0, 60),
      note: (output.note ?? "").trim().slice(0, 80),
    };
  } catch (error) {
    return { exists: false, reason: failure(error, "Could not check that item. Please try again.") };
  }
}

/* ---------------------------------------------------------------- meal plan */

export type PlannedDish = {
  rank: number;
  name: string;
  healthScore: number;
  meal: string;
  uses: string[];
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  why: string;
};

export type MealPlanResult =
  | { ok: false; reason: string }
  | { ok: true; dishes: PlannedDish[]; missing: string[]; summary: string };

const PlanSchema = z.object({
  possible: z.boolean(),
  problem: z.string(),
  summary: z.string(),
  missing: z.array(z.string()),
  dishes: z.array(
    z.object({
      name: z.string(),
      healthScore: z.number(),
      meal: z.string(),
      uses: z.array(z.string()),
      calories: z.number(),
      protein: z.number(),
      carbs: z.number(),
      fat: z.number(),
      why: z.string(),
    }),
  ),
});

export type PlanContext = {
  items: string[];
  diet: string;
  goal: string;
  bmi?: number;
  age?: number;
  gender?: string;
  calorieTarget: number;
  proteinTarget: number;
  carbsTarget: number;
  fatTarget: number;
  language: string;
};

export async function buildMealPlan(input: PlanContext): Promise<MealPlanResult> {
  const key = process.env["LOVABLE_API_KEY"];
  if (!key) return { ok: false, reason: "Meal planning is unavailable right now." };

  const items = input.items.map((i) => i.trim()).filter(Boolean).slice(0, 60);
  if (items.length < 4) return { ok: false, reason: "Add 4 or more items to create a customized plan." };

  const gateway = createLovableAiGatewayProvider(key);

  const prompt = [
    "You are a careful Indian nutritionist. Build a customized set of dishes a user can cook from ONLY the items they have at home.",
    `Available items: ${items.join(", ")}.`,
    `Diet preference: ${input.diet}. Never use anything that breaks this diet.`,
    `Goal: ${input.goal}.`,
    input.bmi ? `BMI: ${input.bmi.toFixed(1)}. Tune portions and dish choices to this BMI and goal.` : "",
    input.age ? `Age: ${input.age}. Gender: ${input.gender ?? "unspecified"}.` : "",
    `Daily targets — calories ${input.calorieTarget} kcal, protein ${input.proteinTarget} g, carbs ${input.carbsTarget} g, fat ${input.fatTarget} g.`,
    "",
    "If these items genuinely cannot make at least 3 sensible dishes (e.g. only spices, only one item, or unrelated items), set possible=false and explain briefly in `problem` what is missing or should be rechecked. Otherwise possible=true.",
    "`dishes`: 4-8 real dishes cookable from the available items only, ORDERED FROM HEALTHIEST (best) TO LEAST HEALTHY for this user.",
    "For each dish: healthScore 0-100 (100 = healthiest), `meal` exactly one of Breakfast, Lunch, Evening, Dinner (the best time to eat it), `uses` = which available items it uses, realistic per-serving calories (kcal) and protein/carbs/fat (grams), and a max-14-word `why`.",
    "`missing`: up to 4 cheap, healthy items worth buying to improve the plan. Empty array if none.",
    "`summary`: two sentences on how good this item list is for their BMI and goal, and what to prioritise.",
    "Never suggest deep-fried junk or street food as a healthy top option.",
    input.language === "Hindi" ? "Write dish names, why-text, problem and summary in Hindi (Devanagari)." : "",
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const { output } = await generateText({
      model: gateway(MODEL),
      output: Output.object({ schema: PlanSchema }),
      prompt,
    });

    if (!output) return { ok: false, reason: "Could not build a plan. Please try again." };

    const dishes = (output.dishes ?? [])
      .map((d) => ({
        name: String(d.name ?? "").slice(0, 80),
        healthScore: Math.max(0, Math.min(100, Math.round(Number(d.healthScore) || 0))),
        meal: String(d.meal ?? "").slice(0, 20),
        uses: (d.uses ?? []).map((u) => String(u).slice(0, 40)).slice(0, 10),
        calories: Math.round(num(d.calories)),
        protein: num(d.protein),
        carbs: num(d.carbs),
        fat: num(d.fat),
        why: String(d.why ?? "").slice(0, 140),
      }))
      .filter((d) => d.name)
      .sort((a, b) => b.healthScore - a.healthScore)
      .map((d, i) => ({ ...d, rank: i + 1 }));

    if (!output.possible || dishes.length < 2) {
      return {
        ok: false,
        reason:
          String(output.problem ?? "").slice(0, 200) ||
          "A plan cannot be made from these items — please add more items or recheck your list.",
      };
    }

    return {
      ok: true,
      dishes,
      missing: (output.missing ?? []).map((m) => String(m).slice(0, 40)).slice(0, 4),
      summary: String(output.summary ?? "").slice(0, 400),
    };
  } catch (error) {
    return { ok: false, reason: failure(error, "Meal planning failed. Please try again.") };
  }
}

/* ---------------------------------------------------------------- recipe */

export type RecipeResult = { ok: false; reason: string } | { ok: true; steps: string[]; time: string };

const RecipeSchema = z.object({
  time: z.string(),
  steps: z.array(z.string()),
});

export async function getRecipeSteps(dish: string, items: string[], language: string): Promise<RecipeResult> {
  const key = process.env["LOVABLE_API_KEY"];
  if (!key) return { ok: false, reason: "Recipes are unavailable right now." };

  const gateway = createLovableAiGatewayProvider(key);
  const available = items.map((i) => i.trim()).filter(Boolean).slice(0, 60);

  const prompt = [
    `Give a short, accurate step-by-step cooking guide for: "${dish.trim().slice(0, 80)}".`,
    available.length ? `The cook has these items: ${available.join(", ")}. Stay within them plus basic salt, water and oil.` : "",
    "5 to 8 numbered steps, each one short sentence with real quantities and heat/time where it matters. Do not write essays.",
    "`time` = total cooking time, e.g. '20 min'.",
    language === "Hindi" ? "Write everything in Hindi (Devanagari)." : "",
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const { output } = await generateText({
      model: gateway(MODEL),
      output: Output.object({ schema: RecipeSchema }),
      prompt,
    });

    const steps = (output?.steps ?? []).map((s) => String(s).trim().slice(0, 220)).filter(Boolean).slice(0, 10);
    if (!steps.length) return { ok: false, reason: "Could not load the steps. Please try again." };

    return { ok: true, steps, time: String(output?.time ?? "").slice(0, 20) };
  } catch (error) {
    return { ok: false, reason: failure(error, "Could not load the steps. Please try again.") };
  }
}
