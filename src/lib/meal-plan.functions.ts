import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  buildMealPlan,
  verifyItem,
  getRecipeSteps,
} from "./meal-plan.server";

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

export const createMealPlan = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => PlanInput.parse(data))
  .handler(async ({ data }) => buildMealPlan(data));

const ItemInput = z.object({
  name: z.string().min(1).max(60),
});

export const checkPantryItem = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => ItemInput.parse(data))
  .handler(async ({ data }) => verifyItem(data.name));

const RecipeInput = z.object({
  dish: z.string().min(1).max(80),
  items: z.array(z.string().min(1).max(60)).max(60),
  language: z.string().max(20),
});

export const fetchRecipe = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => RecipeInput.parse(data))
  .handler(async ({ data }) =>
    getRecipeSteps(data.dish, data.items, data.language),
  );
