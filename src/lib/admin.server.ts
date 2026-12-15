import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { BadgeId } from "@/lib/nutri-points";
import {
  checkAdminBanPermission,
  isAdminIdentity,
  isMainAdminIdentity,
} from "./admin-permissions";

export const MAX_POINTS_PER_GRANT = 250;
export const MAX_POINTS_PER_USER_PER_DAY = 500;
const DAY_MS = 24 * 60 * 60 * 1000;

export type AdminGrant = {
  id: string;
  amount: number;
  reason: string;
  by: string;
  at: number;
};

export type AdminUserRecord = {
  userId: string;
  email: string;
  name: string;
  createdAt: string | null;
  lastSignInAt: string | null;
  lastProfileSyncAt: string | null;
  lastMealAt: number | null;
  banned: boolean;
  bannedUntil: string | null;
  banReason: string;
  isAdmin: boolean;
  isMainAdmin: boolean;
  // Profile & tracking summary
  hasProfile: boolean;
  age: number | null;
  gender: string | null;
  goal: string | null;
  diet: string | null;
  weight: number | null;
  height: number | null;
  conditions: string[];
  totalMealsLogged: number;
  todayMealsCount: number;
  waterToday: number;
  fastDaysCount: number;
  cheatDaysCount: number;
  // Activity hours (0..23 in user's local logged time)
  activeHours: number[];
  peakHours: number[];
  recentMeals: { foodId: string; meal: string; date: string; time: string; quantity: number }[];
  // Nutri Points & Shop
  pointsBalance: number;
  ownedBadges: BadgeId[];
  equippedBadge: BadgeId | null;
  streakSavers: number;
  grantedLast24h: number;
  adminGrants: AdminGrant[];
  // Leaderboard
  onLeaderboard: boolean;
  displayName: string;
  bestScore: number;
  bestStreak: number;
  scoreRank: number | null;
  streakRank: number | null;
};

export type AdminOverviewResult =
  | { ok: false; reason: string }
  | {
      ok: true;
      adminEmail: string;
      isMainAdmin: boolean;
      mainAdminConfigured: boolean;
      totalUsers: number;
      bannedUsers: number;
      leaderboardUsers: number;
      activeTodayUsers: number;
      globalActiveHours: number[];
      users: AdminUserRecord[];
    };

export type AdminActionResult = { ok: true; message: string } | { ok: false; reason: string };

