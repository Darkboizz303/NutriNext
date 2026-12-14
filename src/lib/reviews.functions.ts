import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { listReviews, markSeen, replyReview, unseenReplies } from "./reviews.server";

const Token = z.string().min(16).max(200);

export const adminListReviews = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => listReviews(context.userId));

export const adminReplyReview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid(), reply: z.string().trim().min(1).max(2000) }).parse(d))
  .handler(async ({ context, data }) => replyReview(context.userId, data.id, data.reply));

export const getUnseenReplies = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ token: Token }).parse(d))
  .handler(async ({ data }) => unseenReplies(data.token));

export const markReplySeen = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ token: Token, id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => { await markSeen(data.token, data.id); return { ok: true }; });
