import { Link, useRouterState } from "@tanstack/react-router";
import { Flame, Settings as SettingsIcon, Leaf, PieChartIcon, UtensilsCrossed, Activity, HomeIcon, PlusCircle, CircleUserRound, Trophy, ShoppingBasket } from "lucide-react";
import { useApp } from "@/state/AppState";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import { StreakDialog } from "@/components/nw/StreakDialog";
import { t } from "@/lib/i18n";
import { ADMIN_INFINITY } from "@/lib/admin";

export function NutriHeader({ showClose }: { showClose?: boolean }) {
  const { streak, avatar, streakBrokenToday, language, isAdminUser } = useApp();
  let flameColor = "text-orange-500 fill-orange-500";
  if (isAdminUser) flameColor = "text-green-500 fill-green-500";
  else if (streakBrokenToday) flameColor = "text-muted-foreground fill-muted-foreground/40";
  else if (streak >= 100) flameColor = "text-green-500 fill-green-500";
  else if (streak >= 50) flameColor = "text-blue-500 fill-blue-500";
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between px-4 pt-4 pb-2 bg-background/95 backdrop-blur">
      <StreakDialog
        trigger={
          <button className="flex items-center gap-2 text-leaf transition-transform active:scale-90 hover:opacity-80">
            <span className="relative inline-flex">
              <Flame className={cn("h-5 w-5", flameColor)} strokeWidth={isAdminUser || (!streakBrokenToday && streak >= 7) ? 3 : 2} />
              {!isAdminUser && streakBrokenToday && (
                <span aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  {/* diagonal gap dividing the flame in two */}
                  <span className="block h-[2px] w-[130%] rotate-[35deg] bg-background" />
                </span>
              )}
            </span>
            <div className="leading-tight text-left">
              <div className={cn("text-sm font-semibold", !isAdminUser && streakBrokenToday ? "text-muted-foreground line-through" : "text-leaf")}>{isAdminUser ? ADMIN_INFINITY : streak}</div>
              <div className={cn("text-xs -mt-0.5", !isAdminUser && streakBrokenToday ? "text-muted-foreground" : "text-leaf")}>{t(language, "Day Streak")}</div>
            </div>
          </button>
        }
      />

      <Link to="/" className="flex flex-col items-center">
        <div className="flex items-center gap-1 font-display text-3xl font-bold text-leaf leading-none">
          Nutri<span>Next</span>
          <Leaf className="h-4 w-4 -ml-0.5 -mt-3 text-leaf" />
        </div>
        <div className="text-[10px] text-leaf/70 tracking-wide">Eat Right. Live Bright.</div>
      </Link>
      {showClose ? (
        <Link to="/" className="text-foreground/70 hover:text-foreground text-2xl leading-none px-1">×</Link>
      ) : (
        <Link to="/settings" className="text-foreground/70 hover:text-foreground transition-transform active:scale-90" aria-label="Settings">
          {avatar ? (
            <img src={avatar} alt="Profile" className="h-8 w-8 rounded-full object-cover ring-2 ring-leaf-soft" />
          ) : (
            <SettingsIcon className="h-5 w-5" />
          )}
        </Link>
      )}
    </header>
  );
}

export function TopTabs() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { language } = useApp();
  const tabs = [
    { to: "/", label: t(language, "Daily Nutrition"), icon: PieChartIcon },
    { to: "/meals", label: t(language, "Daily Meal"), icon: UtensilsCrossed },
    { to: "/insights", label: t(language, "Nutritional Status"), icon: Activity },
    { to: "/leaderboard", label: t(language, "Leaderboards"), icon: Trophy },
  ] as const;

  return (
    <div className="px-4">
      <div className="flex gap-1 rounded-2xl border bg-card p-1 shadow-sm">
        {tabs.map((t) => {
          const active = path === t.to;
          const Icon = t.icon;
          return (
            <Link
              key={t.to}
              to={t.to}
              className={cn(
                "flex-1 flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs sm:text-sm font-medium transition-transform active:scale-95",
                active ? "text-leaf border-b-2 border-leaf" : "text-muted-foreground hover:text-leaf/80",
              )}
            >
              <Icon className={cn("h-4 w-4", active && "text-leaf")} />
              <span className="hidden xs:inline sm:inline">{t.label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function BottomNav() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { avatar, language } = useApp();
  const items = [
    { to: "/", icon: HomeIcon, label: t(language, "Home") },
    { to: "/meals", icon: UtensilsCrossed, label: t(language, "Daily Meal"), highlight: true },
    { to: "/plan", icon: ShoppingBasket, label: t(language, "Plan") },
    { to: "/insights", icon: Activity, label: t(language, "Status") },
    { to: "/leaderboard", icon: Trophy, label: t(language, "Ranks") },
    { to: "/settings", icon: CircleUserRound, label: t(language, "Profile"), profile: true },
  ] as const;

  return (
    <nav className="sticky bottom-0 z-30 mt-6 border-t bg-card px-3 py-2">
      <div className="flex items-center justify-between">
        {items.map((it, i) => {
          const Icon = it.icon;
          const active = path === it.to && (it as any).highlight;
          return (
            <Link
              key={i}
              to={it.to}
              className={cn(
                "flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] transition-transform active:scale-90",
                active ? "bg-leaf-soft text-leaf" : "text-muted-foreground hover:text-leaf",
              )}
            >
              {(it as any).profile && avatar ? (
                <img src={avatar} alt="Profile" className="h-6 w-6 rounded-full object-cover ring-1 ring-leaf-soft" />
              ) : (
                <Icon className="h-5 w-5" />
              )}
              <span>{it.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function PhoneFrame({ children, showClose }: { children: ReactNode; showClose?: boolean }) {
  return (
    <div className="min-h-screen bg-muted/40 flex justify-center">
      <div className="w-full max-w-[480px] min-h-screen bg-background flex flex-col shadow-xl">
        <NutriHeader showClose={showClose} />
        <main className="flex-1 px-4 py-4 space-y-4">{children}</main>
        <BottomNav />
      </div>
    </div>
  );
}
