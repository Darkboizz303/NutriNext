import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { assertAdmin } from "./admin.server";

export type AdminReview = {
  id: string; name: string; email: string; category: string; rating: number; message: string;
  reply: string | null; repliedBy: string | null; repliedAt: string | null; replySeenAt: string | null; createdAt: string;
};
export type UnseenReply = { id: string; category: string; message: string; reply: string; repliedBy: string; repliedAt: string };

export async function saveReview(r: { token: string; name: string; email: string; category: string; rating: number; message: string }) {
  const { error } = await supabaseAdmin.from("reviews").insert({
    client_token: r.token, name: r.name, email: r.email, category: r.category, rating: r.rating, message: r.message,
  });
  if (error) console.error("saveReview", error.message);
}

export async function listReviews(callerId: string): Promise<{ ok: true; reviews: AdminReview[] } | { ok: false; reason: string }> {
  const auth = await assertAdmin(callerId);
  if (!auth.ok) return auth;
  const { data, error } = await supabaseAdmin.from("reviews")
    .select("id,name,email,category,rating,message,reply,replied_by,replied_at,reply_seen_at,created_at")
    .order("created_at", { ascending: false }).limit(500);
  if (error) return { ok: false, reason: "Could not load reviews." };
  return { ok: true, reviews: (data ?? []).map((d) => ({
    id: d.id, name: d.name, email: d.email, category: d.category, rating: d.rating, message: d.message,
    reply: d.reply, repliedBy: d.replied_by, repliedAt: d.replied_at, replySeenAt: d.reply_seen_at, createdAt: d.created_at,
  })) };
}

export async function replyReview(callerId: string, id: string, reply: string) {
  const auth = await assertAdmin(callerId);
  if (!auth.ok) return auth;
  const { data: u } = await supabaseAdmin.auth.admin.getUserById(callerId);
  const meta = (u?.user?.user_metadata ?? {}) as Record<string, unknown>;
  const by = (typeof meta["full_name"] === "string" && meta["full_name"]) || (typeof meta["name"] === "string" && meta["name"]) || auth.email;
  const { error } = await supabaseAdmin.from("reviews")
    .update({ reply, replied_by: String(by), replied_at: new Date().toISOString(), reply_seen_at: null }).eq("id", id);
  if (error) return { ok: false as const, reason: "Could not save the reply." };
  return { ok: true as const, message: "Reply sent." };
}

export async function unseenReplies(token: string): Promise<UnseenReply[]> {
  const { data } = await supabaseAdmin.from("reviews")
    .select("id,category,message,reply,replied_by,replied_at")
    .eq("client_token", token).not("reply", "is", null).is("reply_seen_at", null).order("replied_at", { ascending: false });
  return (data ?? []).map((d) => ({ id: d.id, category: d.category, message: d.message, reply: d.reply ?? "", repliedBy: d.replied_by ?? "Admin", repliedAt: d.replied_at ?? "" }));
}

export async function markSeen(token: string, id: string) {
  await supabaseAdmin.from("reviews").update({ reply_seen_at: new Date().toISOString() }).eq("id", id).eq("client_token", token);
}
