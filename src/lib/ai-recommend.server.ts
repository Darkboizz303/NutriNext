import { generateText } from "ai";
import { createLovableAiGatewayProvider } from "@/lib/ai-gateway.server";
import { FOODS } from "@/data/foods";
import { conditionLabel, type ConditionId } from "@/data/conditions";
import { buildCandidates, validateAiPicks, type AiPick, type Diet, type Gaps } from "@/lib/ai-picks";

// Groq only — same key and model setting as the meal planner.
const MODEL = () => process.env.GROQ_MODEL || "openai/gpt-oss-120b";

export type AiRecommendInput = {
  diet: Diet;
  goal: string;
  moment: string;
  gaps: Gaps; // what is still missing today
  targets: Gaps; // the daily goals
  loggedIds: string[];
  language: "en" | "hi";
  conditions: ConditionId[];
};

/** The AI chooses the foods (and writes the reasons). Returns ok:false when it can't, so the app can fall back. */
export async function aiRecommend(input: AiRecommendInput): Promise<{ ok: boolean; picks: AiPick[] }> {
  const fail = { ok: false, picks: [] as AiPick[] };
  const key = process.env.GROQ_API_KEY;
  if (!key) return fail;

  const candidates = buildCandidates({
    diet: input.diet,
    conditions: input.conditions,
    loggedIds: input.loggedIds,
    caloriesLeft: input.gaps.calories,
  });
  if (candidates.length < 5) return fail;

  const g = input.gaps;
  const t = input.targets;
  const eaten = input.loggedIds
    .map((id) => FOODS.find((f) => f.id === id)?.name)
    .filter((n): n is string => !!n)
    .slice(0, 15);
  const conditionNames = input.conditions.map((c) => conditionLabel(c));
  const conditionNote = conditionNames.length
    ? `Health conditions: ${conditionNames.join(", ")}. Choose foods that suit these conditions. Give no medical advice and never claim a food treats or cures anything. If kidney disease is listed, do not push protein.`
    : "No health conditions.";
  const lines = candidates
    .map((f) => `${f.id} | ${f.name} | ${f.serving} | ${f.calories} kcal | ${f.protein}g protein | ${f.carbs}g carbs | ${f.fat}g fat`)
    .join("\n");
  const hindi = input.language === "hi";

  const prompt = `You are the food recommendation engine of a nutrition app for Indian users. Choose the 5 foods from the CANDIDATE LIST that best help this person finish today on target.

Person: ${input.diet}, goal "${input.goal}". Time of day: ${input.moment}.
${conditionNote}
Daily targets: ${Math.round(t.calories)} kcal, ${Math.round(t.protein)}g protein, ${Math.round(t.carbs)}g carbs, ${Math.round(t.fat)}g fat.
Still needed today: ${Math.round(g.calories)} kcal, ${Math.round(g.protein)}g protein, ${Math.round(g.carbs)}g carbs, ${Math.round(g.fat)}g fat.
Already eaten today: ${eaten.length ? eaten.join(", ") : "nothing yet"}.

CANDIDATE LIST (id | name | serving | calories | protein | carbs | fat):
${lines}

Rules:
- Pick exactly 5 DIFFERENT foods. Copy each id exactly from the list. Never invent a food.
- Fit the time of day: lighter snacks in the evening, proper meals at lunch and dinner, breakfast foods in the morning.
- Prioritise the nutrients still needed, without going far past the calories that are left.
- Support the goal: weight loss = filling, high-protein, lower-calorie; weight gain = nutritious and energy-dense; maintain = balanced.
- Give variety (for example not three kinds of dal) and avoid repeating what was already eaten today.
- For each pick write ONE short reason (max 14 words) using ONLY numbers from the candidate list or the "Still needed today" line. No new numbers, no health claims, no emojis.
${hindi ? "Write the reasons in simple Hindi (Devanagari) and keep food names in English." : "Write the reasons in simple English."}
Reply with strict JSON only: {"picks":[{"id":"food id","reason":"..."}]}`;

  try {
    const provider = createLovableAiGatewayProvider(key);
    const result = await generateText({
      model: provider(MODEL()),
      prompt,
      // Reasoning models spend part of this budget on thinking, so keep it generous or the JSON gets cut off.
      maxOutputTokens: 1800,
      abortSignal: AbortSignal.timeout(12_000),
      providerOptions: { groq: MODEL().includes("gpt-oss") ? { reasoningEffort: "low" } : {} },
    });

    const match = (result.text ?? "").match(/\{[\s\S]*\}/);
    if (!match) return fail;
    const picks = validateAiPicks(JSON.parse(match[0]), candidates, g, 5);
    // Fewer than 3 usable picks means the answer can't be trusted: let the app use its built-in rules instead.
    return picks.length >= 3 ? { ok: true, picks } : fail;
  } catch {
    return fail;
  }
}
