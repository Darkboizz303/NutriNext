import { generateText, Output, NoObjectGeneratedError } from "ai";
import { z } from "zod";
import { createLovableAiGatewayProvider } from "./ai-gateway.server";
import { cleanConditions, conditionLabel, conditionPrompt, violatesConditions, type ConditionId } from "../data/conditions";

const MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-120b";

function num(n: unknown) {
  const v = Number(n);
  return Number.isFinite(v) && v >= 0 ? Math.round(v * 10) / 10 : 0;
}

function failure(error: unknown, fallback: string) {
  if (NoObjectGeneratedError.isInstance(error)) {
    return "The AI could not generate a valid response. Please try again.";
  }

  const message = error instanceof Error ? error.message : String(error ?? "");

  if (message.includes("429")) {
    return "Too many requests — try again in a moment.";
  }

  if (message.includes("402")) {
    return "AI usage limit reached. Please try again later.";
  }

  // Keep the real error visible during development.
  if (process.env.NODE_ENV !== "production" && message) {
    return `AI error: ${message.slice(0, 300)}`;
  }

  return fallback;
}

/* ---------------------------------------------------------------- item check */

export type ItemCheck =
  | { exists: false; reason: string }
  | { exists: true; name: string; note: string };

const ItemSchema = z.object({
  exists: z.boolean(),
  name: z.string(),
  note: z.string(),
});

export async function verifyItem(raw: string): Promise<ItemCheck> {
  const key = process.env.GROQ_API_KEY;

  if (!key) {
    return {
      exists: false,
      reason: "Item checking is unavailable right now.",
    };
  }

  const query = raw.trim().slice(0, 60);

  if (!query) {
    return {
      exists: false,
      reason: "Enter an item name.",
    };
  }

  const gateway = createLovableAiGatewayProvider(key);

  const prompt = `
A user typed this as a food ingredient or item they have at home:

"${query}"

Decide whether this is a real, recognizable edible ingredient,
food, spice, or drink.

If it is gibberish, a non-food object, a person, or not edible:
exists=false.

If it is real:
exists=true,
name=properly capitalized common name,
note=a short description of the item.

Keep the user's language where possible.
`.trim();

  try {
    const { output } = await generateText({
      model: gateway(MODEL),
      output: Output.object({
        schema: ItemSchema,
      }),
      abortSignal: AbortSignal.timeout(20_000),
      prompt,
    });

    if (!output?.exists || !output.name?.trim()) {
      return {
        exists: false,
        reason: `"${query}" does not look like a real food item.`,
      };
    }

    return {
      exists: true,
      name: output.name.trim().slice(0, 60),
      note: output.note.trim().slice(0, 80),
    };
  } catch (error) {
    console.error("verifyItem failed:", error);

    return {
      exists: false,
      reason: failure(
        error,
        "Could not check that item. Please try again.",
      ),
    };
  }
}

/* ---------------------------------------------------------------- meal plan */

export type MealSlot = "Breakfast" | "Lunch" | "Evening" | "Dinner";
const SLOTS: MealSlot[] = ["Breakfast", "Lunch", "Evening", "Dinner"];

// Share of the daily targets each slot should carry.
const SLOT_SHARE: Record<MealSlot, number> = {
  Breakfast: 0.25,
  Lunch: 0.35,
  Evening: 0.1,
  Dinner: 0.3,
};

const SLOT_TIME: Record<MealSlot, string> = {
  Breakfast: "8:00 AM",
  Lunch: "1:00 PM",
  Evening: "5:00 PM",
  Dinner: "8:00 PM",
};

export type PlanMeal = {
  meal: MealSlot;
  dish: string;
  portion: string;
  uses: string[];
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  time: string;
  note: string;
};

export type RankedItem = {
  name: string;
  healthScore: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  why: string;
};

export type Macros = {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
};

export type MealPlanResult =
  | { ok: false; reason: string }
  | {
      ok: true;
      plan: PlanMeal[];
      ranked: RankedItem[];
      missing: string[];
      summary: string;
      totals: Macros;
      targets: Macros;
      warnings: string[];
    };

export type PlanContext = {
  items: string[];
  diet: string;
  goal: string;
  bmi?: number;
  age?: number;
  gender?: string;
  calorieTarget: number;
  proteinTarget: number;
  carbsTarget: number;
  fatTarget: number;
  language: string;
  conditions?: ConditionId[];
};

/* ------------------------------------------------------------ diet rules */

const MEAT =
  /\b(chicken|mutton|lamb|goat|beef|pork|ham|bacon|sausage|salami|turkey|duck|fish|prawns?|shrimp|crab|lobster|salmon|tuna|sardines?|pomfret|rohu|hilsa|keema|meat|liver|squid|oyster)\b/i;
const EGG = /\b(eggs?|anda|omelette|omelet)\b/i;
const DAIRY =
  /\b(milk|curd|dahi|yogh?urt|paneer|ghee|butter|buttermilk|chaas|lassi|cheese|cream|khoa|mawa|whey|malai|raita|honey)\b/i;
const NOT_DAIRY = /\b(peanut|almond|cashew|soy|soya|coconut|cocoa|shea|apple|nut|oat|rice|cashew)\b/i;

