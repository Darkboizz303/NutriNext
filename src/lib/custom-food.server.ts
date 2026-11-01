import { generateText, Output, NoObjectGeneratedError } from "ai";
import { z } from "zod";
import { createLovableAiGatewayProvider } from "./ai-gateway.server";

export type CustomFoodLookup =
  | { exists: false; reason: string }
  | {
      exists: true;
      food: {
        name: string;
        serving: string;
        calories: number;
        protein: number;
        carbs: number;
        fat: number;
        emoji: string;
      };
    };

const Schema = z.object({
  exists: z.boolean(),
  name: z.string(),
  serving: z.string(),
  calories: z.number(),
  protein: z.number(),
  carbs: z.number(),
  fat: z.number(),
  emoji: z.string(),
});

export async function lookupFoodNutrition(query: string, amount?: string): Promise<CustomFoodLookup> {
  const key =  process.env.GROQ_API_KEY;
  if (!key) return { exists: false, reason: "Nutrition lookup is unavailable right now." };

  const gateway = createLovableAiGatewayProvider(key);

  const portion = amount?.trim();

  const prompt = [
    `A user typed this as a food/meal they ate: "${query}".`,
    portion ? `They ate this amount: "${portion}". Base ALL nutrition values on exactly that amount and set \`serving\` to it.` : "",
    "Decide whether this is a real, recognizable food, dish, drink or meal (any cuisine, especially Indian).",
    "If it is NOT a real food (gibberish, random letters, an object, a person, etc.), set exists=false and leave the other fields empty/zero.",
    "If it IS a real food, set exists=true and give realistic nutrition values based on standard nutrition data.",
    portion ? "" : "Use a common household serving (e.g. '1 bowl', '1 plate', '1 piece', '250 ml glass') in `serving`.",
    "calories in kcal; protein, carbs, fat in grams (numbers only, may be decimals).",
    "`name` = properly capitalized food name. `emoji` = one food emoji.",
  ].filter(Boolean).join("\n");

  try {
    const { output } = await generateText({
      model: gateway(process.env.GROQ_MODEL || "openai/gpt-oss-120b"),
      output: Output.object({ schema: Schema }),
      abortSignal: AbortSignal.timeout(20_000),
      prompt,
    });

    if (!output?.exists || !output.name) {
      return { exists: false, reason: "No such meal exists." };
    }

    const num = (n: unknown) => {
      const v = Number(n);
      return Number.isFinite(v) && v >= 0 ? Math.round(v * 10) / 10 : 0;
    };

    const protein = num(output.protein);
    const carbs = num(output.carbs);
    const fat = num(output.fat);
    let calories = Math.round(num(output.calories));
    // Sanity check on AI numbers: calories must roughly match 4·protein + 4·carbs + 9·fat.
    const derived = Math.round(protein * 4 + carbs * 4 + fat * 9);
    // (small differences are normal for tiny values and for fibre/alcohol, so allow a margin)
    if (derived > 0 && (calories === 0 || Math.abs(calories - derived) > Math.max(20, derived * 0.25))) calories = derived;
    // 0 kcal is fine for water, black tea and diet drinks; only negative or absurd values are rejected.
    if (calories < 0 || calories > 3000 || protein > 250 || carbs > 500 || fat > 250) {
      return { exists: false, reason: "That nutrition estimate doesn't look realistic. Try adding the portion, like '1 bowl'." };
    }

    return {
      exists: true,
      food: {
        name: output.name.trim().slice(0, 60),
        serving: portion || output.serving?.trim() || "1 serving",
        calories,
        protein,
        carbs,
        fat,
        emoji: output.emoji?.trim().slice(0, 4) || "🍽️",
      },
    };
  } catch (error) {
    if (NoObjectGeneratedError.isInstance(error)) {
      return { exists: false, reason: "Could not read nutrition data for that meal." };
    }
    const message = error instanceof Error ? error.message : "Unknown error";
    return { exists: false, reason: message.includes("429") ? "Too many requests — try again in a moment." : "Nutrition lookup failed. Please try again." };
  }
}
