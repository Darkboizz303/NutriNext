import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { wordReasons } from "./recommend.server";

const InputSchema = z.object({
  ids: z.array(z.string().min(1).max(60)).max(5),
  diet: z.string().max(40),
  goal: z.string().max(40),
  moment: z.string().max(20),
  gaps: z.object({
    protein: z.number(),
    carbs: z.number(),
    fat: z.number(),
    calories: z.number(),
  }),
  language: z.string().max(10),
});

export const getRecommendationReasons = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => InputSchema.parse(input))
  .handler(async ({ data }) => wordReasons(data));
