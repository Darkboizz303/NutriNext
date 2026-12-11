import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/use-session";
import { useCloudProfile } from "@/hooks/use-cloud-profile";
import { useApp } from "@/state/AppState";
import { dailyScoreTotal } from "@/lib/daily-score";
import { playSuccess } from "@/lib/sounds";
import { makeThumbnail } from "@/lib/avatar-thumb";
import type { BadgeId } from "@/lib/nutri-points";

type Known = {
  score: number;
  streak: number;
  name: string;
  exists: boolean;
  avatar: string | null;
  badge: BadgeId | null;
};

/**
 * Keeps a signed-in player's leaderboard entry up to date by itself — from any page.
 * Also checks whether the player holds #1 on either leaderboard and auto-claims +100 Nutri Points
 * once per #1 stint (re-awarding only if they drop below #1 and reclaim #1 later).
 */
export function LeaderboardAutoSync() {
  const app = useApp();
  const appRef = useRef(app);
  appRef.current = app;

  const { user } = useSession();
  const { restoring } = useCloudProfile();
  const [tick, setTick] = useState(0);
  const known = useRef<Known | null>(null);
  const loadedFor = useRef<string | null>(null);
  const busy = useRef(false);
  const checkingRank = useRef(false);
  const lastToast = useRef(0);
  const supportsAvatar = useRef(true);
  const supportsBadge = useRef(true);
  const [thumb, setThumb] = useState<string | null | undefined>(undefined);

  const score = dailyScoreTotal(app);
  const streak = app.streak;
  const hasProfile = !!app.user;
  const name = (app.user?.name?.trim() || user?.email?.split("@")[0] || "Player").slice(0, 40);
  const badge = app.equippedBadge;

  // Make the small leaderboard picture whenever the profile picture changes.
  useEffect(() => {
    if (!app.avatar) {
      setThumb(null);
      return;
    }
    let cancelled = false;
    makeThumbnail(app.avatar).then((t) => {
      if (!cancelled) setThumb(t);
    });
    return () => {
      cancelled = true;
    };
  }, [app.avatar]);

  const checkRank1 = useCallback(async () => {
    if (!user || !appRef.current.user || restoring || checkingRank.current) return;
    checkingRank.current = true;
    try {
      const [topScoreRes, topStreakRes] = await Promise.all([
        supabase
          .from("leaderboard")
          .select("user_id, best_score, best_streak")
          .order("best_score", { ascending: false })
          .order("best_streak", { ascending: false })
          .order("created_at", { ascending: true })
          .limit(1),
        supabase
          .from("leaderboard")
          .select("user_id, best_score, best_streak")
          .order("best_streak", { ascending: false })
          .order("best_score", { ascending: false })
          .order("created_at", { ascending: true })
          .limit(1),
      ]);
      if (topScoreRes.error || topStreakRes.error) return;

      const topScoreRow = topScoreRes.data?.[0];
      const topStreakRow = topStreakRes.data?.[0];

      const isRank1Score =
        !!topScoreRow &&
        topScoreRow.user_id === user.id &&
        (topScoreRow.best_score > 0 || topScoreRow.best_streak > 0);
      const isRank1Streak =
        !!topStreakRow &&
        topStreakRow.user_id === user.id &&
        (topStreakRow.best_score > 0 || topStreakRow.best_streak > 0);

      const { awarded, newlyWon } = appRef.current.applyRank1Reward({
        score: isRank1Score,
        streak: isRank1Streak,
      });

      if (awarded > 0) {
        playSuccess();
        const label =
          newlyWon.length === 2
            ? "both leaderboards"
            : newlyWon[0] === "score"
              ? "Top Daily Scores"
              : "Longest Streaks";
        toast.success(`🏆 #1 on ${label}! +${awarded} Nutri Points auto-claimed!`);
      }
    } catch {
      /* offline or transient error: retry next check */
    } finally {
      checkingRank.current = false;
    }
  }, [user, restoring]);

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
      let rowData: any = null;
      const withBadge = await (supabase.from("leaderboard") as any)
        .select("best_score, best_streak, display_name, avatar, equipped_badge")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!withBadge.error) {
        rowData = withBadge.data;
      } else {
        supportsBadge.current = false;
        const withAvatar = await supabase
          .from("leaderboard")
          .select("best_score, best_streak, display_name, avatar")
          .eq("user_id", user.id)
          .maybeSingle();
        if (!withAvatar.error) {
          rowData = withAvatar.data;
        } else {
          supportsAvatar.current = false;
          const plain = await supabase
            .from("leaderboard")
            .select("best_score, best_streak, display_name")
            .eq("user_id", user.id)
            .maybeSingle();
          if (plain.error) return;
          rowData = plain.data ? { ...plain.data, avatar: null } : null;
        }
      }

      if (cancelled) return;
      known.current = {
        score: rowData?.best_score ?? 0,
        streak: rowData?.best_streak ?? 0,
        name: rowData?.display_name ?? "",
        exists: !!rowData,
        avatar: rowData?.avatar ?? null,
        badge: (rowData?.equipped_badge as BadgeId | null | undefined) ?? null,
      };
      loadedFor.current = user.id;
      setTick((t) => t + 1);
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  // Check #1 status when ready, on leaderboard refresh events, and when returning to the tab.
  useEffect(() => {
    if (!user || !hasProfile || restoring || loadedFor.current !== user.id) return;
    void checkRank1();
    const onRefresh = () => void checkRank1();
    const onVis = () => {
      if (document.visibilityState === "visible") void checkRank1();
    };
    window.addEventListener("nutrinext:leaderboard-updated", onRefresh);
    window.addEventListener("nutrinext:check-rank1", onRefresh);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("nutrinext:leaderboard-updated", onRefresh);
      window.removeEventListener("nutrinext:check-rank1", onRefresh);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [user?.id, hasProfile, restoring, checkRank1, tick]);

  // 2) Publish when there is a new personal best, name, picture, or equipped badge change.
  useEffect(() => {
    const k = known.current;
    if (!user || !hasProfile || restoring || !k || loadedFor.current !== user.id) return;

    const improvedScore = score > k.score;
    const improvedStreak = streak > k.streak;
    const nameChanged = k.exists && name !== k.name;
    const firstEntry = !k.exists && (score > 0 || streak > 0);
    const avatarChanged =
      supportsAvatar.current && k.exists && thumb !== undefined && (thumb ?? null) !== (k.avatar ?? null);
    const badgeChanged = supportsBadge.current && k.exists && badge !== k.badge;

    if (!improvedScore && !improvedStreak && !nameChanged && !avatarChanged && !badgeChanged && !firstEntry) return;

    const newScore = Math.max(score, k.score);
    const newStreak = Math.max(streak, k.streak);

    const timer = setTimeout(async () => {
      if (busy.current) return;
      busy.current = true;

      const buildPayload = (includeBadge: boolean) => ({
        user_id: user.id,
        display_name: name,
        best_score: newScore,
        best_streak: newStreak,
        ...(supportsAvatar.current && thumb !== undefined ? { avatar: thumb } : {}),
        ...(includeBadge ? { equipped_badge: badge } : {}),
      });

      let { error } = await (supabase.from("leaderboard") as any).upsert(
        buildPayload(supportsBadge.current),
        { onConflict: "user_id" },
      );

      if (error && supportsBadge.current) {
        supportsBadge.current = false;
        const retry = await supabase.from("leaderboard").upsert(buildPayload(false), { onConflict: "user_id" });
        error = retry.error;
      }

      busy.current = false;
      if (error) {
        console.warn("Leaderboard update failed:", error.message);
        return;
      }

      known.current = {
        score: newScore,
        streak: newStreak,
        name,
        exists: true,
        avatar: supportsAvatar.current && thumb !== undefined ? thumb : k.avatar,
        badge: supportsBadge.current ? badge : k.badge,
      };
      window.dispatchEvent(new Event("nutrinext:leaderboard-updated"));

      // Celebrate personal bests (at most once a minute)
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
  }, [user?.id, hasProfile, restoring, score, streak, name, thumb, badge, tick]);

  return null;
}
