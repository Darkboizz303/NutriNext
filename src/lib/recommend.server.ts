import { generateText } from "ai";
import { createLovableAiGatewayProvider } from "@/lib/ai-gateway.server";
import { FOODS } from "@/data/foods";

export type RecommendReasonInput = {
  ids: string[];
  diet: string;
  goal: string;
  moment: string;
  gaps: { protein: number; carbs: number; fat: number; calories: number };
  language: string;
};

const MODEL = () => process.env.GROQ_MODEL || "openai/gpt-oss-120b";

/** True if every number in the sentence appears in the provided facts. */
function numbersAreFromFacts(sentence: string, facts: Set<string>): boolean {
  const nums = sentence.match(/\d+(?:\.\d+)?/g) ?? [];
  return nums.every((n) => facts.has(n));
}

export async function wordReasons(input: RecommendReasonInput): Promise<{ ok: boolean; reasons: Record<string, string> }> {
  const key = process.env.GROQ_API_KEY;
  if (!key) return { ok: false, reasons: {} };

  const foods = input.ids
    .slice(0, 5)
    .map((id) => FOODS.find((f) => f.id === id))
    .filter((f): f is NonNullable<typeof f> => !!f);
  if (foods.length === 0) return { ok: false, reasons: {} };

  const g = input.gaps;
  const facts = new Set<string>();
  for (const n of [g.protein, g.carbs, g.fat, g.calories]) facts.add(String(Math.round(n)));
  for (const f of foods) for (const n of [f.calories, f.protein, f.carbs, f.fat]) facts.add(String(Math.round(n)));

  const lines = foods
    .map((f) => `- ${f.name}: ${f.calories} kcal, ${f.protein}g protein, ${f.carbs}g carbs, ${f.fat}g fat`)
    .join("\n");

  const hindi = input.language === "hi";
  const prompt = `You write short food recommendation reasons for a nutrition app.
User: ${input.diet}, goal "${input.goal}", time of day: ${input.moment}.
Remaining needs today: ${Math.round(g.protein)}g protein, ${Math.round(g.carbs)}g carbs, ${Math.round(g.fat)}g fat, ${Math.round(g.calories)} kcal.

Foods:
${lines}

For EACH food write ONE sentence (max 14 words) explaining why it helps now, using ONLY the numbers above. No new numbers, no health claims, no emojis.
${hindi ? "Write in simple Hindi (Devanagari), keep food names in English." : "Write in simple English."}
Reply with strict JSON only: {"reasons":[{"name":"exact food name","reason":"..."}]}`;

  try {
    const provider = createLovableAiGatewayProvider(key);
    const result = await Promise.race([
      generateText({
        model: provider(MODEL()),
        prompt,
        maxOutputTokens: 400,
        providerOptions: { groq: { reasoningEffort: "low" } },
      }),
      new Promise<never>((_, rej) => setTimeout(() => rej(new Error("timeout")), 9000)),
    ]);

    const text = result.text?.trim() ?? "";
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) return { ok: false, reasons: {} };
    const parsed = JSON.parse(match[0]) as { reasons?: { name?: string; reason?: string }[] };
    const reasons: Record<string, string> = {};
    for (const r of parsed.reasons ?? []) {
      if (!r.name || !r.reason) continue;
      const food = foods.find((f) => f.name.toLowerCase() === r.name!.toLowerCase());
      if (!food) continue;
      const clean = r.reason.trim();
      if (clean.split(/\s+/).length > 18) continue;
      if (!numbersAreFromFacts(clean, facts)) continue;
      reasons[food.id] = clean;
    }
    return { ok: Object.keys(reasons).length > 0, reasons };
  } catch {
    return { ok: false, reasons: {} };
  }
}
