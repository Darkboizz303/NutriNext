import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { wordReasons } from "./recommend.server";
import { aiRecommend } from "./ai-recommend.server";
import { CONDITION_IDS } from "@/data/conditions";
import { rateLimit } from "./rate-limit.server";

const Gap = z.number().min(0).max(10000);

const InputSchema = z.object({
  ids: z.array(z.string().min(1).max(60)).min(1).max(5),
  diet: z.enum(["Vegetarian", "Non Vegetarian", "Vegan", "Eggetarian"]),
  goal: z.enum(["Maintain Weight", "Lose Weight", "Gain Weight"]),
  moment: z.enum(["breakfast", "lunch", "evening snack", "dinner"]),
  gaps: z.object({ protein: Gap, carbs: Gap, fat: Gap, calories: Gap }),
  language: z.enum(["en", "hi"]),
  conditions: z.array(z.enum(CONDITION_IDS)).max(14).default([]),
});

export const getRecommendationReasons = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => InputSchema.parse(input))
  .handler(async ({ data }) => {
    // Over the limit: quietly fall back to the built-in reasons.
    if (!rateLimit("recommend", 30, 600).ok) return { ok: false, reasons: {} as Record<string, string> };
    return wordReasons(data);
  });

const Targets = z.object({ calories: Gap, protein: Gap, carbs: Gap, fat: Gap });

const AiInputSchema = z.object({
  diet: z.enum(["Vegetarian", "Non Vegetarian", "Vegan", "Eggetarian"]),
  goal: z.enum(["Maintain Weight", "Lose Weight", "Gain Weight"]),
  moment: z.enum(["breakfast", "lunch", "evening snack", "dinner"]),
  gaps: Targets,
  targets: Targets,
  loggedIds: z.array(z.string().min(1).max(60)).max(80),
  language: z.enum(["en", "hi"]),
  conditions: z.array(z.enum(CONDITION_IDS)).max(14).default([]),
});

/** The AI picks the foods. If it can't, ok is false and the app falls back to its built-in rules. */
export const getAiRecommendations = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => AiInputSchema.parse(input))
  .handler(async ({ data }) => {
    if (!rateLimit("ai-picks", 40, 600).ok) return { ok: false, picks: [] as { id: string; reason: string }[] };
    return aiRecommend(data);
  });
