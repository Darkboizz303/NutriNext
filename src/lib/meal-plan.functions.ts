import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { buildMealPlan, validatePantryItem } from "./meal-plan.server";

const Input = z.object({
  items: z.array(z.string().min(1).max(60)).min(1).max(60),
  diet: z.string().max(40),
  goal: z.string().max(40),
  calorieTarget: z.number().int().min(800).max(6000),
  proteinTarget: z.number().min(10).max(400),
  carbsTarget: z.number().min(10).max(800),
  fatTarget: z.number().min(5).max(300),
  language: z.string().max(20),
  age: z.number().int().min(5).max(120).optional(),
  gender: z.string().max(20).optional(),
  heightCm: z.number().min(80).max(280).optional(),
  weightKg: z.number().min(15).max(400).optional(),
  activity: z.string().max(40).optional(),
});

export const createMealPlan = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => Input.parse(data))
  .handler(async ({ data }) => buildMealPlan(data));

const ItemInput = z.object({ name: z.string().min(1).max(60) });

export const checkPantryItem = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => ItemInput.parse(data))
  .handler(async ({ data }) => validatePantryItem(data.name));
