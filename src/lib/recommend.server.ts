import { generateText } from "ai";
import { createLovableAiGatewayProvider } from "@/lib/ai-gateway.server";
import { FOODS } from "@/data/foods";
import { conditionLabel, type ConditionId } from "@/data/conditions";

// Groq only — same key and model setting as the meal planner. No other AI provider is used here.
const MODEL = () => process.env.GROQ_MODEL || "openai/gpt-oss-120b";

export type RecommendReasonInput = {
  ids: string[];
  diet: string;
  goal: string;
  moment: string;
  gaps: { protein: number; carbs: number; fat: number; calories: number };
  language: string;
  conditions?: ConditionId[];
};

/** Every way a number may be written in the facts we gave the AI (5, 5.0, 10.5 ...). */
function addFact(facts: Set<string>, n: number) {
  facts.add(String(n));
  facts.add(String(Math.round(n)));
  facts.add(String(Math.round(n * 10) / 10));
}

/** True if every number in the sentence appears in the provided facts (and no look-alike digits sneak in). */
function numbersAreFromFacts(sentence: string, facts: Set<string>): boolean {
  if (/[\u0966-\u096F\u0660-\u0669]/.test(sentence)) return false; // Hindi/Arabic digits can't be verified
  const nums = sentence.match(/\d+(?:\.\d+)?/g) ?? [];
  return nums.every((n) => facts.has(n));
}

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

export async function wordReasons(
  input: RecommendReasonInput,
): Promise<{ ok: boolean; reasons: Record<string, string> }> {
  const key = process.env.GROQ_API_KEY;
  if (!key) return { ok: false, reasons: {} };

  // Only real foods from our own database — never text sent by the browser.
  const foods = input.ids
    .slice(0, 5)
    .map((id) => FOODS.find((f) => f.id === id))
    .filter((f): f is NonNullable<typeof f> => !!f);
  if (foods.length === 0) return { ok: false, reasons: {} };

  const g = input.gaps;
  const facts = new Set<string>();
  for (const n of [g.protein, g.carbs, g.fat, g.calories]) addFact(facts, n);
  for (const f of foods) for (const n of [f.calories, f.protein, f.carbs, f.fat]) addFact(facts, n);

  const lines = foods
    .map((f) => `- id: ${f.id} | ${f.name}: ${f.calories} kcal, ${f.protein}g protein, ${f.carbs}g carbs, ${f.fat}g fat`)
    .join("\n");

  const hindi = input.language === "hi";
  const conditionNames = (input.conditions ?? []).map((c) => conditionLabel(c));
  const conditionNote = conditionNames.length
    ? `Health conditions: ${conditionNames.join(", ")}. Where it genuinely fits, say how the food suits them (for example low in sugar or salt), but give no medical advice, no promises and never claim the food treats or cures anything.`
    : "";
  const prompt = `You write short food recommendation reasons for a nutrition app.
User: ${input.diet}, goal "${input.goal}", time of day: ${input.moment}.
${conditionNote}
Remaining needs today: ${Math.round(g.protein)}g protein, ${Math.round(g.carbs)}g carbs, ${Math.round(g.fat)}g fat, ${Math.round(g.calories)} kcal.

Foods:
${lines}

For EACH food write ONE sentence (max 14 words) explaining why it helps now, using ONLY the numbers above. No new numbers, no health claims, no emojis.
${hindi ? "Write in simple Hindi (Devanagari), keep food names in English." : "Write in simple English."}
Reply with strict JSON only, copying each id exactly: {"reasons":[{"id":"food id","reason":"..."}]}`;

  try {
    const provider = createLovableAiGatewayProvider(key);
    const result = await generateText({
      model: provider(MODEL()),
      prompt,
      // Reasoning models spend part of this budget on thinking, so keep it generous or the JSON gets cut off.
      maxOutputTokens: 1500,
      abortSignal: AbortSignal.timeout(9_000),
      providerOptions: { groq: MODEL().includes("gpt-oss") ? { reasoningEffort: "low" } : {} },
    });

    const match = (result.text ?? "").match(/\{[\s\S]*\}/);
    if (!match) return { ok: false, reasons: {} };
    const parsed = JSON.parse(match[0]) as { reasons?: { id?: string; name?: string; reason?: string }[] };

    const reasons: Record<string, string> = {};
    for (const r of parsed.reasons ?? []) {
      if (!r.reason) continue;
      // match by id first; fall back to a loose name match
      const food =
        foods.find((f) => f.id === r.id) ??
        (r.name ? foods.find((f) => norm(f.name) === norm(r.name!)) : undefined);
      if (!food) continue;
      const clean = r.reason.replace(/\s+/g, " ").trim();
      if (!clean || clean.split(/\s+/).length > 18) continue;
      if (!numbersAreFromFacts(clean, facts)) continue;
      reasons[food.id] = clean;
    }
    return { ok: Object.keys(reasons).length > 0, reasons };
  } catch {
    return { ok: false, reasons: {} };
  }
}
