import { getRequest } from "@tanstack/react-start/server";
import { checkRateLimit, type Bucket, type LimitResult } from "./rate-limit";

// In-memory, per server instance. It stops casual abuse and runaway loops; for hard protection
// also add a rate-limiting rule at your host / CDN (e.g. Cloudflare), which works across instances.
const store = new Map<string, Bucket>();

function clientId(): string {
  try {
    const h = getRequest()?.headers;
    const ip =
      h?.get("cf-connecting-ip") ||
      h?.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      h?.get("x-real-ip") ||
      "";
    return ip || "unknown";
  } catch {
    return "unknown";
  }
}

/** Allow `max` calls per `windowSec` seconds for this visitor and this kind of call. */
export function rateLimit(name: string, max: number, windowSec: number): LimitResult {
  const id = clientId();
  // If the host doesn't tell us who is calling, everybody shares one bucket, so allow far more.
  const limit = id === "unknown" ? max * 10 : max;
  return checkRateLimit(store, `${name}:${id}`, limit, windowSec * 1000);
}
