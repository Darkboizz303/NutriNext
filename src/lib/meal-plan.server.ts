import { generateText, Output, NoObjectGeneratedError } from "ai";
import { z } from "zod";
import { createLovableAiGatewayProvider } from "./ai-gateway.server";

const MODEL = "google/gemini-3.5-flash";

function num(n: unknown) {
  const v = Number(n);
  return Number.isFinite(v) && v >= 0 ? Math.round(v * 10) / 10 : 0;
}

function failure(error: unknown, fallback: string) {
  if (NoObjectGeneratedError.isInstance(error)) {
    return "The AI could not generate a valid response. Please try again.";
  }

  const message = error instanceof Error ? error.message : String(error ?? "");

  if (message.includes("429")) {
    return "Too many requests — try again in a moment.";
  }

  if (message.includes("402")) {
    return "AI usage limit reached. Please try again later.";
  }

  // Keep the real error visible during development.
  if (process.env.NODE_ENV !== "production" && message) {
    return `AI error: ${message.slice(0, 300)}`;
  }

  return fallback;
}

/* ---------------------------------------------------------------- item check */

export type ItemCheck =
  | { exists: false; reason: string }
  | { exists: true; name: string; note: string };

const ItemSchema = z.object({
  exists: z.boolean().default(false),
  name: z.string().default(""),
  note: z.string().default(""),
});

