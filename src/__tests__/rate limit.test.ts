import { describe, it, expect } from "vitest";
import { checkRateLimit, tooManyMessage, type Bucket } from "../lib/rate-limit.ts";

describe("rate limiter", () => {
  it("allows up to the limit, then blocks", () => {
    const store = new Map<string, Bucket>();
    for (let i = 0; i < 3; i++) expect(checkRateLimit(store, "a", 3, 1000, 0).ok).toBe(true);
    const blocked = checkRateLimit(store, "a", 3, 1000, 10);
    expect(blocked.ok).toBe(false);
  });

  it("resets after the window", () => {
    const store = new Map<string, Bucket>();
    checkRateLimit(store, "a", 1, 1000, 0);
    expect(checkRateLimit(store, "a", 1, 1000, 500).ok).toBe(false);
    expect(checkRateLimit(store, "a", 1, 1000, 1001).ok).toBe(true);
  });

  it("keeps visitors separate", () => {
    const store = new Map<string, Bucket>();
    checkRateLimit(store, "a", 1, 1000, 0);
    expect(checkRateLimit(store, "b", 1, 1000, 0).ok).toBe(true);
  });

  it("writes a friendly message", () => {
    expect(tooManyMessage(30)).toContain("30 seconds");
    expect(tooManyMessage(600)).toContain("10 minutes");
  });
});
