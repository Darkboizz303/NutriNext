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
 * Lists (meals, custom foods, fasts, cheat days, pantry, weight check-ins, badges, streak savers) are joined so nothing logged on either device is lost.
 * Also applies any admin-granted Nutri Points and ban status from the remote copy.
 */
export function mergeSnapshots(local: Snap, remote: Snap): Snap {
  const merged: Snap = { ...local };
  merged.logs = unionById(local.logs, remote.logs).sort((a, b) => (Number(a.loggedAt) || 0) - (Number(b.loggedAt) || 0));
  merged.customFoods = unionById(local.customFoods, remote.customFoods);
  merged.fasts = unionById(local.fasts, remote.fasts, "date");
  merged.cheatDates = [...new Set([...arr(remote.cheatDates), ...arr(local.cheatDates)].filter((d) => typeof d === "string"))].sort();
  merged.streakSaverDates = [...new Set([...arr(remote.streakSaverDates), ...arr(local.streakSaverDates)].filter((d) => typeof d === "string"))].sort();
  merged.ownedBadges = [...new Set([...arr(remote.ownedBadges), ...arr(local.ownedBadges)].filter((b) => typeof b === "string"))];
  merged.weightLog = unionById(local.weightLog, remote.weightLog, "date").sort((a, b) => (String(a.date) < String(b.date) ? -1 : 1));
  const newest = (merged.weightLog as any[])[(merged.weightLog as any[]).length - 1];
  if (newest && typeof newest.weight === "number" && merged.user && typeof merged.user === "object") {
    merged.user = { ...(merged.user as object), weight: newest.weight };
  }
  merged.pantry = [...new Set([...arr(remote.pantry), ...arr(local.pantry)].filter((p) => typeof p === "string"))];

  const lw = String(local.waterDate ?? "");
  const rw = String(remote.waterDate ?? "");
  if (rw > lw) {
    merged.waterDate = rw;
    merged.water = remote.water ?? 0;
  } else if (rw === lw) {
    merged.water = Math.max(Number(local.water) || 0, Number(remote.water) || 0);
  }

  const ld = String(local.dailyScoreClaimDate ?? "");
  const rd = String(remote.dailyScoreClaimDate ?? "");
  if (rd > ld) {
    merged.dailyScoreClaimDate = rd;
    merged.dailyScoreClaimedAmount = Number(remote.dailyScoreClaimedAmount) || 0;
  } else if (rd === ld) {
    merged.dailyScoreClaimedAmount = Math.max(
      Number(local.dailyScoreClaimedAmount) || 0,
      Number(remote.dailyScoreClaimedAmount) || 0,
    );
  }

  const lsc = String(local.streakClaimDate ?? "");
  const rsc = String(remote.streakClaimDate ?? "");
  if (rsc > lsc) merged.streakClaimDate = rsc;

  // Preserve admin-granted Nutri Points and ban status from the cloud copy.
  const rVer = Number(remote.adminPointsVersion) || 0;
  const lVer = Number(local.adminPointsVersion) || 0;
  if (rVer > lVer) {
    const rTotal = Number(remote.adminPointsTotal) || 0;
    const lTotal = Number(local.adminPointsTotal) || 0;
    const delta = Math.max(0, rTotal - lTotal);
    merged.pointsBalance = (Number(local.pointsBalance) || 0) + delta;
    merged.adminPointsTotal = rTotal;
    merged.adminPointsVersion = rVer;
  }
  if (Array.isArray(remote.adminGrants)) {
    merged.adminGrants = unionById(local.adminGrants, remote.adminGrants);
  }
  if (remote.banned === true) {
    merged.banned = true;
    merged.banReason = remote.banReason ?? "";
  }

  return merged;
}

/** Date text -> milliseconds (0 when missing or invalid). */
export function toMillis(v: unknown): number {
  const n = typeof v === "string" ? Date.parse(v) : NaN;
  return Number.isFinite(n) ? n : 0;
}
