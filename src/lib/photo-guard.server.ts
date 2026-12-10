import { getRequest } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";
import { checkRateLimit, type Bucket } from "./rate-limit";
import { rateLimit } from "./rate-limit.server";
import { PHOTO_REASONS as R } from "./photo-food";

// Limits on photo scans, so one visitor (or a script) cannot use up your Gemini quota.
//  - Short burst:   10 scans per 10 minutes per visitor.
//  - Daily, anonymous visitor (by network address): 8 scans.
//  - Daily, signed-in user (by account): 30 scans.
//  - Daily, everyone together: PHOTO_GLOBAL_DAILY_LIMIT (default 500) as a safety net for your bill.
// The counters live in server memory, so they reset when the server restarts and each server instance
// counts on its own. That is enough to stop casual abuse; for a hard guarantee add a rule at your host / CDN.

const DAY_MS = 24 * 60 * 60 * 1000;
const SIGNED_IN_PER_DAY = 30;
const ANON_PER_DAY = 8;
const store = new Map<string, Bucket>();

function globalLimit(): number {
  const n = Number(process.env["PHOTO_GLOBAL_DAILY_LIMIT"]);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 500;
}

/** The signed-in user's id when the request carries a valid Supabase token, otherwise null. Never throws. */
async function signedInUserId(): Promise<string | null> {
  try {
    const url = process.env["SUPABASE_URL"];
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    const auth = getRequest()?.headers?.get("authorization");
    if (!url || !key || !auth?.startsWith("Bearer ")) return null;
    const token = auth.slice(7);
    if (token.split(".").length !== 3) return null;
    const supabase = createClient(url, key, {
      global: {
        // Same header handling as the app's own auth middleware (new-style Supabase keys are not bearer tokens).
        fetch: (input, init) => {
          const headers = new Headers(init?.headers);
          if (headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
          headers.set("apikey", key);
          return fetch(input, { ...init, headers });
        },
      },
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await supabase.auth.getClaims(token);
    return !error && data?.claims?.sub ? String(data.claims.sub) : null;
  } catch {
    return null;
  }
}

export type PhotoQuota = { ok: true } | { ok: false; reason: string };

export async function checkPhotoQuota(): Promise<PhotoQuota> {
  if (!rateLimit("photo-food", 10, 600).ok) return { ok: false, reason: R.burst };

  const userId = await signedInUserId();
  if (userId) {
    if (!checkRateLimit(store, `user:${userId}`, SIGNED_IN_PER_DAY, DAY_MS).ok) return { ok: false, reason: R.dailyUser };
  } else if (!rateLimit("photo-food-day", ANON_PER_DAY, DAY_MS / 1000).ok) {
    return { ok: false, reason: R.dailyAnon };
  }

  if (!checkRateLimit(store, "global", globalLimit(), DAY_MS).ok) return { ok: false, reason: R.dailyGlobal };
  return { ok: true };
}
