import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  getAdminOverview,
  grantUserNutriPoints,
  MAX_POINTS_PER_GRANT,
  setUserBanned,
  updateUserLeaderboard,
} from "./admin.server";

export const fetchAdminOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    return getAdminOverview(context.userId);
  });

const BanInput = z.object({
  targetUserId: z.string().uuid(),
  banned: z.boolean(),
  reason: z.string().max(200).optional(),
});

export const adminBanUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => BanInput.parse(data))
  .handler(async ({ context, data }) => {
    return setUserBanned(context.userId, data.targetUserId, data.banned, data.reason);
  });

const GrantPointsInput = z.object({
  targetUserId: z.string().uuid(),
  amount: z.number().int().min(1).max(MAX_POINTS_PER_GRANT),
  reason: z.string().max(120).optional(),
});

export const adminGrantPoints = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => GrantPointsInput.parse(data))
  .handler(async ({ context, data }) => {
    return grantUserNutriPoints(context.userId, data.targetUserId, data.amount, data.reason);
  });

const EditLeaderboardInput = z.object({
  targetUserId: z.string().uuid(),
  bestScore: z.number().int().min(0).max(100),
  bestStreak: z.number().int().min(0).max(5000),
});

export const adminEditLeaderboard = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => EditLeaderboardInput.parse(data))
  .handler(async ({ context, data }) => {
    return updateUserLeaderboard(context.userId, data.targetUserId, data.bestScore, data.bestStreak);
  });
