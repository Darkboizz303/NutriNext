// Pure helpers for cloud sync (no React / Supabase imports, so they are easy to test).

type Snap = Record<string, unknown>;

const arr = (v: unknown): any[] => (Array.isArray(v) ? v : []);

function unionById(local: unknown, remote: unknown, key = "id"): any[] {
  const out = new Map<string, any>();
  // remote first, local second: if both devices have the same entry, this device's copy wins
  for (const x of [...arr(remote), ...arr(local)]) {
    if (x && typeof x === "object" && typeof (x as any)[key] === "string") out.set((x as any)[key], x);
  }
  return [...out.values()];
}

/**
 * Combines this device's data with the cloud copy when BOTH changed since they last synced.
 * Lists (meals, custom foods, fasts, cheat days, pantry, weight check-ins) are joined so nothing logged on either device is lost.
 * Single values (profile, diet, goal, theme...) keep this device's version.
 */
export function mergeSnapshots(local: Snap, remote: Snap): Snap {
  const merged: Snap = { ...local };
  merged.logs = unionById(local.logs, remote.logs).sort((a, b) => (Number(a.loggedAt) || 0) - (Number(b.loggedAt) || 0));
  merged.customFoods = unionById(local.customFoods, remote.customFoods);
  merged.fasts = unionById(local.fasts, remote.fasts, "date");
  merged.cheatDates = [...new Set([...arr(remote.cheatDates), ...arr(local.cheatDates)].filter((d) => typeof d === "string"))].sort();
  // Weight check-ins from both devices (one per day); the profile weight follows the newest one.
  merged.weightLog = unionById(local.weightLog, remote.weightLog, "date").sort((a, b) => (String(a.date) < String(b.date) ? -1 : 1));
  const newest = (merged.weightLog as any[])[(merged.weightLog as any[]).length - 1];
  if (newest && typeof newest.weight === "number" && merged.user && typeof merged.user === "object") {
    merged.user = { ...(merged.user as object), weight: newest.weight };
  }
  merged.pantry = [...new Set([...arr(remote.pantry), ...arr(local.pantry)].filter((p) => typeof p === "string"))];

  // Water belongs to one day: keep the newer day, or the higher count if it's the same day.
  const lw = String(local.waterDate ?? "");
  const rw = String(remote.waterDate ?? "");
  if (rw > lw) {
    merged.waterDate = rw;
    merged.water = remote.water ?? 0;
  } else if (rw === lw) {
    merged.water = Math.max(Number(local.water) || 0, Number(remote.water) || 0);
  }
  return merged;
}

/** Date text -> milliseconds (0 when missing or invalid). */
export function toMillis(v: unknown): number {
  const n = typeof v === "string" ? Date.parse(v) : NaN;
  return Number.isFinite(n) ? n : 0;
}
