import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { adminListReviews, adminReplyReview } from "@/lib/reviews.functions";
import type { AdminReview } from "@/lib/reviews.server";
import { Button } from "@/components/ui/button";

export function AdminReviewsPanel() {
  const load = useServerFn(adminListReviews);
  const send = useServerFn(adminReplyReview);
  const [reviews, setReviews] = useState<AdminReview[] | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);

  async function refresh() {
    const res = await load();
    if (!res.ok) return void toast.error(res.reason);
    setReviews(res.reviews);
  }
  useEffect(() => { void refresh(); }, []);

  async function reply(id: string) {
    const text = (drafts[id] ?? "").trim();
    if (!text) return void toast.error("Write a reply first.");
    setBusy(id);
    try {
      const res = await send({ data: { id, reply: text } });
      if (!res.ok) return void toast.error(res.reason);
      toast.success(res.message);
      setDrafts((d) => ({ ...d, [id]: "" }));
      await refresh();
    } catch { toast.error("Could not send the reply."); } finally { setBusy(null); }
  }

  return (
    <section className="rounded-2xl border bg-card p-4 space-y-3">
      <h2 className="text-xs font-bold tracking-wider text-leaf">USER REVIEWS {reviews ? `(${reviews.length})` : ""}</h2>
      {!reviews && <p className="text-sm text-muted-foreground">Loading reviews…</p>}
      {reviews?.length === 0 && <p className="text-sm text-muted-foreground">No reviews yet.</p>}
      <ul className="space-y-3">
        {reviews?.map((r) => (
          <li key={r.id} className="rounded-xl border p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold min-w-0 truncate">{r.name}{r.email ? ` · ${r.email}` : ""}</span>
              <span className="text-muted-foreground">{r.category} · {"★".repeat(r.rating)} · {new Date(r.createdAt).toLocaleDateString()}</span>
            </div>
            <p className="text-sm whitespace-pre-wrap">{r.message}</p>
            {r.reply && (
              <div className="rounded-lg bg-leaf/10 p-2 text-sm">
                <p className="text-[11px] font-semibold text-leaf">Replied by {r.repliedBy} · {r.replySeenAt ? "Seen by user" : "Not seen yet"}</p>
                <p className="whitespace-pre-wrap">{r.reply}</p>
              </div>
            )}
            <div className="flex gap-2">
              <textarea
                aria-label={`Reply to ${r.name}`}
                value={drafts[r.id] ?? ""}
                onChange={(e) => setDrafts((d) => ({ ...d, [r.id]: e.target.value }))}
                placeholder={r.reply ? "Send a new reply…" : "Write a reply…"}
                maxLength={2000}
                className="min-h-[60px] flex-1 rounded-lg border bg-background p-2 text-sm"
              />
              <Button size="sm" disabled={busy === r.id} onClick={() => reply(r.id)}>Reply</Button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
