import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { CONDITION_IDS } from "@/data/conditions";
import {
  buildMealPlan,
  verifyItem,
  getRecipeSteps,
} from "./meal-plan.server";
import { rateLimit } from "./rate-limit.server";
import { tooManyMessage } from "./rate-limit";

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
  conditions: z.array(z.enum(CONDITION_IDS)).max(14).optional(),
});

export const createMealPlan = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => PlanInput.parse(data))
  .handler(async ({ data }) => {
    const limit = rateLimit("meal-plan", 6, 600);
    if (!limit.ok) return { ok: false as const, reason: tooManyMessage(limit.retryAfterSec) };
    return buildMealPlan(data);
  });

const ItemInput = z.object({
  name: z.string().min(1).max(60),
});

export const checkPantryItem = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => ItemInput.parse(data))
  .handler(async ({ data }) => {
    const limit = rateLimit("pantry-check", 40, 600);
    if (!limit.ok) return { exists: false as const, reason: tooManyMessage(limit.retryAfterSec) };
    return verifyItem(data.name);
  });

const RecipeInput = z.object({
  dish: z.string().min(1).max(80),
  items: z.array(z.string().min(1).max(60)).max(60),
  language: z.string().max(20),
  uses: z.array(z.string().max(60)).max(12).optional(),
  portion: z.string().max(200).optional(),
  finder: z.boolean().optional(),
  cheat: z.boolean().optional(),
  diet: z.string().max(40).optional(),
  meal: z.string().max(20).optional(),
  conditions: z.array(z.enum(CONDITION_IDS)).max(14).optional(),
});

export const fetchRecipe = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => RecipeInput.parse(data))
  .handler(async ({ data }) => {
    const limit = rateLimit("recipe", 20, 600);
    if (!limit.ok) return { ok: false as const, reason: tooManyMessage(limit.retryAfterSec) };
    return getRecipeSteps(data.dish, data.items, data.language, {
      uses: data.uses,
      portion: data.portion,
      finder: data.finder,
      cheat: data.cheat,
      diet: data.diet,
      meal: data.meal,
      conditions: data.conditions,
    });
  });