function configuredAdminEmails(): string[] {
  const raw = process.env["ADMIN_EMAILS"] ?? "";
  return raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

function configuredMainAdminEmail(): string | null {
  const email = (process.env["MAIN_ADMIN_EMAIL"] ?? "").trim().toLowerCase();
  return email || null;
}

/** Ensures the caller is an authenticated admin, with the main-admin identity configured separately. */
export async function assertAdmin(callerUserId: string): Promise<
  { ok: true; email: string; isMainAdmin: boolean } | { ok: false; reason: string }
> {
  const { data, error } = await supabaseAdmin.auth.admin.getUserById(callerUserId);
  if (error || !data?.user) {
    return { ok: false, reason: "Could not verify your account." };
  }
  const u = data.user;
  const email = (u.email ?? "").trim().toLowerCase();
  const allowlist = configuredAdminEmails();
  const mainAdminEmail = configuredMainAdminEmail();
  const emailConfirmed = !!u.email_confirmed_at;
  const isMainAdmin = isMainAdminIdentity(email, emailConfirmed, mainAdminEmail);
  const isAdmin = isAdminIdentity({
    email,
    role: u.app_metadata?.["role"],
    emailConfirmed,
    adminEmails: allowlist,
    mainAdminEmail,
  });

  if (!isAdmin && allowlist.length === 0 && !mainAdminEmail && u.app_metadata?.["role"] !== "admin") {
    return {
      ok: false,
      reason: "Admin access is not configured yet. Set ADMIN_EMAILS and MAIN_ADMIN_EMAIL in your server environment variables.",
    };
  }
  if (!isAdmin) {
    return { ok: false, reason: "Forbidden: your account does not have admin access." };
  }
  return { ok: true, email: email || callerUserId, isMainAdmin };
}

function parseHour(time: unknown, loggedAt: unknown): number | null {
  if (typeof time === "string") {
    const m = /^(\d{1,2}):\d{2}/.exec(time.trim());
    if (m) {
      const h = Number(m[1]);
      if (h >= 0 && h <= 23) return h;
    }
  }
  if (typeof loggedAt === "number" && Number.isFinite(loggedAt) && loggedAt > 0) {
    return new Date(loggedAt).getUTCHours();
  }
  return null;
}

export async function getAdminOverview(callerUserId: string): Promise<AdminOverviewResult> {
  const auth = await assertAdmin(callerUserId);
  if (!auth.ok) return auth;

  // Fetch all auth users
  const authUsers: any[] = [];
  for (let page = 1; page <= 10; page++) {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) return { ok: false, reason: error.message };
    const batch = data?.users ?? [];
    authUsers.push(...batch);
    if (batch.length < 1000) break;
  }

  // Fetch all profiles
  const { data: profileRows, error: profErr } = await supabaseAdmin
    .from("profiles")
    .select("user_id, email, data, created_at, updated_at");
  if (profErr) return { ok: false, reason: profErr.message };

  // Fetch all leaderboard rows (tolerate missing equipped_badge column)
  let boardRows: any[] = [];
  const withBadge = await (supabaseAdmin.from("leaderboard") as any)
    .select("user_id, display_name, best_score, best_streak, equipped_badge, created_at");
  if (!withBadge.error) {
    boardRows = withBadge.data ?? [];
  } else {
    const plain = await supabaseAdmin
      .from("leaderboard")
      .select("user_id, display_name, best_score, best_streak, created_at");
    if (plain.error) return { ok: false, reason: plain.error.message };
    boardRows = plain.data ?? [];
  }

  // Compute leaderboard ranks
  const byScore = [...boardRows].sort(
    (a, b) =>
      (b.best_score ?? 0) - (a.best_score ?? 0) ||
      (b.best_streak ?? 0) - (a.best_streak ?? 0) ||
      String(a.created_at ?? "").localeCompare(String(b.created_at ?? "")),
  );
  const byStreak = [...boardRows].sort(
    (a, b) =>
      (b.best_streak ?? 0) - (a.best_streak ?? 0) ||
      (b.best_score ?? 0) - (a.best_score ?? 0) ||
      String(a.created_at ?? "").localeCompare(String(b.created_at ?? "")),
  );
  const scoreRankMap = new Map<string, number>();
  const streakRankMap = new Map<string, number>();
  byScore.forEach((r, i) => scoreRankMap.set(r.user_id, i + 1));
  byStreak.forEach((r, i) => streakRankMap.set(r.user_id, i + 1));

  const authMap = new Map<string, any>(authUsers.map((u) => [u.id, u]));
  const profileMap = new Map<string, any>((profileRows ?? []).map((p) => [p.user_id, p]));
  const boardMap = new Map<string, any>(boardRows.map((b) => [b.user_id, b]));
  const allIds = Array.from(new Set([...authMap.keys(), ...profileMap.keys(), ...boardMap.keys()]));

  const now = Date.now();
  const todayUtc = new Date().toISOString().slice(0, 10);
  const adminEmails = configuredAdminEmails();
  const mainAdminEmail = configuredMainAdminEmail();
  const globalActiveHours = new Array<number>(24).fill(0);
  let bannedUsers = 0;
  let activeTodayUsers = 0;

  const users: AdminUserRecord[] = allIds.map((userId) => {
    const au = authMap.get(userId);
    const pr = profileMap.get(userId);
    const lb = boardMap.get(userId);
    const data = (pr?.data && typeof pr.data === "object" ? pr.data : {}) as Record<string, any>;
    const profile = (data.user && typeof data.user === "object" ? data.user : null) as Record<string, any> | null;

    const logs = Array.isArray(data.logs) ? data.logs : [];
    const activeHours = new Array<number>(24).fill(0);
    let lastMealAt: number | null = null;
    let todayMealsCount = 0;

    for (const l of logs) {
      if (!l || typeof l !== "object") continue;
      if (typeof l.loggedAt === "number" && Number.isFinite(l.loggedAt)) {
        if (lastMealAt === null || l.loggedAt > lastMealAt) lastMealAt = l.loggedAt;
      }
      if (l.date === todayUtc) todayMealsCount++;
      const h = parseHour(l.time, l.loggedAt);
      if (h !== null) {
        activeHours[h]++;
        globalActiveHours[h]++;
      }
    }

    const peakHours = activeHours
      .map((count, hour) => ({ hour, count }))
      .filter((x) => x.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 3)
      .map((x) => x.hour);

    const recentMeals = [...logs]
      .sort((a, b) => (Number(b?.loggedAt) || 0) - (Number(a?.loggedAt) || 0))
      .slice(0, 8)
      .map((l) => ({
        foodId: String(l?.foodId ?? ""),
        meal: String(l?.meal ?? ""),
        date: String(l?.date ?? ""),
        time: String(l?.time ?? ""),
        quantity: Number(l?.quantity) || 1,
      }));

    const adminGrants: AdminGrant[] = Array.isArray(data.adminGrants)
      ? data.adminGrants.filter((g: any) => g && typeof g.amount === "number" && typeof g.at === "number")
      : [];
    const grantedLast24h = adminGrants
      .filter((g) => now - g.at <= DAY_MS)
      .reduce((sum, g) => sum + g.amount, 0);

    const bannedUntil = typeof au?.banned_until === "string" ? au.banned_until : null;
    const authBanned = !!(bannedUntil && Date.parse(bannedUntil) > now);
    const banned = authBanned || data.banned === true;
    if (banned) bannedUsers++;

    const lastSyncMs = pr?.updated_at ? Date.parse(pr.updated_at) : 0;
    const lastSignInMs = au?.last_sign_in_at ? Date.parse(au.last_sign_in_at) : 0;
    if (todayMealsCount > 0 || now - Math.max(lastSyncMs, lastSignInMs) <= DAY_MS) {
      activeTodayUsers++;
    }

    const email = String(au?.email ?? pr?.email ?? "");
    const name = String(profile?.name ?? lb?.display_name ?? (email ? email.split("@")[0] : "Unknown"));
    const emailConfirmed = !!au?.email_confirmed_at;
    const isMainAdmin = isMainAdminIdentity(au?.email, emailConfirmed, mainAdminEmail);
    const isAdmin = isAdminIdentity({
      email: au?.email ?? null,
      role: au?.app_metadata?.["role"],
      emailConfirmed,
      adminEmails,
      mainAdminEmail,
    });

    return {
      userId,
      email,
      name,
      createdAt: au?.created_at ?? pr?.created_at ?? null,
      lastSignInAt: au?.last_sign_in_at ?? null,
      lastProfileSyncAt: pr?.updated_at ?? null,
      lastMealAt,
      banned,
      bannedUntil,
      banReason: typeof data.banReason === "string" ? data.banReason : "",
      isAdmin,
      isMainAdmin,
      hasProfile: !!profile,
      age: typeof profile?.age === "number" ? profile.age : null,
      gender: typeof profile?.gender === "string" ? profile.gender : null,
      goal: typeof profile?.goal === "string" ? profile.goal : null,
      diet: typeof data.diet === "string" ? data.diet : null,
      weight: typeof profile?.weight === "number" ? profile.weight : null,
      height: typeof profile?.height === "number" ? profile.height : null,
      conditions: Array.isArray(profile?.conditions) ? profile.conditions.filter((c: unknown) => typeof c === "string") : [],
      totalMealsLogged: logs.length,
      todayMealsCount,
      waterToday: typeof data.water === "number" && data.waterDate === todayUtc ? data.water : 0,
      fastDaysCount: Array.isArray(data.fasts) ? data.fasts.length : 0,
      cheatDaysCount: Array.isArray(data.cheatDates) ? data.cheatDates.length : 0,
      activeHours,
      peakHours,
      recentMeals,
      pointsBalance: typeof data.pointsBalance === "number" ? Math.max(0, Math.round(data.pointsBalance)) : 0,
      ownedBadges: Array.isArray(data.ownedBadges) ? data.ownedBadges : [],
      equippedBadge: (data.equippedBadge ?? lb?.equipped_badge ?? null) as BadgeId | null,
      streakSavers: typeof data.streakSavers === "number" ? Math.max(0, Math.round(data.streakSavers)) : 0,
      grantedLast24h,
      adminGrants: adminGrants.slice(-10).reverse(),
      onLeaderboard: !!lb,
      displayName: String(lb?.display_name ?? name),
      bestScore: typeof lb?.best_score === "number" ? lb.best_score : 0,
      bestStreak: typeof lb?.best_streak === "number" ? lb.best_streak : 0,
      scoreRank: scoreRankMap.get(userId) ?? null,
      streakRank: streakRankMap.get(userId) ?? null,
    };
  });

  users.sort((a, b) => {
    const at = Math.max(Date.parse(a.lastProfileSyncAt ?? "") || 0, Date.parse(a.lastSignInAt ?? "") || 0);
    const bt = Math.max(Date.parse(b.lastProfileSyncAt ?? "") || 0, Date.parse(b.lastSignInAt ?? "") || 0);
    return bt - at;
  });

  return {
    ok: true,
    adminEmail: auth.email,
    isMainAdmin: auth.isMainAdmin,
    mainAdminConfigured: mainAdminEmail !== null,
    totalUsers: users.length,
    bannedUsers,
    leaderboardUsers: boardRows.length,
    activeTodayUsers,
    globalActiveHours,
    users,
  };
}

