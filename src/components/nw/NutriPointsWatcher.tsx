import { useEffect } from "react";
import { toast } from "sonner";
import { useSession } from "@/hooks/use-session";
import { useCloudProfile } from "@/hooks/use-cloud-profile";
import { useApp } from "@/state/AppState";
import { dailyScoreTotal } from "@/lib/daily-score";
import { dailyScorePointsBreakdown, streakPointsForDay } from "@/lib/nutri-points";

/**
 * Background watcher for signed-in users:
 * 1) Pops a daily reminder once per day when streak points are waiting to be claimed (never if already claimed).
 * 2) Pops a message whenever today's claimable Daily Score points increase.
 */
export function NutriPointsWatcher() {
  const { user: authUser } = useSession();
  const { restoring } = useCloudProfile();
  const app = useApp();

  const uid = authUser?.id;
  const hasProfile = !!app.user;
  const todayStr = app.todayStr;
  const streak = app.streak;
  const streakBrokenToday = app.streakBrokenToday;
  const streakClaimedToday = app.streakClaimDate === todayStr;

  // 1) Daily reminder to claim streak points (once per day, never if already claimed).
  useEffect(() => {
    if (!uid || !hasProfile || restoring) return;
    if (streak <= 0 || streakBrokenToday || streakClaimedToday) return;
    const pts = streakPointsForDay(streak);
    if (pts <= 0) return;

    const key = `nutrinext:streak-reminded:${uid}`;
    try {
      if (localStorage.getItem(key) === todayStr) return;
      localStorage.setItem(key, todayStr);
    } catch {
      /* ignore */
    }
    toast.info(`🔥 Day ${streak} streak! Claim your ${pts} Nutri Points from the Streaks menu.`, {
      duration: 5000,
    });
  }, [uid, hasProfile, restoring, streak, streakBrokenToday, streakClaimedToday, todayStr]);

  // 2) Notify whenever today's Daily Score points update and there are unclaimed points.
  const todayScore = dailyScoreTotal(app);
  const mealLogged = app.todayLogs.length > 0;
  const entitled = dailyScorePointsBreakdown(mealLogged, todayScore).total;
  const claimedToday = app.dailyScoreClaimDate === todayStr ? app.dailyScoreClaimedAmount : 0;
  const claimable = Math.max(0, entitled - claimedToday);

  useEffect(() => {
    if (!uid || !hasProfile || restoring) return;
    if (entitled <= 0 || claimable <= 0) return;

    const key = `nutrinext:score-notified:${uid}`;
    let prevDate = "";
    let prevEntitled = 0;
    try {
      const raw = localStorage.getItem(key) ?? "";
      const [d, amt] = raw.split(":");
      prevDate = d ?? "";
      prevEntitled = Number(amt) || 0;
    } catch {
      /* ignore */
    }

    if (prevDate === todayStr && entitled <= prevEntitled) return;

    try {
      localStorage.setItem(key, `${todayStr}:${entitled}`);
    } catch {
      /* ignore */
    }
    toast.info(`🪙 +${claimable} Nutri Points ready! Claim your daily score points on the Daily Meal page.`, {
      duration: 4500,
    });
  }, [uid, hasProfile, restoring, entitled, claimable, todayStr]);

  return null;
}
