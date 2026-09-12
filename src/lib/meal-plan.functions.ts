import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { buildMealPlan } from "./meal-plan.server";

const Input = z.object({
  items: z.array(z.string().min(1).max(60)).min(1).max(60),
  diet: z.string().max(40),
  goal: z.string().max(40),
  calorieTarget: z.number().int().min(800).max(6000),
  proteinTarget: z.number().min(10).max(400),
  carbsTarget: z.number().min(10).max(800),
  fatTarget: z.number().min(5).max(300),
  bmi: z.number().min(10).max(60),
  language: z.string().max(20),
});

export const createMealPlan = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => Input.parse(data))
  .handler(async ({ data }) => buildMealPlan(data));
