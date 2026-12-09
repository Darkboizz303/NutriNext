import { describe, it, expect, afterEach } from "vitest";
import { analyzeFoodPhoto, cleanPhotoItem, modelCandidates, parsePhotoAnswer } from "../lib/photo-food.server.ts";
import { findSavedFood, groupScannedItems, photoFoodKey } from "../lib/photo-food.ts";

const ok = (body: unknown, status = 200) => async () => new Response(JSON.stringify(body), { status });
const gemini = (text: string) => ({ candidates: [{ content: { parts: [{ text }] } }] });

describe("photo food scanning", () => {
  afterEach(() => {
    delete process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_MODEL;
  });

  it("parses a good answer", () => {
    const r = parsePhotoAnswer(
      JSON.stringify({ isFood: true, items: [{ name: " Dal Tadka ", serving: "1 bowl", calories: 190, protein: 10, carbs: 25, fat: 5.5, emoji: "🍲" }] }),
    );
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.items[0]).toMatchObject({ name: "Dal Tadka", calories: 190 });
  });

  it("rejects non-food and broken answers", () => {
    expect(parsePhotoAnswer(JSON.stringify({ isFood: false, items: [] })).ok).toBe(false);
    expect(parsePhotoAnswer("not json").ok).toBe(false);
    expect(parsePhotoAnswer(JSON.stringify({ isFood: true, items: [] })).ok).toBe(false);
  });

  it("parses Gemini JSON wrapped in markdown fences", () => {
    const text = "```json\n" + JSON.stringify({
      isFood: true,
      items: [{ name: "Poha", serving: "1 bowl", calories: 250, protein: 6, carbs: 44, fat: 6, emoji: "🍲" }],
    }) + "\n```";
    const result = parsePhotoAnswer(text);
    expect(result.ok).toBe(true);
  });

  it("uses the configured Gemini model followed by a current stable fallback", () => {
    process.env.GEMINI_MODEL = "my-gemini-model";
    expect(modelCandidates()).toEqual(["my-gemini-model", "gemini-3.1-flash-lite", "gemini-3.6-flash", "gemini-3.5-flash-lite"]);
    process.env.GEMINI_MODEL = "gemini-3.1-flash-lite";
    expect(modelCandidates()).toEqual(["gemini-3.1-flash-lite", "gemini-3.6-flash", "gemini-3.5-flash-lite"]);
  });

  it("reuses saved-food identity despite case and spacing differences", () => {
    expect(photoFoodKey({ name: " Dal  Tadka ", serving: "1 BOWL", calories: 190 })).toBe(
      photoFoodKey({ name: "dal tadka", serving: "1 bowl", calories: 190 }),
    );
    expect(photoFoodKey({ name: "Dal Tadka", serving: "2 bowls", calories: 190 })).not.toBe(
      photoFoodKey({ name: "Dal Tadka", serving: "1 bowl", calories: 190 }),
    );
  });

  it("fixes calories that disagree with the macros and drops absurd items", () => {
    const fixed = cleanPhotoItem({ name: "Rice", serving: "1 bowl", calories: 10, protein: 4, carbs: 45, fat: 1 });
    expect(fixed?.calories).toBe(4 * 4 + 45 * 4 + 9);
    expect(cleanPhotoItem({ name: "Bomb", serving: "x", calories: 9000, protein: 300, carbs: 900, fat: 400 })).toBeNull();
    expect(cleanPhotoItem({ name: "", serving: "x", calories: 1, protein: 1, carbs: 1, fat: 1 })).toBeNull();
  });

  it("limits the number of items", () => {
    const items = Array.from({ length: 12 }, (_, i) => ({ name: `Food ${i}`, serving: "1", calories: 100, protein: 5, carbs: 15, fat: 3, emoji: "🍽️" }));
    const r = parsePhotoAnswer(JSON.stringify({ isFood: true, items }));
    expect(r.ok && r.items.length).toBe(8);
  });

  it("needs the API key", async () => {
    const r = await analyzeFoodPhoto("abc", "image/jpeg", ok({}) as any);
    expect(r.ok).toBe(false);
  });

  it("calls Gemini with the key header and the image", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    let seen: any;
    const f = (async (url: string, init: any) => {
      seen = { url, init };
      return new Response(JSON.stringify(gemini(JSON.stringify({ isFood: true, items: [{ name: "Apple", serving: "1 medium", calories: 95, protein: 0.5, carbs: 25, fat: 0.3, emoji: "🍎" }] }))), { status: 200 });
    }) as any;
    const r = await analyzeFoodPhoto("QUJD", "image/jpeg", f);
    expect(r.ok).toBe(true);
    expect(seen.url).toContain("generativelanguage.googleapis.com");
    expect(seen.init.headers["x-goog-api-key"]).toBe("test-key");
    const body = JSON.parse(seen.init.body);
    expect(body.contents[0].parts[1].inline_data).toEqual({ mime_type: "image/jpeg", data: "QUJD" });
  });

  it("turns API errors into friendly messages", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    for (const status of [400, 403, 429]) {
      const r = await analyzeFoodPhoto("QUJD", "image/jpeg", ok({}, status) as any);
      expect(r.ok).toBe(false);
    }
    const busy = await analyzeFoodPhoto("QUJD", "image/jpeg", ok({}, 500) as any, 0);
    expect(busy.ok).toBe(false);
    const thrown = await analyzeFoodPhoto("QUJD", "image/jpeg", (async () => { throw new Error("net"); }) as any);
    expect(thrown.ok).toBe(false);
  });

  it("falls back to the next model when one is not available (404)", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    process.env.GEMINI_MODEL = "unavailable-model";
    const tried: string[] = [];
    const f = (async (url: string) => {
      tried.push(decodeURIComponent(url.split("/models/")[1].split(":")[0]));
      if (tried.length < 2) return new Response(JSON.stringify({ error: { message: "no longer available" } }), { status: 404 });
      return new Response(JSON.stringify(gemini(JSON.stringify({ isFood: true, items: [{ name: "Burger", serving: "1 burger", calories: 600, protein: 30, carbs: 40, fat: 33, emoji: "🍔" }] }))), { status: 200 });
    }) as any;
    const r = await analyzeFoodPhoto("QUJD", "image/jpeg", f, 0);
    expect(r.ok).toBe(true);
    expect(tried).toEqual(["unavailable-model", "gemini-3.1-flash-lite"]);
  });

  it("reports a clear message when no model is available", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    const r = await analyzeFoodPhoto("QUJD", "image/jpeg", (async () => new Response("{}", { status: 404 })) as any, 0);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toContain("GEMINI_MODEL");
  });

  it("retries a busy model once, then succeeds", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    let calls = 0;
    const f = (async () => {
      calls++;
      if (calls === 1) return new Response("{}", { status: 503 });
      return new Response(JSON.stringify(gemini(JSON.stringify({ isFood: true, items: [{ name: "Apple", serving: "1", calories: 95, protein: 0.5, carbs: 25, fat: 0.3, emoji: "🍎" }] }))), { status: 200 });
    }) as any;
    const r = await analyzeFoodPhoto("QUJD", "image/jpeg", f, 0);
    expect(r.ok).toBe(true);
    expect(calls).toBe(2);
  });

  it("explains an answer that was cut off", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    const f = (async () => new Response(JSON.stringify({ candidates: [{ finishReason: "MAX_TOKENS", content: { parts: [{ text: '{"isFood":true,"items":[{"name":"Da' }] } }] }), { status: 200 })) as any;
    const r = await analyzeFoodPhoto("QUJD", "image/jpeg", f, 0);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toContain("too much");
  });

  it("reuses a saved food with near-identical calories", () => {
    const saved = [{ id: "a", name: "Burger", serving: "1 burger", calories: 600 }];
    expect(findSavedFood(saved, { name: "burger", serving: "1 Burger", calories: 630 })?.id).toBe("a");
    expect(findSavedFood(saved, { name: "Burger", serving: "1 burger", calories: 800 })).toBeUndefined();
    expect(findSavedFood(saved, { name: "Burger", serving: "2 burgers", calories: 600 })).toBeUndefined();
  });

  it("merges identical items from one photo into a quantity", () => {
    const roti = { name: "Roti", serving: "1 piece", calories: 100 };
    const g = groupScannedItems([roti, { name: "Dal", serving: "1 bowl", calories: 180 }, { ...roti }]);
    expect(g.length).toBe(2);
    expect(g[0].quantity).toBe(2);
    expect(g[1].quantity).toBe(1);
  });
});
