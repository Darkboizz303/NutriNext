// Small shared helper for asking Google Gemini a question and getting JSON text back.
// The API key is read from the GEMINI_API_KEY environment variable on the server only.

export type GeminiFailure = "no_key" | "rate_limited" | "key_rejected" | "bad_request" | "blocked" | "empty" | "network" | "busy" | "no_model";
export type GeminiResult = { ok: true; text: string; finishReason?: string } | { ok: false; code: GeminiFailure };

export type GeminiRequest = {
  parts: unknown[];
  schema: unknown;
  maxOutputTokens?: number;
  temperature?: number;
  timeoutMs?: number;
  tag?: string;
  fetchImpl?: typeof fetch;
  retryDelayMs?: number;
};

/** The configured model first, then backups. Backups are only used when a model is unavailable (404), busy (5xx) or too slow. */
export function geminiModels(): string[] {
  const configured = process.env["GEMINI_MODEL"]?.trim();
  const list = [configured, "gemini-3.1-flash-lite", "gemini-3.6-flash", "gemini-3.5-flash-lite"];
  return list.filter((model, index): model is string => !!model && list.indexOf(model) === index);
}

type Attempt = { kind: "done"; result: GeminiResult } | { kind: "unavailable" } | { kind: "busy" };

async function attempt(model: string, key: string, req: GeminiRequest, fetchImpl: typeof fetch): Promise<Attempt> {
  const tag = req.tag ?? "gemini";
  const generationConfig: Record<string, unknown> = {
    maxOutputTokens: req.maxOutputTokens ?? 4096,
    responseMimeType: "application/json",
    responseSchema: req.schema,
  };
  if (req.temperature !== undefined) generationConfig.temperature = req.temperature;

  try {
    const res = await fetchImpl(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({ contents: [{ role: "user", parts: req.parts }], generationConfig }),
      signal: AbortSignal.timeout(req.timeoutMs ?? 20_000),
    });

    if (!res.ok) {
      let detail = "";
      try {
        detail = String(((await res.json()) as any)?.error?.message ?? "").slice(0, 300);
      } catch {
        /* ignore */
      }
      console.error(`[${tag}] ${model} -> HTTP ${res.status} ${detail}`);
      if (res.status === 429) return { kind: "done", result: { ok: false, code: "rate_limited" } };
      if (res.status === 401 || res.status === 403) return { kind: "done", result: { ok: false, code: "key_rejected" } };
      if (res.status === 404) return { kind: "unavailable" };
      if (res.status >= 500) return { kind: "busy" };
      return { kind: "done", result: { ok: false, code: "bad_request" } };
    }

    const json: any = await res.json();
    if (json?.promptFeedback?.blockReason) return { kind: "done", result: { ok: false, code: "blocked" } };
    const candidate = json?.candidates?.[0];
    const parts = candidate?.content?.parts;
    const text = Array.isArray(parts) ? parts.map((p: any) => (typeof p?.text === "string" ? p.text : "")).join("") : "";
    if (!text) return { kind: "done", result: { ok: false, code: "empty" } };
    return { kind: "done", result: { ok: true, text, finishReason: candidate?.finishReason } };
  } catch (error) {
    console.error(`[${tag}] ${model} failed:`, error);
    const timedOut = error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
    if (timedOut) return { kind: "busy" };
    return { kind: "done", result: { ok: false, code: "network" } };
  }
}

export async function geminiJson(req: GeminiRequest): Promise<GeminiResult> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return { ok: false, code: "no_key" };
  const fetchImpl = req.fetchImpl ?? fetch;
  const retryDelayMs = req.retryDelayMs ?? 800;
  const deadline = Date.now() + 45_000; // never keep the user waiting longer than this in total
  let sawUnavailable = false;
  let sawBusy = false;

  for (const model of geminiModels()) {
    // Google being briefly overloaded is common, so a busy model gets one quick retry before we move on.
    for (let i = 0; i < 2; i++) {
      if (Date.now() > deadline) break;
      const r = await attempt(model, key, req, fetchImpl);
      if (r.kind === "done") return r.result;
      if (r.kind === "unavailable") {
        sawUnavailable = true;
        break;
      }
      sawBusy = true;
      if (i === 0 && retryDelayMs > 0) await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
    }
  }
  return { ok: false, code: !sawBusy && sawUnavailable ? "no_model" : "busy" };
}
