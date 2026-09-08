import { Dialog, DialogContent, DialogTrigger, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Flame } from "lucide-react";
import { useApp } from "@/state/AppState";
import { cn } from "@/lib/utils";
import { ADMIN_INFINITY } from "@/lib/admin";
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
  const { streak, streakBrokenToday: broken, isAdminUser } = useApp();
  const streakBrokenToday = broken && !isAdminUser;

  const slogan = useMemo(() => SLOGANS[dayOfYear(new Date()) % SLOGANS.length], []);

  let flameColor = "#fb923c"; // default orange
  let strokeW = 2;
  if (isAdminUser) { flameColor = "#22c55e"; strokeW = 3; }
  else if (streakBrokenToday) flameColor = "#9ca3af"; // muted gray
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
              {isAdminUser ? ADMIN_INFINITY : streak}
            </div>
            <div className="text-sm text-muted-foreground">
              {isAdminUser ? "Days Streak" : streak === 1 ? "Day Streak" : "Days Streak"}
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
          <p className="text-center text-sm italic text-foreground/80">"{slogan}"</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
