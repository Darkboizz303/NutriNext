// Scans a photo of food with Google Gemini and returns the foods it sees with their nutrition.
// Uses plain fetch (no extra dependency). The API key is read from the GEMINI_API_KEY environment variable
// on the server only; it is never sent to the browser.

export type PhotoFoodItem = {
  name: string;
  serving: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  emoji: string;
};

export type PhotoAnalysis = { ok: true; items: PhotoFoodItem[] } | { ok: false; reason: string };

const DEFAULT_MODEL = "gemini-2.5-flash";
const MAX_ITEMS = 8;

const PROMPT = [
  "You are a nutrition expert. Look at this photo and identify every distinct food, dish or drink that a person is about to eat or drink.",
  "If the photo does not clearly show food or drink (a person, an object, a screenshot, a blurry or empty picture), set isFood=false and return an empty items list.",
  "Otherwise set isFood=true and return one entry per distinct food (maximum 8). Do not split one dish into its ingredients (e.g. return 'Dal Tadka', not lentils + ghee).",
  "For each food estimate the portion that is VISIBLE in the photo (use plates, bowls and hands for scale) and give nutrition for exactly that portion.",
  "`serving` = a short human description of that portion, e.g. '1 bowl (200 g)', '2 pieces', '1 plate (300 g)'.",
  "`calories` in kcal; `protein`, `carbs`, `fat` in grams (numbers only). Use realistic values based on standard nutrition data, especially for Indian dishes.",
  "`name` = properly capitalised common name. `emoji` = one food emoji.",
].join("\n");

const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    isFood: { type: "BOOLEAN" },
    items: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          name: { type: "STRING" },
          serving: { type: "STRING" },
          calories: { type: "NUMBER" },
          protein: { type: "NUMBER" },
          carbs: { type: "NUMBER" },
          fat: { type: "NUMBER" },
          emoji: { type: "STRING" },
        },
        required: ["name", "serving", "calories", "protein", "carbs", "fat", "emoji"],
      },
    },
  },
  required: ["isFood", "items"],
};

const num = (n: unknown) => {
  const v = Number(n);
  return Number.isFinite(v) && v >= 0 ? Math.round(v * 10) / 10 : 0;
};

/** Cleans up one item from the AI. Returns null when it is unusable or unrealistic. */
export function cleanPhotoItem(raw: unknown): PhotoFoodItem | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const name = typeof r.name === "string" ? r.name.trim().slice(0, 60) : "";
  if (!name) return null;

  const protein = num(r.protein);
  const carbs = num(r.carbs);
  const fat = num(r.fat);
  let calories = Math.round(num(r.calories));
  // Calories should roughly match 4·protein + 4·carbs + 9·fat; trust the macros when they disagree a lot.
  const derived = Math.round(protein * 4 + carbs * 4 + fat * 9);
  if (derived > 0 && (calories === 0 || Math.abs(calories - derived) > Math.max(20, derived * 0.25))) calories = derived;
  if (calories > 3000 || protein > 250 || carbs > 500 || fat > 250) return null;

  const serving = typeof r.serving === "string" && r.serving.trim() ? r.serving.trim().slice(0, 60) : "1 serving";
  const emoji = typeof r.emoji === "string" && r.emoji.trim() ? r.emoji.trim().slice(0, 4) : "🍽️";
  return { name, serving, calories, protein, carbs, fat, emoji };
}

/** Turns Gemini's JSON text answer into a PhotoAnalysis. Exported for tests. */
export function parsePhotoAnswer(text: string): PhotoAnalysis {
  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, reason: "Couldn't read the AI's answer. Please try another photo." };
  }
  if (!data || data.isFood === false || !Array.isArray(data.items)) {
    return { ok: false, reason: "We couldn't spot any food in that photo. Try a clearer, closer picture." };
  }
  const items = data.items.map(cleanPhotoItem).filter((x: PhotoFoodItem | null): x is PhotoFoodItem => !!x).slice(0, MAX_ITEMS);
  if (items.length === 0) {
    return { ok: false, reason: "We couldn't spot any food in that photo. Try a clearer, closer picture." };
  }
  return { ok: true, items };
}

export async function analyzeFoodPhoto(
  imageBase64: string,
  mimeType: string,
  fetchImpl: typeof fetch = fetch,
): Promise<PhotoAnalysis> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return { ok: false, reason: "Photo scanning isn't set up yet (missing GEMINI_API_KEY)." };

  const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;
  const generationConfig: Record<string, unknown> = {
    temperature: 0.2,
    maxOutputTokens: 2048,
    responseMimeType: "application/json",
    responseSchema: RESPONSE_SCHEMA,
  };
  // Photo recognition does not need "thinking"; switching it off makes answers faster and cheaper.
  if (/2\.5-flash/.test(model)) generationConfig.thinkingConfig = { thinkingBudget: 0 };

  try {
    const res = await fetchImpl(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: PROMPT }, { inline_data: { mime_type: mimeType, data: imageBase64 } }] }],
        generationConfig,
      }),
      signal: AbortSignal.timeout(30_000),
    });

    if (!res.ok) {
      if (res.status === 429) return { ok: false, reason: "Too many requests right now — please try again in a minute." };
      if (res.status === 401 || res.status === 403) return { ok: false, reason: "Photo scanning isn't available right now (the API key was rejected)." };
      if (res.status === 400) return { ok: false, reason: "That photo couldn't be processed. Try a different one." };
      return { ok: false, reason: "Photo scanning failed. Please try again." };
    }

    const json: any = await res.json();
    if (json?.promptFeedback?.blockReason) {
      return { ok: false, reason: "That photo couldn't be analysed. Try a different one." };
    }
    const parts = json?.candidates?.[0]?.content?.parts;
    const text = Array.isArray(parts) ? parts.map((p: any) => (typeof p?.text === "string" ? p.text : "")).join("") : "";
    if (!text) return { ok: false, reason: "We couldn't read that photo. Try a clearer one." };
    return parsePhotoAnswer(text);
  } catch (error) {
    const timedOut = error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
    return { ok: false, reason: timedOut ? "That took too long. Please try again." : "Photo scanning failed. Check your connection and try again." };
  }
}