export async function setUserBanned(
  callerUserId: string,
  targetUserId: string,
  banned: boolean,
  reason = "",
): Promise<AdminActionResult> {
  const auth = await assertAdmin(callerUserId);
  if (!auth.ok) return auth;

  const selfPermission = checkAdminBanPermission({
    callerIsMainAdmin: auth.isMainAdmin,
    targetIsAdmin: false,
    targetIsSelf: targetUserId === callerUserId,
  });
  if (!selfPermission.allowed) return selfPermission;

  const { data: targetResult, error: targetError } = await supabaseAdmin.auth.admin.getUserById(targetUserId);
  const targetUser = targetResult?.user;
  if (targetError || !targetUser) return { ok: false, reason: "Could not verify the account being changed." };

  const targetIsAdmin = isAdminIdentity({
    email: targetUser.email,
    role: targetUser.app_metadata?.["role"],
    emailConfirmed: !!targetUser.email_confirmed_at,
    adminEmails: configuredAdminEmails(),
    mainAdminEmail: configuredMainAdminEmail(),
  });
  const permission = checkAdminBanPermission({
    callerIsMainAdmin: auth.isMainAdmin,
    targetIsAdmin,
    targetIsSelf: false,
  });
  if (!permission.allowed) return permission;

  const { error: authErr } = await supabaseAdmin.auth.admin.updateUserById(targetUserId, {
    ban_duration: banned ? "876000h" : "none",
  });
  if (authErr) return { ok: false, reason: authErr.message };

  const { data: prof } = await supabaseAdmin
    .from("profiles")
    .select("email, data")
    .eq("user_id", targetUserId)
    .maybeSingle();

  const existing = (prof?.data && typeof prof.data === "object" ? prof.data : {}) as Record<string, any>;
  const updatedData = {
    ...existing,
    banned,
    banReason: banned ? reason.trim().slice(0, 200) : "",
  };

  const { error: upErr } = await supabaseAdmin.from("profiles").upsert(
    {
      user_id: targetUserId,
      email: prof?.email ?? null,
      data: updatedData as never,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
  if (upErr) return { ok: false, reason: upErr.message };

  return { ok: true, message: banned ? "User has been banned." : "User has been unbanned." };
}

export async function grantUserNutriPoints(
  callerUserId: string,
  targetUserId: string,
  amount: number,
  reason = "",
): Promise<AdminActionResult> {
  const auth = await assertAdmin(callerUserId);
  if (!auth.ok) return auth;

  const cleanAmount = Math.round(amount);
  if (!Number.isInteger(cleanAmount) || cleanAmount < 1 || cleanAmount > MAX_POINTS_PER_GRANT) {
    return { ok: false, reason: `You can grant between 1 and ${MAX_POINTS_PER_GRANT} Nutri Points at a time.` };
  }

  const { data: prof, error: profErr } = await supabaseAdmin
    .from("profiles")
    .select("email, data")
    .eq("user_id", targetUserId)
    .maybeSingle();
  if (profErr) return { ok: false, reason: profErr.message };

  const existing = (prof?.data && typeof prof.data === "object" ? prof.data : {}) as Record<string, any>;
  if (!existing.user) {
    return { ok: false, reason: "This user has not completed onboarding yet." };
  }

  const now = Date.now();
  const prevGrants: AdminGrant[] = Array.isArray(existing.adminGrants) ? existing.adminGrants : [];
  const last24h = prevGrants
    .filter((g) => g && typeof g.amount === "number" && typeof g.at === "number" && now - g.at <= DAY_MS)
    .reduce((sum, g) => sum + g.amount, 0);

  if (last24h + cleanAmount > MAX_POINTS_PER_USER_PER_DAY) {
    const remaining = Math.max(0, MAX_POINTS_PER_USER_PER_DAY - last24h);
    return {
      ok: false,
      reason: `Daily cap (${MAX_POINTS_PER_USER_PER_DAY} pts / 24h per user) reached. Remaining today for this user: ${remaining} pts.`,
    };
  }

  const grant: AdminGrant = {
    id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
    amount: cleanAmount,
    reason: reason.trim().slice(0, 120) || "Admin bonus",
    by: auth.email,
    at: now,
  };

  const currentBal = typeof existing.pointsBalance === "number" ? Math.max(0, Math.round(existing.pointsBalance)) : 0;
  const prevAdminTotal = typeof existing.adminPointsTotal === "number" ? existing.adminPointsTotal : 0;
  const prevVersion = typeof existing.adminPointsVersion === "number" ? existing.adminPointsVersion : 0;

  const updatedData = {
    ...existing,
    pointsBalance: currentBal + cleanAmount,
    adminPointsTotal: prevAdminTotal + cleanAmount,
    adminPointsVersion: prevVersion + 1,
    adminGrants: [...prevGrants.slice(-49), grant],
  };

  const { error: upErr } = await supabaseAdmin.from("profiles").upsert(
    {
      user_id: targetUserId,
      email: prof?.email ?? null,
      data: updatedData as never,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
  if (upErr) return { ok: false, reason: upErr.message };

  return { ok: true, message: `Granted +${cleanAmount} Nutri Points (new balance: ${currentBal + cleanAmount}).` };
}

export async function updateUserLeaderboard(
  callerUserId: string,
  targetUserId: string,
  bestScore: number,
  bestStreak: number,
): Promise<AdminActionResult> {
  const auth = await assertAdmin(callerUserId);
  if (!auth.ok) return auth;

  const score = Math.min(100, Math.max(0, Math.round(bestScore)));
  const streak = Math.min(5000, Math.max(0, Math.round(bestStreak)));

  const { data: existingBoard } = await supabaseAdmin
    .from("leaderboard")
    .select("display_name")
    .eq("user_id", targetUserId)
    .maybeSingle();

  let displayName = existingBoard?.display_name;
  if (!displayName) {
    const { data: prof } = await supabaseAdmin
      .from("profiles")
      .select("email, data")
      .eq("user_id", targetUserId)
      .maybeSingle();
    const profileName = (prof?.data as any)?.user?.name;
    displayName = String(profileName || prof?.email?.split("@")[0] || "Player").slice(0, 40);
  }

  const { error } = await supabaseAdmin.from("leaderboard").upsert(
    {
      user_id: targetUserId,
      display_name: displayName,
      best_score: score,
      best_streak: streak,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
  if (error) return { ok: false, reason: error.message };

  return { ok: true, message: `Updated leaderboard: best score ${score}/100, best streak ${streak} days.` };
}
