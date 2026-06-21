import { Dialog, DialogContent, DialogTrigger, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Flame } from "lucide-react";
import { useApp } from "@/state/AppState";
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
  const { streak } = useApp();

  const slogan = useMemo(() => SLOGANS[dayOfYear(new Date()) % SLOGANS.length], []);

  let flameColor = "#fb923c"; // default orange
  let strokeW = 2;
  if (streak >= 100) flameColor = "#22c55e"; // green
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
          <Flame
            className="h-24 w-24"
            style={{ color: flameColor }}
            fill={flameColor}
            strokeWidth={strokeW}
          />
          <div className="text-center">
            <div className="font-display text-4xl font-bold" style={{ color: flameColor }}>
              {streak}
            </div>
            <div className="text-sm text-muted-foreground">
              {streak === 1 ? "Day" : "Days"} Streak
            </div>
          </div>
          {streak >= 100 && (
            <p className="text-center text-sm font-medium text-leaf">
              You have turned healthy eating into a lifestyle
            </p>
          )}
          <p className="text-center text-sm italic text-foreground/80">"{slogan}"</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
