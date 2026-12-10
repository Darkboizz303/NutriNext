import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { CONDITION_IDS } from "@/data/conditions";
import { generateRecipe } from "./recipe-food.server";
import { rateLimit } from "./rate-limit.server";
import { RECIPE_REASONS as R, type RecipeResult } from "./recipe-food";

const InputSchema = z.object({
  dish: z.string().trim().min(1).max(80),
  serving: z.string().trim().max(80).optional(),
  diet: z.enum(["Vegetarian", "Non Vegetarian", "Vegan", "Eggetarian"]),
  language: z.enum(["English", "Hindi"]),
  conditions: z.array(z.enum(CONDITION_IDS)).max(14).default([]),
});

export const fetchFoodRecipe = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => InputSchema.parse(input))
  .handler(async ({ data }): Promise<RecipeResult> => {
    // Short burst, then a daily cap per visitor. Repeat recipes come from the server's memory and cost nothing.
    if (!rateLimit("recipe-food", 12, 600).ok) return { ok: false, reason: R.burst };
    if (!rateLimit("recipe-food-day", 40, 86400).ok) return { ok: false, reason: R.daily };
    return generateRecipe({
      dish: data.dish,
      serving: data.serving,
      diet: data.diet,
      language: data.language,
      conditions: data.conditions.map((c) => c.replace(/[-_]/g, " ")),
    });
  });
