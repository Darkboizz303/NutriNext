import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  getAdminOverview,
  setUserBanned,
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
