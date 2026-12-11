import { Dialog, DialogContent, DialogTrigger, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Link } from "@tanstack/react-router";
import { Flame, Coins, Check } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/state/AppState";
import { useSession } from "@/hooks/use-session";
import { STREAK_LIMITS } from "@/lib/streak-rules";
import { streakPointsForDay } from "@/lib/nutri-points";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import { useMemo } from "react";

const SLOGANS = [
  "Every healthy choice counts.",
  "Consistency beats perfection.",
  "One meal at a time, one step closer.",
  "Your future self will thank you.",
  "Small habits create big results.",
  "Keep the streak alive!",
  "Healthy today, stronger tomorrow.",
  "Progress, not perfection.",
  "Nutrition is an investment, not an expense.",
  "You're building a healthier version of yourself.",
];

function dayOfYear(d: Date) {
  const start = new Date(d.getFullYear(), 0, 0);
  const diff = d.getTime() - start.getTime();
  return Math.floor(diff / 86400000);
}

export function StreakDialog({ trigger }: { trigger: ReactNode }) {
  const {
    streak,
    streakBrokenToday,
    strictStreak,
    streakCountsToday,
    streakGoalHintsToday,
    streakPointsForToday,
    canClaimStreakPoints,
    claimStreakPoints,
  } = useApp();
  const { user: authUser } = useSession();

  const slogan = useMemo(() => SLOGANS[dayOfYear(new Date()) % SLOGANS.length], []);

  let flameColor = "#fb923c"; // default orange
  let strokeW = 2;
  if (streakBrokenToday) flameColor = "#9ca3af"; // muted gray
  else if (streak >= 100) flameColor = "#22c55e"; // green
  else if (streak >= 50) flameColor = "#3b82f6"; // blue
  else if (streak >= 7) strokeW = 3; // bolder orange

  const nextDayPts = streakPointsForDay(streak + 1);

  const handleClaim = () => {
    const pts = claimStreakPoints();
    if (pts > 0) {
      toast.success(`🪙 Claimed +${pts} Nutri Points for your Day ${streak} streak!`);
    }
  };

  return (
    <Dialog>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-xs">
        <DialogHeader>
          <DialogTitle className="text-center">Your Streak</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col items-center gap-3 py-2">
          <span className="relative inline-flex">
            <Flame
              className="h-24 w-24"
              style={{ color: flameColor }}
              fill={flameColor}
              strokeWidth={strokeW}
            />
            {streakBrokenToday && (
              <span aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <span className="block h-[3px] w-[130%] rotate-[35deg] bg-background" />
              </span>
            )}
          </span>
          <div className="text-center">
            <div
              className={cn("font-display text-4xl font-bold", streakBrokenToday && "text-muted-foreground line-through")}
              style={{ color: streakBrokenToday ? undefined : flameColor }}
            >
              {streak}
            </div>
            <div className="text-sm text-muted-foreground">
              {streak === 1 ? "Day Streak" : "Days Streak"}
            </div>
          </div>

          {/* Daily Streak Nutri Points */}
          <div className="w-full rounded-xl border border-amber-200 dark:border-amber-800/50 bg-amber-50/70 dark:bg-amber-950/30 p-3 text-center space-y-2">
            <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-300">
              <Coins className="h-4 w-4" /> Daily Streak Nutri Points
            </div>
            {!authUser ? (
              <div className="space-y-1.5">
                <p className="text-[11px] text-muted-foreground">Sign in to claim Nutri Points for your daily streak.</p>
                <Link to="/auth" className="inline-block text-xs font-semibold text-leaf underline underline-offset-2">
                  Sign in to access Nutri Points
                </Link>
              </div>
            ) : streakBrokenToday ? (
              <p className="text-[11px] text-muted-foreground">
                Streak broken today — use a Streak Saver in Shop or Cheat Day to restore it!
              </p>
            ) : streak <= 0 ? (
              <p className="text-[11px] text-muted-foreground">
                Start your streak today to earn {streakPointsForDay(1)} Nutri Points!
              </p>
            ) : canClaimStreakPoints ? (
              <div className="space-y-2">
                <p className="text-xs text-foreground/80">
                  Day {streak} reward: <span className="font-bold text-amber-700 dark:text-amber-300">+{streakPointsForToday} pts</span>
                </p>
                <Button
                  type="button"
                  onClick={handleClaim}
                  className="w-full rounded-xl bg-leaf text-primary-foreground hover:bg-leaf/90"
                >
                  <Coins className="h-4 w-4" /> Claim +{streakPointsForToday} Nutri Points
                </Button>
              </div>
            ) : (
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-leaf flex items-center justify-center gap-1">
                  <Check className="h-3.5 w-3.5" /> Claimed today (+{streakPointsForToday} pts)
                </p>
                <p className="text-[10px] text-muted-foreground">
                  Tomorrow (Day {streak + 1}): +{nextDayPts} pts
                </p>
              </div>
            )}
          </div>

          {streakBrokenToday ? (
            <p className="text-center text-sm font-medium text-muted-foreground">
              Streak broken today. Start fresh tomorrow!
            </p>
          ) : streak >= 100 ? (
            <p className="text-center text-sm font-medium text-leaf">
              You have turned healthy eating into a lifestyle
            </p>
          ) : null}
          {strictStreak && !streakBrokenToday && (
            <div className="w-full rounded-xl bg-muted/50 p-3 text-xs space-y-1">
              {streakCountsToday ? (
                <p className="font-semibold text-leaf">Today counts toward your streak ✓</p>
              ) : (
                <>
                  <p className="font-semibold text-foreground">To count today, you still need:</p>
                  <ul className="list-disc pl-4 text-muted-foreground">
                    {streakGoalHintsToday.slice(0, 4).map((h) => (
                      <li key={h}>{h}</li>
                    ))}
                  </ul>
                </>
              )}
              <p className="text-muted-foreground pt-1">
                A day counts when calories are within {STREAK_LIMITS.caloriesUnder} below / {STREAK_LIMITS.caloriesOver} above your goal,
                protein is at most {STREAK_LIMITS.proteinUnder} g short, and carbs and fat are within {STREAK_LIMITS.carbsOff} g and {STREAK_LIMITS.fatOff} g.
              </p>
            </div>
          )}
          <p className="text-center text-sm italic text-foreground/80">"{slogan}"</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}import { Dialog, DialogContent, DialogTrigger, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Flame } from "lucide-react";
import { useApp } from "@/state/AppState";
import { STREAK_LIMITS } from "@/lib/streak-rules";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import { useMemo } from "react";

const SLOGANS = [
  "Every healthy choice counts.",
  "Consistency beats perfection.",
  "One meal at a time, one step closer.",
  "Your future self will thank you.",
  "Small habits create big results.",
  "Keep the streak alive!",
  "Healthy today, stronger tomorrow.",
  "Progress, not perfection.",
  "Nutrition is an investment, not an expense.",
  "You're building a healthier version of yourself.",
];

function dayOfYear(d: Date) {
  const start = new Date(d.getFullYear(), 0, 0);
  const diff = d.getTime() - start.getTime();
  return Math.floor(diff / 86400000);
}

export function StreakDialog({ trigger }: { trigger: ReactNode }) {
  const { streak, streakBrokenToday, strictStreak, streakCountsToday, streakGoalHintsToday } = useApp();

  const slogan = useMemo(() => SLOGANS[dayOfYear(new Date()) % SLOGANS.length], []);

  let flameColor = "#fb923c"; // default orange
  let strokeW = 2;
  if (streakBrokenToday) flameColor = "#9ca3af"; // muted gray
  else if (streak >= 100) flameColor = "#22c55e"; // green
  else if (streak >= 50) flameColor = "#3b82f6"; // blue
  else if (streak >= 7) strokeW = 3; // bolder orange

  return (
    <Dialog>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-xs">
        <DialogHeader>
          <DialogTitle className="text-center">Your Streak</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col items-center gap-3 py-2">
          <span className="relative inline-flex">
            <Flame
              className="h-24 w-24"
              style={{ color: flameColor }}
              fill={flameColor}
              strokeWidth={strokeW}
            />
            {streakBrokenToday && (
              <span aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center">
                {/* diagonal gap dividing the flame in two */}
                <span className="block h-[3px] w-[130%] rotate-[35deg] bg-background" />
              </span>
            )}
          </span>
          <div className="text-center">
            <div className={cn("font-display text-4xl font-bold", streakBrokenToday && "text-muted-foreground line-through")} style={{ color: streakBrokenToday ? undefined : flameColor }}>
              {streak}
            </div>
            <div className="text-sm text-muted-foreground">
              {streak === 1 ? "Day Streak" : "Days Streak"}
            </div>
          </div>
          {streakBrokenToday ? (
            <p className="text-center text-sm font-medium text-muted-foreground">
              Streak broken today. Start fresh tomorrow!
            </p>
          ) : streak >= 100 ? (
            <p className="text-center text-sm font-medium text-leaf">
              You have turned healthy eating into a lifestyle
            </p>
          ) : null}
          {strictStreak && !streakBrokenToday && (
            <div className="w-full rounded-xl bg-muted/50 p-3 text-xs space-y-1">
              {streakCountsToday ? (
                <p className="font-semibold text-leaf">Today counts toward your streak ✓</p>
              ) : (
                <>
                  <p className="font-semibold text-foreground">To count today, you still need:</p>
                  <ul className="list-disc pl-4 text-muted-foreground">
                    {streakGoalHintsToday.slice(0, 4).map((h) => <li key={h}>{h}</li>)}
                  </ul>
                </>
              )}
              <p className="text-muted-foreground pt-1">
                A day counts when calories are within {STREAK_LIMITS.caloriesUnder} below / {STREAK_LIMITS.caloriesOver} above your goal,
                protein is at most {STREAK_LIMITS.proteinUnder} g short, and carbs and fat are within {STREAK_LIMITS.carbsOff} g and {STREAK_LIMITS.fatOff} g.
              </p>
            </div>
          )}
          <p className="text-center text-sm italic text-foreground/80">"{slogan}"</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
