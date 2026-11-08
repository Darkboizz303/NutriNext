import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/use-session";
import { useApp } from "@/state/AppState";
import { dailyScoreTotal } from "@/lib/daily-score";
import { playSuccess } from "@/lib/sounds";

type Known = { score: number; streak: number; name: string; exists: boolean };

/**
 * Keeps a signed-in player's leaderboard entry up to date by itself — from any page.
 * It only writes when something actually improved:
 *   - today's score beats their best score, or
 *   - their streak beats their longest streak, or
 *   - their display name changed.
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

  const score = dailyScoreTotal(app);
  const streak = app.streak;
  const hasProfile = !!app.user;
  const name = (app.user?.name?.trim() || user?.email?.split("@")[0] || "Player").slice(0, 40); // the database allows 1–40 characters

  // 1) Learn the player's current leaderboard entry once per sign-in.
  useEffect(() => {
    if (!user) {
      known.current = null;
      loadedFor.current = null;
      return;
    }
    if (loadedFor.current === user.id) return;
    let cancelled = false;
    supabase
      .from("leaderboard")
      .select("best_score, best_streak, display_name")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled || error) return; // on a hiccup we simply try again later
        known.current = {
          score: data?.best_score ?? 0,
          streak: data?.best_streak ?? 0,
          name: data?.display_name ?? "",
          exists: !!data,
        };
        loadedFor.current = user.id;
        setTick((t) => t + 1);
      });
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

    if (!improvedScore && !improvedStreak && !nameChanged && !firstEntry) return;

    const newScore = Math.max(score, k.score);
    const newStreak = Math.max(streak, k.streak);

    const timer = setTimeout(async () => {
      if (busy.current) return;
      busy.current = true;
      const { error } = await supabase.from("leaderboard").upsert(
        { user_id: user.id, display_name: name, best_score: newScore, best_streak: newStreak },
        { onConflict: "user_id" },
      );
      busy.current = false;
      if (error) return; // retried automatically on the next change

      known.current = { score: newScore, streak: newStreak, name, exists: true };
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
  }, [user?.id, hasProfile, score, streak, name, tick]);

  return null;
}
