import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { MessageSquareReply } from "lucide-react";
import { getUnseenReplies, markReplySeen } from "@/lib/reviews.functions";
import type { UnseenReply } from "@/lib/reviews.server";
import { getReviewToken } from "@/lib/review-token";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function ReviewReplyNotifier() {
  const fetchReplies = useServerFn(getUnseenReplies);
  const markSeen = useServerFn(markReplySeen);
  const [replies, setReplies] = useState<UnseenReply[]>([]);
  const [open, setOpen] = useState<UnseenReply | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !localStorage.getItem("nw.reviewToken.v1")) return;
    const token = getReviewToken();
    const check = () => fetchReplies({ data: { token } }).then(setReplies).catch(() => {});
    void check();
    const onFocus = () => void check();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);

  function view(r: UnseenReply) {
    setOpen(r);
    setReplies((list) => list.filter((x) => x.id !== r.id));
    void markSeen({ data: { token: getReviewToken(), id: r.id } }).catch(() => {});
  }

  const next = replies[0];
  return (
    <>
      {next && (
        <button
          type="button"
          onClick={() => view(next)}
          className="fixed bottom-24 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-leaf px-4 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:brightness-110 hover:scale-105"
        >
          <MessageSquareReply className="h-4 w-4 shrink-0" />
          An admin replied to your review{replies.length > 1 ? ` (${replies.length})` : ""} — View
        </button>
      )}
      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reply from {open?.repliedBy}</DialogTitle>
            <DialogDescription>To your {open?.category} review. This message is shown only once.</DialogDescription>
          </DialogHeader>
          <p className="rounded-lg bg-muted p-2 text-xs text-muted-foreground line-clamp-3">{open?.message}</p>
          <p className="whitespace-pre-wrap text-sm">{open?.reply}</p>
        </DialogContent>
      </Dialog>
    </>
  );
}