function violatesDiet(text: string, diet: string): boolean {
  const d = diet.toLowerCase();
  if (d.includes("non")) return false;
  if (MEAT.test(text)) return true;
  if (d.includes("vegan")) {
    if (EGG.test(text)) return true;
    if (DAIRY.test(text) && !NOT_DAIRY.test(text)) return true;
  }
  if (d.includes("vegetarian") && !d.includes("egg") && EGG.test(text)) return true;
  return false;
}

// Things every kitchen has — the model may use these without them being in the pantry.
const STAPLES =
  /\b(salt|water|oil|turmeric|haldi|cumin|jeera|mustard|rai|hing|asafoetida|chilli|chili|pepper|coriander powder|dhania|garam masala|masala|curry leaves|lemon|ice|spices?|tadka|tempering|sugar|jaggery|ghee)\b/i;

/* --------------------------------------------------------------- helpers */

function norm(s: string) {
  return s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function stem(w: string) {
  return w.length > 3 ? w.replace(/(es|s)$/, "") : w;
}

function tokens(s: string) {
  return norm(s)
    .split(" ")
    .filter((w) => w.length > 1)
    .map(stem);
}

/** Map any free-text ingredient to the closest pantry item, or null. */
function matchPantry(text: string, pantry: string[]): string | null {
  const n = norm(text);
  if (!n) return null;
  const exact = pantry.find((p) => norm(p) === n);
  if (exact) return exact;

  const tt = new Set(tokens(text));
  let best: string | null = null;
  let bestScore = 0;
  for (const p of pantry) {
    const pt = tokens(p);
    if (!pt.length) continue;
    const hit = pt.filter((w) => tt.has(w)).length;
    if (!hit) continue;
    // fraction of the pantry item's words that appear in the text
    const score = hit / pt.length;
    if (score > bestScore || (score === bestScore && best && p.length < best.length)) {
      best = p;
      bestScore = score;
    }
  }
  return bestScore >= 0.5 ? best : null;
}

function slotOf(raw: string): MealSlot | null {
  const s = raw.toLowerCase();
  if (s.includes("break") || s.includes("morning")) return "Breakfast";
  if (s.includes("lunch") || s.includes("noon")) return "Lunch";
  if (s.includes("even") || s.includes("snack") || s.includes("tea")) return "Evening";
  if (s.includes("dinner") || s.includes("supper") || s.includes("night")) return "Dinner";
  return null;
}

const kcalFromMacros = (m: { protein: number; carbs: number; fat: number }) =>
  m.protein * 4 + m.carbs * 4 + m.fat * 9;

function sum(meals: Macros[]): Macros {
  const t = meals.reduce(
    (a, m) => ({
      calories: a.calories + m.calories,
      protein: a.protein + m.protein,
      carbs: a.carbs + m.carbs,
      fat: a.fat + m.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );
  return {
    calories: Math.round(t.calories),
    protein: Math.round(t.protein * 10) / 10,
    carbs: Math.round(t.carbs * 10) / 10,
    fat: Math.round(t.fat * 10) / 10,
  };
}

/* ---------------------------------------------------------------- schema */

// Defaults keep the schema tolerant of small omissions from the model.
const MealSchema = z.object({
  meal: z.string(),
  dish: z.string(),
  portion: z.string(),
  uses: z.array(z.string()),
  calories: z.coerce.number(),
  protein: z.coerce.number(),
  carbs: z.coerce.number(),
  fat: z.coerce.number(),
  note: z.string(),
});

const RankSchema = z.object({
  name: z.string(),
  healthScore: z.coerce.number(),
  calories: z.coerce.number(),
  protein: z.coerce.number(),
  carbs: z.coerce.number(),
  fat: z.coerce.number(),
  why: z.string(),
});

const PlanSchema = z.object({
  possible: z.boolean(),
  problem: z.string(),
  summary: z.string(),
  meals: z.array(MealSchema),
  ranked: z.array(RankSchema),
  missing: z.array(z.string()),
});

type RawPlan = z.infer<typeof PlanSchema>;

/* ---------------------------------------------------------------- prompts */

function goalGuidance(goal: string) {
  const g = goal.toLowerCase();
  if (g.includes("lose"))
    return "Weight LOSS: favour high-volume, high-fibre, high-protein dishes (dal, sprouts, vegetables, curd/eggs/lean meat if allowed). Keep oil to 1 tsp per dish, avoid refined-carb-heavy plates, and never drop protein below target to save calories.";
  if (g.includes("gain"))
    return "Weight GAIN: make dishes calorie-dense and protein-rich (bigger portions of grains and pulses, nuts, seeds, milk products or eggs if allowed, 1–2 tsp oil/ghee where diet allows). Reach the calorie target — do not undershoot.";
  return "Weight MAINTENANCE: balanced plates — roughly half vegetables/fibre, a quarter protein, a quarter whole grain.";
}

function budgetTable(t: Macros) {
  return SLOTS.map((s) => {
    const f = SLOT_SHARE[s];
    return `- ${s}: ~${Math.round(t.calories * f)} kcal, ~${Math.round(t.protein * f)} g protein, ~${Math.round(t.carbs * f)} g carbs, ~${Math.round(t.fat * f)} g fat`;
  }).join("\n");
}

function buildPrompt(ctx: PlanContext, pantry: string[], targets: Macros) {
  const conds = cleanConditions(ctx.conditions);
  const kidney = conds.includes("kidney");
  const body = [
    ctx.bmi !== undefined ? `BMI ${ctx.bmi.toFixed(1)}` : "",
    ctx.age !== undefined ? `age ${ctx.age}` : "",
    ctx.gender ? `gender ${ctx.gender}` : "",
  ]
    .filter(Boolean)
    .join(", ");

  return `
You are a registered Indian dietitian. Build ONE realistic day of eating (Breakfast, Lunch, Evening snack, Dinner) using ONLY the pantry below.

PANTRY (the only main ingredients allowed):
${pantry.join(", ")}

Always-available extras: salt, water, cooking oil, common dry spices, curry leaves, lemon.${
    /vegan/i.test(ctx.diet) ? " No ghee/butter (vegan)." : ""
  }

PERSON: ${ctx.diet}, goal: ${ctx.goal}${body ? `, ${body}` : ""}.
${goalGuidance(ctx.goal)}
${conditionPrompt(conds)}

DAILY TARGETS: ${targets.calories} kcal, ${targets.protein} g protein, ${targets.carbs} g carbs, ${targets.fat} g fat.
PER-MEAL BUDGET (stay within ±15%):
${budgetTable(targets)}

HARD RULES
1. Exactly 4 meals, one each for Breakfast, Lunch, Evening, Dinner.
2. Every main ingredient must come from the pantry. Put ONLY pantry items in "uses", spelled as in the pantry. Never invent paneer, chicken, eggs, potatoes, etc. that are not listed.
3. Strictly respect the diet (${ctx.diet}). Vegetarian = no meat/fish/egg. Vegan = also no dairy/honey/ghee. Eggetarian = eggs OK, no meat/fish.
4. Every dish MUST be a real, well-known dish that people actually cook and eat (e.g. dal-rice, vegetable khichdi, chilla, poha, sabzi-roti, sprout salad, raita). NEVER invent or mash up made-up combinations just to use more items. Sensible pairings only (not rice AND roti in one plate). Evening = a light snack or drink.
   "dish" MUST be the dish's standard name exactly as it appears on popular recipe sites/YouTube (e.g. "Moong Dal Khichdi", "Besan Chilla", "Aloo Gobi with Roti"). Never descriptive mashups like "Spinach Oats Paneer Bowl" or "Protein Power Plate". If you cannot name a real dish from the pantry, leave that meal out rather than invent one.
5. "portion" must give concrete quantities with household measures, e.g. "80 g dry rice (1 cup cooked) + 40 g dry moong dal + 150 g mixed veg + 1 tsp oil". Work out calories/protein/carbs/fat FROM these quantities using standard Indian food-composition values (IFCT/USDA), and make calories ≈ 4×protein + 4×carbs + 9×fat.
6. You do NOT need to use every pantry item. Pick only the items that fit real, sensible dishes and leave the rest unused — an unused item is fine, a fake dish is not. Vary the plan: do not repeat the same main dish in consecutive meals unless the pantry is tiny.
${kidney ? "7. Daily totals must land within ±10% of the calorie target. Do NOT try to reach the protein target (kidney disease): keep protein moderate." : "7. Daily totals must land within ±10% of the calorie target and reach ≥90% of the protein target. If the pantry truly cannot do it, get as close as possible and say so in \"summary\"."}
8. Do not present deep-fried or sugary items as healthy. Prefer steamed, boiled, roasted, sautéed.
9. "note": one short practical tip (≤ 110 chars): cooking method, pairing, or why it fits the goal.
10. "ranked": score EVERY pantry item 0–100 for healthiness for THIS person's goal (whole, fibre/protein/micronutrient-rich, minimally processed = high; refined, sugary, high sat-fat = low). Give calories/protein/carbs/fat for a typical single serving and a ≤ 90 char reason. Order best first.
11. "missing": up to 4 cheap, diet-compliant items (not already in the pantry) that would most improve this plan — prioritise whatever the plan is short on (protein, fibre, greens).
12. If the pantry cannot make 4 sensible meals even with staples, set possible=false and explain in "problem".
13. "summary": 1–2 sentences on how the day meets the goal.${conds.length ? "\n14. The plan MUST respect the HEALTH CONDITIONS above: never include a forbidden ingredient, and keep oil, salt and sugar low." : ""}

${ctx.language === "Hindi" ? "Write dish names, notes, summary, reasons and portions in Hindi (Devanagari). Keep every entry in \"uses\" and \"ranked.name\" EXACTLY as written in the pantry." : ""}

Return ONLY the structured object.
`.trim();
}

function repairPrompt(
  ctx: PlanContext,
  pantry: string[],
  targets: Macros,
  previous: PlanMeal[],
  issues: string[],
) {
  return `
${buildPrompt(ctx, pantry, targets)}

--- REVISION REQUIRED ---
Your previous plan had these problems:
${issues.map((i) => `- ${i}`).join("\n")}

Previous plan:
${JSON.stringify(
  previous.map((m) => ({
    meal: m.meal,
    dish: m.dish,
    portion: m.portion,
    uses: m.uses,
    calories: m.calories,
    protein: m.protein,
    carbs: m.carbs,
    fat: m.fat,
  })),
)}

Fix every problem. Keep dishes that were fine; change portions (and if needed the dish) so each meal and the day meet the budgets. Re-derive the numbers from the new quantities. Return the full corrected object (meals, ranked, missing, summary).
`.trim();
}

/* ------------------------------------------------------------ validation */

type Checked = {
  meals: PlanMeal[];
  issues: string[];
  error: number; // 0 = perfect; used to pick the better attempt
  totals: Macros;
};

function checkPlan(raw: RawPlan, pantry: string[], diet: string, targets: Macros, conds: ConditionId[] = []): Checked {
  const issues: string[] = [];
  const bySlot = new Map<MealSlot, PlanMeal[]>();

  for (const m of raw.meals) {
    const slot = slotOf(m.meal);
    const dish = m.dish.trim().slice(0, 80);
    if (!slot || !dish) continue;

    let protein = Math.max(0, num(m.protein));
    let carbs = Math.max(0, num(m.carbs));
    let fat = Math.max(0, num(m.fat));
    let calories = Math.max(0, Math.round(num(m.calories)));

    // Macros are what the model derives from quantities; make calories consistent with them.
    const derived = kcalFromMacros({ protein, carbs, fat });
    if (derived > 0 && (calories === 0 || Math.abs(calories - derived) / derived > 0.12)) {
      calories = Math.round(derived);
    }
    if (calories === 0 || calories > 1600) {
      issues.push(`${slot}: "${dish}" has unrealistic nutrition (${calories} kcal).`);
      continue;
    }

    const uses: string[] = [];
    let foreign = 0;
    for (const u of m.uses) {
      const hit = matchPantry(u, pantry);
      if (hit) {
        if (!uses.includes(hit)) uses.push(hit);
      } else if (!STAPLES.test(u)) {
        foreign++;
      }
    }

    if (violatesDiet(`${dish} ${m.portion} ${m.uses.join(" ")}`, diet)) {
      issues.push(`${slot}: "${dish}" breaks the ${diet} diet.`);
      continue;
    }
    const breach = violatesConditions(`${dish} ${m.portion} ${m.uses.join(" ")}`, conds);
    if (breach) {
      issues.push(`${slot}: "${dish}" is not suitable for ${conditionLabel(breach)}.`);
      continue;
    }
    if (uses.length === 0 || foreign > 0) {
      issues.push(
        `${slot}: "${dish}" ${foreign > 0 ? "uses ingredients that are not in the pantry" : "uses no pantry items"}.`,
      );
      continue;
    }

    const meal: PlanMeal = {
      meal: slot,
      dish,
      portion: m.portion.trim().slice(0, 200),
      uses: uses.slice(0, 10),
      calories,
      protein: Math.round(protein * 10) / 10,
      carbs: Math.round(carbs * 10) / 10,
      fat: Math.round(fat * 10) / 10,
      time: SLOT_TIME[slot],
      note: m.note.trim().slice(0, 140),
    };
    bySlot.set(slot, [...(bySlot.get(slot) ?? []), meal]);
  }

  // One dish per slot: keep the one closest to that slot's calorie budget.
  const meals: PlanMeal[] = [];
  for (const slot of SLOTS) {
    const list = bySlot.get(slot);
    if (!list?.length) {
      issues.push(`${slot} is missing.`);
      continue;
    }
    const budget = targets.calories * SLOT_SHARE[slot];
    list.sort((a, b) => Math.abs(a.calories - budget) - Math.abs(b.calories - budget));
    const pick = list[0];
    meals.push(pick);

    const dev = (pick.calories - budget) / budget;
    if (Math.abs(dev) > 0.3) {
      issues.push(
        `${slot}: ${pick.calories} kcal vs budget ~${Math.round(budget)} kcal — ${dev > 0 ? "reduce" : "increase"} the portion.`,
      );
    }
  }

  // Variety: same dish twice.
  const seen = new Set<string>();
  for (const m of meals) {
    const k = norm(m.dish);
    if (seen.has(k)) issues.push(`"${m.dish}" is repeated — vary the dishes.`);
    seen.add(k);
  }

  const totals = sum(meals);
  const calErr = Math.abs(totals.calories - targets.calories) / targets.calories;
  const proteinShort = Math.max(0, 1 - totals.protein / targets.protein);
  if (meals.length === 4) {
    if (calErr > 0.1) {
      issues.push(
        `Daily total is ${totals.calories} kcal vs target ${targets.calories} kcal — ${totals.calories > targets.calories ? "reduce" : "increase"} portions by about ${Math.round(Math.abs(totals.calories - targets.calories))} kcal.`,
      );
    }
    if (proteinShort > 0.1 && !conds.includes("kidney")) {
      issues.push(
        `Protein is ${totals.protein} g vs target ${targets.protein} g — add or increase protein-rich pantry items (dal, pulses, soy, curd, eggs, etc. as allowed).`,
      );
    }
  }

  const error =
    (4 - meals.length) * 2 +
    calErr +
    proteinShort +
    issues.filter((i) => /breaks|not suitable|not in the pantry|no pantry|unrealistic/.test(i)).length;

  return { meals, issues, error, totals };
}

function cleanRanked(raw: RawPlan, pantry: string[], diet: string): RankedItem[] {
  const out = new Map<string, RankedItem>();
  for (const r of raw.ranked) {
    const name = matchPantry(r.name, pantry);
    if (!name || out.has(name)) continue;
    const protein = Math.max(0, num(r.protein));
    const carbs = Math.max(0, num(r.carbs));
    const fat = Math.max(0, num(r.fat));
    const derived = kcalFromMacros({ protein, carbs, fat });
    let calories = Math.max(0, Math.round(num(r.calories)));
    if (derived > 0 && (calories === 0 || Math.abs(calories - derived) / derived > 0.25)) {
      calories = Math.round(derived);
    }
    out.set(name, {
      name,
      healthScore: Math.max(0, Math.min(100, Math.round(num(r.healthScore)))),
      calories,
      protein: Math.round(protein * 10) / 10,
      carbs: Math.round(carbs * 10) / 10,
      fat: Math.round(fat * 10) / 10,
      why: r.why.trim().slice(0, 100),
    });
  }
  void diet;
  return [...out.values()].sort((a, b) => b.healthScore - a.healthScore);
}

/* ------------------------------------------------------------- generation */

async function callModel(
  gateway: ReturnType<typeof createLovableAiGatewayProvider>,
  prompt: string,
): Promise<RawPlan | null> {
  // Groq strict JSON validation rejects this large object, so request raw JSON and validate it ourselves.
  // Fallback: Groq's strict JSON validation sometimes rejects long objects; ask for raw JSON and parse it ourselves.
  const { text, finishReason, usage } = await generateText({
    model: gateway(MODEL),
    temperature: 0.3,
    abortSignal: AbortSignal.timeout(55_000),
        providerOptions: {
      groq: {
        max_completion_tokens: 6000,
        ...(MODEL.includes("gpt-oss") ? { reasoningEffort: "low" } : {}),
      },
    },
    prompt: `${prompt}\n\nRespond with ONLY one JSON object with keys: possible (boolean), problem (string), summary (string), meals (array of {meal, dish, portion, uses (string[]), calories, protein, carbs, fat, note}), ranked (array of {name, healthScore, calories, protein, carbs, fat, why}), missing (string[]). No markdown.`,
  });
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) { console.warn("Plan text had no JSON:", finishReason, JSON.stringify(usage), text.slice(0, 200)); return null; }
   let json: unknown;
  try {
    json = JSON.parse(text.slice(start, end + 1));
  } catch {
    console.warn("Plan JSON was malformed:", text.slice(0, 200));
    return null;
  }
  const parsed = PlanSchema.safeParse(json);
  if (!parsed.success) console.warn("Plan JSON did not match:", parsed.error.issues.slice(0, 3));
  return parsed.success ? parsed.data : null;
}

export async function buildMealPlan(input: PlanContext): Promise<MealPlanResult> {
  const key = process.env.GROQ_API_KEY;
  if (!key) return { ok: false, reason: "Meal planning is unavailable right now." };

  // 1. Clean + dedupe the pantry.
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const i of input.items) {
    const v = String(i).replace(/\s+/g, " ").trim().slice(0, 60);
    const k = norm(v);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    cleaned.push(v);
  }
  if (cleaned.length < 4) {
    return { ok: false, reason: "Add 4 or more different items to create a customized plan." };
  }

  // 2. Drop pantry items that break the diet (and tell the user).
  const warnings: string[] = [];
  const conds = cleanConditions(input.conditions);
  const afterDiet = cleaned.filter((i) => !violatesDiet(i, input.diet));
  const droppedDiet = cleaned.filter((i) => !afterDiet.includes(i));
  const droppedCond = afterDiet.filter((i) => violatesConditions(i, conds));
  const pantry = afterDiet.filter((i) => !droppedCond.includes(i)).slice(0, 60);
  if (droppedDiet.length) {
    warnings.push(`Skipped for your ${input.diet} diet: ${droppedDiet.slice(0, 6).join(", ")}.`);
  }
  if (droppedCond.length) {
    warnings.push(`Skipped for your health conditions: ${droppedCond.slice(0, 6).join(", ")}.`);
  }
  if (pantry.length < 4) {
    return {
      ok: false,
      reason: `Only ${pantry.length} of your items fit your diet${conds.length ? " and health conditions" : ""}. Add at least 4 suitable items.`,
    };
  }

  const targets: Macros = {
    calories: Math.round(input.calorieTarget),
    protein: Math.round(input.proteinTarget),
    carbs: Math.round(input.carbsTarget),
    fat: Math.round(input.fatTarget),
  };

  const gateway = createLovableAiGatewayProvider(key);

  try {
    // 3. First attempt (one quick retry on a transient failure).
    let first: RawPlan | null = null;
    try {
      first = await callModel(gateway, buildPrompt(input, pantry, targets));
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (msg.includes("402") || msg.includes("429")) throw e;
      console.warn("buildMealPlan first attempt failed, retrying:", e);
      first = await callModel(gateway, buildPrompt(input, pantry, targets));
    }
    if (!first) return { ok: false, reason: "Could not build a plan. Please try again." };

    if (!first.possible) {
      return {
        ok: false,
        reason:
          first.problem.trim().slice(0, 200) ||
          "A full day can't be made from these items. Please add more.",
      };
    }

    let raw = first;
    let checked = checkPlan(first, pantry, input.diet, targets, conds);

    // 4. Self-repair pass if the plan misses targets or breaks rules.
    if (checked.issues.length > 0) {
      try {
        const fixedRaw = await callModel(
          gateway,
          repairPrompt(input, pantry, targets, checked.meals, checked.issues),
        );
        if (fixedRaw?.possible) {
          const fixed = checkPlan(fixedRaw, pantry, input.diet, targets, conds);
          if (fixed.error < checked.error) {
            raw = fixedRaw;
            checked = fixed;
          }
        }
      } catch (e) {
        console.warn("buildMealPlan repair pass failed, using first plan:", e);
      }
    }

    if (checked.meals.length < 2) {
      return {
        ok: false,
        reason:
          "Couldn't build reliable meals from these items. Try adding a few more (a grain, a pulse, a vegetable).",
      };
    }

    // 5. Honest warnings about what the final plan doesn't achieve.
    const { totals } = checked;
    if (checked.meals.length < 4) {
      warnings.push("Some meals couldn't be made from your items — add more variety to fill the day.");
    } else {
      const calErr = (totals.calories - targets.calories) / targets.calories;
      if (Math.abs(calErr) > 0.1) {
        warnings.push(
          `Plan is ${Math.abs(Math.round(calErr * 100))}% ${calErr > 0 ? "above" : "below"} your calorie target — your items limit how close it can get.`,
        );
      }
      if (!conds.includes("kidney") && totals.protein < targets.protein * 0.9) {
        warnings.push(
          `Protein reaches ${Math.round(totals.protein)} g of ${targets.protein} g — see “Worth buying next” for protein boosters.`,
        );
      }
    }

    if (conds.length) {
      warnings.push(
        conds.includes("kidney")
          ? "Kidney disease: protein is kept moderate here. Please follow your doctor's or dietitian's plan."
          : "This plan follows your health conditions as general guidance, not medical advice. Please follow your doctor's or dietitian's plan.",
      );
    }

    const missing = raw.missing
      .map((m) => String(m).trim().slice(0, 40))
      .filter((m) => m && !matchPantry(m, pantry) && !violatesDiet(m, input.diet) && !violatesConditions(m, conds))
      .slice(0, 4);

    return {
      ok: true,
      plan: checked.meals,
      ranked: cleanRanked(raw, pantry, input.diet),
      missing,
      summary: raw.summary.trim().slice(0, 400),
      totals,
      targets,
      warnings,
    };
  } catch (error) {
    console.error("buildMealPlan failed:", error);
    return { ok: false, reason: failure(error, "Meal planning failed. Please try again.") };
  }
}

/* ---------------------------------------------------------------- recipe */
/* ---------------------------------------------------------------- recipe */

export type RecipeVideo = { url: string; title: string; channel: string } | null;

export type RecipeStep = { text: string; image: string | null };
export type RecipePart = {
  name: string;
  image: string | null;
  ingredients: string[];
  steps: RecipeStep[];
  video: RecipeVideo;
};
export type RecipeResult =
  | { ok: false; reason: string }
  | {
      ok: true;
      title: string;
      image: string | null;
      prep: string;
      time: string;
      difficulty: string;
      calories: number | null;
      parts: RecipePart[];
      note: string;
    };

const RecipeSchema = z.object({
  real: z.boolean().optional(),
  title: z.string().optional(),
  imageQuery: z.string().optional(),
  prep: z.string().optional(),
  time: z.string().optional(),
  difficulty: z.string().optional(),
  calories: z.coerce.number().optional(),
  note: z.string().optional(),
  parts: z.array(
    z.object({
      name: z.string(),
      imageQuery: z.string().optional(),
      ingredients: z.array(z.string()).optional(),
      steps: z.array(z.object({ text: z.string(), visual: z.string().optional() })),
    }),
  ),
});
/** Well-known, reliable cooking channels (lower-case match on channel name). */
const TRUSTED_CHANNELS = [
  "hebbars kitchen", "hebbar's kitchen", "ranveer brar", "sanjeev kapoor",
  "kabita's kitchen", "kabitas kitchen", "nisha madhulika", "cookingshooking",
  "your food lab", "kunal kapur", "masala kitchen", "rajshri food", "vahrehvah",
  "get curried", "bharatzkitchen", "bharatz kitchen", "ministry of curry",
  "manjula's kitchen", "dassana", "spice eats", "home cooking show",
  "variety vlogs", "food fusion", "tasty", "joshua weissman", "babish",
  "bon appétit", "bon appetit", "food wishes", "gordon ramsay", "jamie oliver",
  "nyt cooking", "pooja's cookery", "shivesh bhatia", "meghna's food magic",
  "cook with parul", "madhura's recipe", "chef harpal", "kitchen with amna",
];

function isTrusted(channel: string) {
  const c = channel.toLowerCase().trim();
  return c.length > 0 && TRUSTED_CHANNELS.some((t) => c.includes(t));
}

async function findRecipeVideo(dish: string, language: string): Promise<RecipeVideo> {
  const q = `${dish} recipe ${language === "Hindi" ? "in hindi" : "in english"}`;
  try {
    const res = await fetch(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&hl=en`,
          {
        headers: { "Accept-Language": "en-US,en;q=0.9", "User-Agent": "Mozilla/5.0" },
        signal: AbortSignal.timeout(4000),
      },
    );
    if (!res.ok) return null;
    const html = await res.text();
    const m = html.match(/var ytInitialData = (\{.+?\});<\/script>/s);
    if (!m) return null;
    const data = JSON.parse(m[1]);
    const found: { id: string; title: string; channel: string }[] = [];
    const walk = (n: unknown) => {
      if (!n || typeof n !== "object" || found.length > 40) return;
      const o = n as Record<string, any>;
      if (o.videoRenderer?.videoId) {
        const v = o.videoRenderer;
        found.push({
          id: String(v.videoId),
          title: String(v.title?.runs?.[0]?.text ?? dish),
          channel: String(v.ownerText?.runs?.[0]?.text ?? ""),
        });
        return;
      }
      for (const k in o) walk(o[k]);
    };
    walk(data);
    const words = dish.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
    const hit = found.find(
      (v) =>
        isTrusted(v.channel) &&
        (words.length === 0 || words.some((w) => v.title.toLowerCase().includes(w))),
    );
    if (!hit) return null;
    return { url: `https://www.youtube.com/watch?v=${hit.id}`, title: hit.title, channel: hit.channel };
  } catch (e) {
    console.error("findRecipeVideo failed:", e);
    return null;
  }
}

const imageCache = new Map<string, string | null>();

/** Finds a relevant photo on Wikipedia/Wikimedia for a dish, ingredient or cooking action. */
async function findImage(query: string): Promise<string | null> {
  const q = query.trim().slice(0, 60);
  if (!q) return null;
  const key = q.toLowerCase();
  if (imageCache.has(key)) return imageCache.get(key)!;
  try {
    const url =
      "https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=6&prop=pageimages&piprop=thumbnail&pithumbsize=640&gsrsearch=" +
      encodeURIComponent(q);
    const res = await fetch(url, {
      headers: { "User-Agent": "NutriNext/1.1 (recipe images)" },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      query?: { pages?: Record<string, { index?: number; title?: string; thumbnail?: { source?: string } }> };
    };
    const pages = Object.values(data.query?.pages ?? {}).sort((a, b) => (a.index ?? 9) - (b.index ?? 9));
    // Only accept a photo whose article title actually mentions the food/technique (no random images).
    const words = key.split(/[^a-z]+/).filter((w) => w.length > 2 && !["with", "and", "the", "recipe"].includes(w));
    const relevant = (title = "") => {
      const tl = title.toLowerCase();
      if (!words.length) return false;
      const hits = words.filter((w) => new RegExp(`\\b${w.replace(/s$/, "")}s?\\b`).test(tl)).length;
      return hits >= Math.ceil(words.length / 2);
    };
    const src = pages.find((p) => p.thumbnail?.source && relevant(p.title))?.thumbnail?.source ?? null;
    imageCache.set(key, src);
    return src;
  } catch {
    return null;
  }
}

export async function getRecipeSteps(
  dish: string,
  items: string[],
  language: string,
  plan?: { uses?: string[]; portion?: string; finder?: boolean; cheat?: boolean; diet?: string; meal?: string; conditions?: ConditionId[] },
): Promise<RecipeResult> {
  const key = process.env.GROQ_API_KEY;
  if (!key) return { ok: false, reason: "Recipes are unavailable right now." };
  const gateway = createLovableAiGatewayProvider(key);

  const name = dish.trim().slice(0, 80);
  const available = items.map((i) => String(i).trim()).filter(Boolean).slice(0, 60);
  const finder = !!plan?.finder;
  const conds = cleanConditions(plan?.conditions);

  const prompt = `
Write a practical, visual cooking guide for: "${name}".
${finder
    ? `The user searched for this dish in a recipe finder.${plan?.meal ? ` Meal: ${plan.meal}.` : ""}${plan?.diet ? ` Diet: ${plan.diet} — never use ingredients that break it.` : ""}
${plan?.cheat ? "Today is the user's CHEAT DAY: indulgent dishes (burger, pizza, dessert...) are fine — give the classic recipe, do not make it 'healthy'." : "Prefer a home-style, balanced version."}
${available.length ? `Ingredients the user has (use them where sensible, other common ingredients are allowed): ${available.join(", ")}` : ""}
If "${name}" is not a real food or dish (gibberish, an object...), set real=false and parts=[].`
    : `This meal comes from the user's own meal plan, so ALWAYS give a recipe (real=true).
Available ingredients: ${available.join(", ")}${plan?.uses?.length ? `\nIngredients chosen: ${plan.uses.join(", ")}` : ""}${plan?.portion ? `\nPortion: ${plan.portion}` : ""}
Stay within the available ingredients (salt, water, oil, basic spices allowed).`}
${conditionPrompt(conds)}${conds.length ? "\nHealth conditions ALWAYS take priority, even on a cheat day: adapt or swap ingredients so the recipe is suitable (for example less oil, salt or sugar, or a sugar-free or gluten-free version) and mention the key change in note." : ""}

Rules:
- Split the meal into its separate dishes as "parts" (e.g. "Moong Dal Tadka with Rice" -> parts "Moong Dal Tadka" and "Steamed Rice"). A single dish has exactly one part. Never merge unrelated instructions.
- Each part: ingredients with clear measurements (e.g. "1 cup moong dal"), and 4 to 8 short steps with heat and timing.
- For 1 to 3 key steps per part, set "visual" to a short ENGLISH photo search term showing that step's food or technique (e.g. "tadka tempering", "dosa batter"); otherwise "".
- imageQuery fields: the common ENGLISH dish name, for photo search.
- prep = preparation time, time = cooking time, difficulty = Easy / Medium / Hard, calories = approx kcal per serving.
- note = one short friendly tip.
${language === "Hindi" ? "- Write title, names, ingredients, steps and note in Hindi (Devanagari). Keep imageQuery and visual in English." : ""}

Respond with ONLY one JSON object: {"real": boolean, "title": string, "imageQuery": string, "prep": string, "time": string, "difficulty": string, "calories": number, "note": string, "parts": [{"name": string, "imageQuery": string, "ingredients": string[], "steps": [{"text": string, "visual": string}]}]}. No markdown.
`.trim();

  try {
    const { text } = await generateText({
      model: gateway(MODEL),
      temperature: 0.3,
      abortSignal: AbortSignal.timeout(50_000),
      providerOptions: {
        groq: {
          max_completion_tokens: 4000,
          ...(MODEL.includes("gpt-oss") ? { reasoningEffort: "low" } : {}),
        },
      },
      prompt,
    });
    const s = text.indexOf("{");
    const e = text.lastIndexOf("}");
    if (s < 0 || e <= s) return { ok: false, reason: "Could not load the recipe. Please try again." };
    let json: unknown;
    try {
      json = JSON.parse(text.slice(s, e + 1));
    } catch {
      return { ok: false, reason: "Could not load the recipe. Please try again." };
    }
    const parsed = RecipeSchema.safeParse(json);
    if (!parsed.success) return { ok: false, reason: "Could not load the recipe. Please try again." };
    const out = parsed.data;
    if (finder && out.real === false) {
      return { ok: false, reason: `We couldn't find a real dish called "${name}". Try another name.` };
    }

    const rawParts = out.parts
      .filter((p) => p.name?.trim() && p.steps?.length)
      .slice(0, 5)
      .map((p) => ({
        name: p.name.trim().slice(0, 60),
        imageQuery: (p.imageQuery || p.name).trim(),
        ingredients: (p.ingredients ?? []).map((x) => String(x).trim().slice(0, 80)).filter(Boolean).slice(0, 16),
        steps: p.steps
          .map((st) => ({ text: String(st.text).trim().slice(0, 260), visual: (st.visual ?? "").trim() }))
          .filter((st) => st.text)
          .slice(0, 10),
      }));
    if (!rawParts.length) return { ok: false, reason: "Could not load the cooking steps. Please try again." };

    const heroQuery = (out.imageQuery || name).trim();
    const [image, parts] = await Promise.all([
      findImage(heroQuery),
      Promise.all(
        rawParts.map(async (p) => {
          let visuals = 0;
          const [img, video, steps] = await Promise.all([
            findImage(p.imageQuery),
            findRecipeVideo(rawParts.length > 1 ? p.imageQuery : name, language),
            Promise.all(
              p.steps.map(async (st) => {
                if (!st.visual || visuals >= 3) return { text: st.text, image: null };
                visuals++;
                return { text: st.text, image: await findImage(st.visual) };
              }),
            ),
          ]);
          return { name: p.name, image: img, ingredients: p.ingredients, steps, video } satisfies RecipePart;
        }),
      ),
    ]);
    // Avoid showing the same photo on every step.
    const seen = new Set<string>([image ?? ""]);
    for (const p of parts) {
      for (const st of p.steps) {
        if (st.image && seen.has(st.image)) st.image = null;
        else if (st.image) seen.add(st.image);
      }
    }

    return {
      ok: true,
      title: (out.title || name).trim().slice(0, 80),
      image: image ?? parts[0]?.image ?? null,
      prep: String(out.prep ?? "").slice(0, 20),
      time: String(out.time ?? "20 min").slice(0, 20),
      difficulty: String(out.difficulty ?? "Easy").slice(0, 12),
      calories: typeof out.calories === "number" && out.calories > 0 ? Math.round(out.calories) : null,
      parts,
      note: String(out.note ?? "").slice(0, 200),
    };
  } catch (error) {
    console.error("getRecipeSteps failed:", error);
    return { ok: false, reason: failure(error, "Could not load the steps. Please try again.") };
  }
}