export async function verifyItem(raw: string): Promise<ItemCheck> {
  const key = process.env.LOVABLE_API_KEY;

  if (!key) {
    return {
      exists: false,
      reason: "Item checking is unavailable right now.",
    };
  }

  const query = raw.trim().slice(0, 60);

  if (!query) {
    return {
      exists: false,
      reason: "Enter an item name.",
    };
  }

  const gateway = createLovableAiGatewayProvider(key);

  const prompt = `
A user typed this as a food ingredient or item they have at home:

"${query}"

Decide whether this is a real, recognizable edible ingredient,
food, spice, or drink.

If it is gibberish, a non-food object, a person, or not edible:
exists=false.

If it is real:
exists=true,
name=properly capitalized common name,
note=a short description of the item.

Keep the user's language where possible.
`.trim();

  try {
    const { output } = await generateText({
      model: gateway(MODEL),
      output: Output.object({
        schema: ItemSchema,
      }),
      prompt,
    });

    if (!output?.exists || !output.name?.trim()) {
      return {
        exists: false,
        reason: `"${query}" does not look like a real food item.`,
      };
    }

    return {
      exists: true,
      name: output.name.trim().slice(0, 60),
      note: output.note.trim().slice(0, 80),
    };
  } catch (error) {
    console.error("verifyItem failed:", error);

    return {
      exists: false,
      reason: failure(
        error,
        "Could not check that item. Please try again.",
      ),
    };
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
  | {
      ok: false;
      reason: string;
    }
  | {
      ok: true;
      dishes: PlannedDish[];
      missing: string[];
      summary: string;
    };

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

/*
 * IMPORTANT:
 * AI structured output can fail when every field is mandatory.
 * Defaults make the schema much more tolerant of incomplete model output.
 */
const DishSchema = z.object({
  name: z.string().default(""),
  healthScore: z.coerce.number().default(0),
  meal: z.string().default("Dinner"),
  uses: z.array(z.string()).default([]),
  calories: z.coerce.number().default(0),
  protein: z.coerce.number().default(0),
  carbs: z.coerce.number().default(0),
  fat: z.coerce.number().default(0),
  why: z.string().default(""),
});

const PlanSchema = z.object({
  possible: z.boolean().default(true),
  problem: z.string().default(""),
  summary: z.string().default(""),
  missing: z.array(z.string()).default([]),
  dishes: z.array(DishSchema).default([]),
});

export async function buildMealPlan(
  input: PlanContext,
): Promise<MealPlanResult> {
  const key = process.env.LOVABLE_API_KEY;

  if (!key) {
    return {
      ok: false,
      reason: "Meal planning is unavailable right now.",
    };
  }

  const items = input.items
    .map((i) => String(i).trim())
    .filter(Boolean)
    .slice(0, 60);

  if (items.length < 4) {
    return {
      ok: false,
      reason: "Add 4 or more items to create a customized plan.",
    };
  }

  const gateway = createLovableAiGatewayProvider(key);

  const prompt = `
You are a careful Indian nutritionist.

Create a customized meal plan using ONLY the food items supplied by the user.

Available items:
${items.join(", ")}

Diet preference:
${input.diet}

Goal:
${input.goal}

${
  input.bmi !== undefined
    ? `BMI: ${input.bmi.toFixed(1)}`
    : ""
}

${
  input.age !== undefined
    ? `Age: ${input.age}`
    : ""
}

${
  input.gender
    ? `Gender: ${input.gender}`
    : ""
}

Daily nutrition targets:
Calories: ${input.calorieTarget} kcal
Protein: ${input.proteinTarget} g
Carbs: ${input.carbsTarget} g
Fat: ${input.fatTarget} g

Rules:

1. Only use the supplied food items.
2. Basic salt, water and reasonable cooking oil may be assumed.
3. Respect the diet preference.
4. Create at least 3 sensible dishes if possible.
5. If the items cannot reasonably produce 3 dishes, set possible=false.
6. Create 4-8 dishes when possible.
7. Each dish must have:
   - name
   - healthScore from 0 to 100
   - meal: Breakfast, Lunch, Evening, or Dinner
   - uses: supplied items used
   - realistic calories
   - realistic protein
   - realistic carbs
   - realistic fat
   - short explanation
8. Do not invent unavailable major ingredients.
9. Do not recommend deep-fried junk food as a healthy option.
10. missing should contain up to 4 useful inexpensive items the user could buy.
11. summary should be short.

Return ONLY the structured object.
`.trim();

  try {
    const { output } = await generateText({
      model: gateway(MODEL),
      output: Output.object({
        schema: PlanSchema,
      }),
      prompt,
    });

    if (!output) {
      return {
        ok: false,
        reason: "Could not build a plan. Please try again.",
      };
    }

    const dishes: PlannedDish[] = (output.dishes ?? [])
      .map((d) => ({
        name: String(d.name ?? "").trim().slice(0, 80),

        healthScore: Math.max(
          0,
          Math.min(100, Math.round(num(d.healthScore))),
        ),

        meal: String(d.meal ?? "Dinner").trim().slice(0, 20),

        uses: (d.uses ?? [])
          .map((u) => String(u).trim().slice(0, 60))
          .filter(Boolean)
          .slice(0, 10),

        calories: Math.round(num(d.calories)),

        protein: num(d.protein),

        carbs: num(d.carbs),

        fat: num(d.fat),

        why: String(d.why ?? "").trim().slice(0, 140),
      }))
      .filter((d) => d.name.length > 0)
      .sort((a, b) => b.healthScore - a.healthScore)
      .map((d, index) => ({
        ...d,
        rank: index + 1,
      }));

    if (!output.possible || dishes.length < 2) {
      return {
        ok: false,
        reason:
          String(output.problem ?? "").trim().slice(0, 200) ||
          "A plan cannot be made from these items. Please add more items.",
      };
    }

    return {
      ok: true,

      dishes,

      missing: (output.missing ?? [])
        .map((m) => String(m).trim().slice(0, 40))
        .filter(Boolean)
        .slice(0, 4),

      summary: String(output.summary ?? "")
        .trim()
        .slice(0, 400),
    };
  } catch (error) {
    console.error("buildMealPlan failed:", error);

    return {
      ok: false,
      reason: failure(
        error,
        "Meal planning failed. Please try again.",
      ),
    };
  }
}

/* ---------------------------------------------------------------- recipe */

export type RecipeResult =
  | {
      ok: false;
      reason: string;
    }
  | {
      ok: true;
      steps: string[];
      time: string;
    };

const RecipeSchema = z.object({
  time: z.string().default("20 min"),
  steps: z.array(z.string()).default([]),
});

export async function getRecipeSteps(
  dish: string,
  items: string[],
  language: string,
): Promise<RecipeResult> {
  const key = process.env.LOVABLE_API_KEY;

  if (!key) {
    return {
      ok: false,
      reason: "Recipes are unavailable right now.",
    };
  }

  const gateway = createLovableAiGatewayProvider(key);

  const available = items
    .map((i) => String(i).trim())
    .filter(Boolean)
    .slice(0, 60);

  const prompt = `
Give a short, accurate step-by-step cooking guide for:

"${dish.trim().slice(0, 80)}"

Available ingredients:
${available.join(", ")}

Rules:

- Stay within the available ingredients.
- Basic salt, water and oil are allowed.
- Give 5-8 short numbered cooking steps.
- Include realistic quantities.
- Include heat/time where useful.
- Do not write an essay.
- time should be the total cooking time.

${
  language === "Hindi"
    ? "Write everything in Hindi using Devanagari."
    : ""
}

Return ONLY the structured object.
`.trim();

  try {
    const { output } = await generateText({
      model: gateway(MODEL),
      output: Output.object({
        schema: RecipeSchema,
      }),
      prompt,
    });

    const steps = (output?.steps ?? [])
      .map((s) => String(s).trim().slice(0, 220))
      .filter(Boolean)
      .slice(0, 10);

    if (!steps.length) {
      return {
        ok: false,
        reason: "Could not load the cooking steps. Please try again.",
      };
    }

    return {
      ok: true,
      steps,
      time: String(output?.time ?? "20 min").slice(0, 20),
    };
  } catch (error) {
    console.error("getRecipeSteps failed:", error);

    return {
      ok: false,
      reason: failure(
        error,
        "Could not load the steps. Please try again.",
      ),
    };
  }
}

Also make this small change

Your server-function file is mostly fine, but I'd make the validators a little safer:

const PlanInput = z.object({
  items: z.array(z.string().trim().min(1).max(60)).min(1).max(60),
  diet: z.string().trim().max(40),
  goal: z.string().trim().max(40),

  bmi: z.number().min(5).max(90).optional(),
  age: z.number().int().min(5).max(120).optional(),
  gender: z.string().trim().max(20).optional(),

  calorieTarget: z.number().int().min(800).max(6000),
  proteinTarget: z.number().min(10).max(400),
  carbsTarget: z.number().min(10).max(800),
  fatTarget: z.number().min(5).max(300),

  language: z.string().trim().max(20),
});


And keep:

export const createMealPlan = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => PlanInput.parse(data))
  .handler(async ({ data }) => {
    return buildMealPlan(data);
  });

Why your original was failing

The important issue is here:

const PlanSchema = z.object({
  possible: z.boolean(),
  problem: z.string(),
  summary: z.string(),
  missing: z.array(z.string()),
  dishes: z.array(...)
});


You were requiring every single field from Gemini. If Gemini omitted even one field or returned a slightly different structured response, Output.object() could throw NoObjectGeneratedError, which then became:

{
  "ok": false,
  "reason": "Meal planning failed. Please try again."
}


The replacement makes the schema much more resilient with:

z.string().default("")
z.boolean().default(true)
z.array(...).default([])
z.coerce.number().default(0)


Also, the new console.error() will show the actual server-side exception instead of hiding it.

One more thing: if console.error("buildMealPlan failed:", error) shows a 404/401/API-key error, then the problem is your LOVABLE_API_KEY or createLovableAiGatewayProvider() configuration rather than the Zod schema.
