import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { lookupFoodNutrition } from "./custom-food.server";

const Input = z.object({
  name: z.string().min(1).max(80),
  amount: z.string().max(60).optional(),
});

export const lookupCustomMeal = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => Input.parse(data))
  .handler(async ({ data }) => {
    return lookupFoodNutrition(data.name, data.amount);
  });
