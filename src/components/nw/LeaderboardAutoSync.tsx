import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/use-session";
import { useApp } from "@/state/AppState";
import { dailyScoreTotal } from "@/lib/daily-score";
import { playSuccess } from "@/lib/sounds";
import { makeThumbnail } from "@/lib/avatar-thumb";

type Known = { score: number; streak: number; name: string; exists: boolean; avatar: string | null };

/**
 * Keeps a signed-in player's leaderboard entry up to date by itself — from any page.
 * It only writes when something actually improved:
 *   - today's score beats their best score, or
 *   - their streak beats their longest streak, or
 *   - their display name or profile picture changed.
 * Nothing is written before their profile is loaded (so a fresh device can never overwrite old results).
 */
export function LeaderboardAutoSync() {
  const app = useApp();
  const { user } = useSession();
  const [tick, setTick] = useState(0);
  const known = useRef<Known | null>(null); // what the leaderboard already has for this player
  const loadedFor = useRef<string | null>(null);
  const busy = useRef(false);
  const lastToast = useRef(0);
  const supportsAvatar = useRef(true); // false if the database doesn't have the avatar column yet
  // small copy of the profile picture shown on the leaderboard (undefined = not worked out yet)
  const [thumb, setThumb] = useState<string | null | undefined>(undefined);

  const score = dailyScoreTotal(app);
  const streak = app.streak;
  const hasProfile = !!app.user;
  const name = (app.user?.name?.trim() || user?.email?.split("@")[0] || "Player").slice(0, 40); // the database allows 1–40 characters

  // Make the small leaderboard picture whenever the profile picture changes.
  useEffect(() => {
    if (!app.avatar) { setThumb(null); return; }
    let cancelled = false;
    makeThumbnail(app.avatar).then((t) => { if (!cancelled) setThumb(t); });
    return () => { cancelled = true; };
  }, [app.avatar]);

  // 1) Learn the player's current leaderboard entry once per sign-in.
  useEffect(() => {
    if (!user) {
      known.current = null;
      loadedFor.current = null;
      return;
    }
    if (loadedFor.current === user.id) return;
    let cancelled = false;
    (async () => {
      let { data, error } = await supabase
        .from("leaderboard")
        .select("best_score, best_streak, display_name, avatar")
        .eq("user_id", user.id)
        .maybeSingle();
      if (error) {
        // Maybe the avatar column isn't in the database yet: try again without it.
        const retry = await supabase
          .from("leaderboard")
          .select("best_score, best_streak, display_name")
          .eq("user_id", user.id)
          .maybeSingle();
        if (retry.error) return; // on a hiccup we simply try again later
        console.warn("Leaderboard pictures are off: the database has no avatar column yet.", error.message);
        supportsAvatar.current = false;
        data = retry.data ? { ...retry.data, avatar: null } : null;
      }
      if (cancelled) return;
      known.current = {
        score: data?.best_score ?? 0,
        streak: data?.best_streak ?? 0,
        name: data?.display_name ?? "",
        exists: !!data,
        avatar: data?.avatar ?? null,
      };
      loadedFor.current = user.id;
      setTick((t) => t + 1);
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  // 2) Publish when there is a new personal best.
  useEffect(() => {
    const k = known.current;
    if (!user || !hasProfile || !k || loadedFor.current !== user.id) return;

    const improvedScore = score > k.score;
    const improvedStreak = streak > k.streak;
    const nameChanged = k.exists && name !== k.name;
    const firstEntry = !k.exists && (score > 0 || streak > 0); // no empty rows for people who haven't logged yet
    const avatarChanged = supportsAvatar.current && k.exists && thumb !== undefined && (thumb ?? null) !== (k.avatar ?? null);

    if (!improvedScore && !improvedStreak && !nameChanged && !avatarChanged && !firstEntry) return;

    const newScore = Math.max(score, k.score);
    const newStreak = Math.max(streak, k.streak);

    const timer = setTimeout(async () => {
      if (busy.current) return;
      busy.current = true;
      const { error } = await supabase.from("leaderboard").upsert(
        {
          user_id: user.id,
          display_name: name,
          best_score: newScore,
          best_streak: newStreak,
          ...(supportsAvatar.current && thumb !== undefined ? { avatar: thumb } : {}),
        },
        { onConflict: "user_id" },
      );
      busy.current = false;
      if (error) {
        console.warn("Leaderboard update failed:", error.message); // retried automatically on the next change
        return;
      }

      known.current = {
        score: newScore,
        streak: newStreak,
        name,
        exists: true,
        avatar: supportsAvatar.current && thumb !== undefined ? thumb : k.avatar,
      };
      window.dispatchEvent(new Event("nutrinext:leaderboard-updated"));

      // celebrate (at most once a minute so logging several meals doesn't spam)
      if (Date.now() - lastToast.current < 60_000) return;
      if (k.exists && (improvedScore || improvedStreak)) {
        lastToast.current = Date.now();
        playSuccess();
        toast.success(
          improvedScore && improvedStreak
            ? `New personal best! ${newScore}/100 and a ${newStreak}-day streak 🏆`
            : improvedScore
              ? `New personal best score: ${newScore}/100 🏆`
              : `New longest streak: ${newStreak} days 🔥`,
        );
      } else if (!k.exists) {
        lastToast.current = Date.now();
        toast.success("You're on the leaderboard! 🏆");
      }
    }, 1500);

    return () => clearTimeout(timer);
  }, [user?.id, hasProfile, score, streak, name, thumb, tick]);

  return null;
}
