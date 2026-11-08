import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { lookupFoodNutrition } from "./custom-food.server";
import { rateLimit } from "./rate-limit.server";
import { tooManyMessage } from "./rate-limit";

const Input = z.object({
  name: z.string().min(1).max(80),
  amount: z.string().max(60).optional(),
});

export const lookupCustomMeal = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => Input.parse(data))
  .handler(async ({ data }) => {
    const limit = rateLimit("custom-food", 20, 600);
    if (!limit.ok) return { exists: false as const, reason: tooManyMessage(limit.retryAfterSec) };
    return lookupFoodNutrition(data.name, data.amount);
  });
