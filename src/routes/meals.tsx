import { createFileRoute, Link } from "@tanstack/react-router";
import { OnboardingForm } from "@/components/nw/OnboardingForm";
import { useApp, type MealType } from "@/state/AppState";
import { useSession } from "@/hooks/use-session";
import { PhoneFrame } from "@/components/nw/Shell";
import { FoodSearchDialog } from "@/components/nw/FoodSearchDialog";
import { PhotoMealDialog } from "@/components/nw/PhotoMealDialog";
import { pt } from "@/lib/photo-i18n";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Search,
  SlidersHorizontal,
  Plus,
  Sun,
  Sunrise,
  Sunset,
  Moon,
  MoreVertical,
  Flame,
  Beef,
  Wheat,
  Droplet,
  Copy,
  Trash2,
  Replace,
  MoonStar,
  Camera,
  Coins,
  Check,
} from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { useState } from "react";
import { foodDisplayName } from "@/lib/i18n";
import { localDateKey, shiftDateKey } from "@/lib/dates";
import { FastPicker } from "@/components/nw/FastPicker";
import { FoodInfoDialog } from "@/components/nw/FoodInfoDialog";
import { EatingWindowBanner } from "@/components/nw/EatingWindowBanner";
import { fastModeInfo } from "@/data/fasts";
import { dailyScorePointsBreakdown } from "@/lib/nutri-points";

export const Route = createFileRoute("/meals")({
  head: () => ({ meta: [{ title: "Daily Meal — NutriNext" }] }),
  component: Meals,
});

const MEAL_ICONS: Record<MealType, any> = {
  Breakfast: Sun,
  Lunch: Sunrise,
  Evening: Sunset,
  Dinner: Moon,
};

type MealFilter = MealType | "All";

function Meals() {
  const app = useApp();
  const { user: authUser } = useSession();
  const [q, setQ] = useState("");
  const [mealFilter, setMealFilter] = useState<MealFilter>("All");
  if (!app.user) return <OnboardingForm />;

  const yesterday = shiftDateKey(localDateKey(), -1);
  const yLogs = app.logs.filter((l) => l.date === yesterday).map((l) => ({ ...l, food: app.getFood(l.foodId)! })).filter((l) => l.food);

  const passesFilter = (l: any) => (mealFilter === "All" || l.meal === mealFilter) && (!q || l.food.name.toLowerCase().includes(q.toLowerCase()));
  const filteredToday = app.todayLogs.filter(passesFilter);
  const filteredYesterday = yLogs.filter(passesFilter);

  const filters: MealFilter[] = ["All", "Breakfast", "Lunch", "Evening", "Dinner"];

  const scorePts = dailyScorePointsBreakdown(app.todayLogs.length > 0, app.todayScoreValue);

  const handleClaimScorePoints = () => {
    const pts = app.claimDailyScorePoints();
    if (pts > 0) {
      toast.success(`🪙 Claimed +${pts} Nutri Points!`);
    }
  };

  return (
    <PhoneFrame>
      <EatingWindowBanner />
      <section className="rounded-2xl bg-leaf-soft/60 p-3 space-y-3">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search for a food or meal (e.g., Oats, Dal, Banana)" className="pl-9 rounded-xl bg-card border-0" />
          </div>
          <button
            onClick={() => {
              const idx = filters.indexOf(mealFilter);
              setMealFilter(filters[(idx + 1) % filters.length]);
            }}
            className={`h-10 px-3 rounded-xl border flex items-center gap-1.5 text-xs font-medium ${mealFilter === "All" ? "bg-card text-muted-foreground" : "bg-leaf text-primary-foreground border-leaf"}`}
            title="Cycle meal filter"
          >
            <SlidersHorizontal className="h-4 w-4" />
            {mealFilter}
          </button>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {filters.map((f) => (
            <button
              key={f}
              onClick={() => setMealFilter(f)}
              className={`w-full px-2 py-1 rounded-full text-[11px] border transition-colors ${mealFilter === f ? "bg-leaf text-primary-foreground border-leaf" : "bg-card text-muted-foreground hover:bg-leaf-soft"}`}
            >
              {f}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <FoodSearchDialog
            trigger={
              <button data-tour="add-meal" className="flex-1 flex items-center gap-2 rounded-xl bg-leaf text-primary-foreground p-3 transition-colors hover:bg-leaf/90">
                <div className="h-9 w-9 rounded-full bg-white/20 flex items-center justify-center"><Plus className="h-5 w-5" /></div>
                <div className="text-left">
                  <div className="text-sm font-semibold">Add a Meal</div>
                  <div className="text-[10px] opacity-90">Log your meal and track nutrients</div>
                </div>
              </button>
            }
          />
          <div className="grid grid-cols-2 gap-1.5 shrink-0">
            {(["Breakfast", "Lunch", "Evening", "Dinner"] as MealType[]).map((m) => {
              const Icon = MEAL_ICONS[m];
              return (
                <FoodSearchDialog
                  key={m}
                  defaultMeal={m}
                  trigger={
                    <button className="w-14 h-16 rounded-xl bg-card border flex flex-col items-center justify-center gap-1 text-[10px] transition-colors hover:bg-leaf-soft hover:text-leaf hover:border-leaf">
                      <Icon className="h-5 w-5 text-leaf" />
                      {m}
                    </button>
                  }
                />
              );
            })}
          </div>
        </div>
        <PhotoMealDialog
          trigger={
            <button className="flex w-full items-center gap-2.5 rounded-xl border border-leaf/40 bg-card px-3 py-2.5 text-left transition-colors hover:bg-leaf-soft">
              <Camera className="h-5 w-5 shrink-0 text-leaf" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-leaf">{pt(app.language, "Add with a Photo")}</span>
                <span className="block text-[10px] text-muted-foreground">{pt(app.language, "Snap your food — AI finds the calories & nutrition")}</span>
              </span>
              <span className="shrink-0 text-leaf" aria-hidden="true">›</span>
            </button>
          }
        />
        {app.fastToday ? (
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-orange-300 bg-orange-50 p-3 dark:bg-orange-950/30">
            <div className="flex min-w-0 items-center gap-2.5">
              <MoonStar className="h-5 w-5 shrink-0 text-orange-700 dark:text-orange-300" />
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold">{fastModeInfo(app.fastToday.mode).name}</div>
                <div className="text-xs text-muted-foreground">Day {app.fastToday.day} of max 2 · streak protected</div>
              </div>
            </div>
            <button
              onClick={() => { app.undoFast(); toast.success("Fast undone — you can log meals again."); }}
              className="shrink-0 rounded-lg border border-orange-300 bg-card px-3 py-2 text-xs font-semibold text-orange-800 transition-colors hover:bg-orange-100 dark:text-orange-300 dark:hover:bg-orange-900/40"
            >
              Undo
            </button>
          </div>
        ) : (
          <FastPicker
            trigger={
              <button className="flex w-full items-center gap-2.5 rounded-xl border border-leaf/40 bg-card px-3 py-2.5 text-left transition-colors hover:bg-leaf-soft">
                <MoonStar className="h-5 w-5 shrink-0 text-leaf" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-leaf">Fast Mode</span>
                  <span className="block text-[10px] text-muted-foreground">Choose today’s fasting option</span>
                </span>
                <span className="shrink-0 text-leaf" aria-hidden="true">›</span>
              </button>
            }
          />
        )}
      </section>

      {/* Daily Score Nutri Points Claim Card */}
      <section className="rounded-2xl border border-amber-200 dark:border-amber-800/50 bg-amber-50/60 dark:bg-amber-950/25 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Coins className="h-4 w-4 text-amber-600 dark:text-amber-300" />
            <h2 className="text-xs font-bold tracking-wider text-amber-800 dark:text-amber-300">
              DAILY SCORE NUTRI POINTS
            </h2>
          </div>
          <span className="text-xs font-semibold text-muted-foreground">
            Score: <span className="text-leaf font-bold">{app.todayScoreValue}/100</span>
          </span>
        </div>

        <div className="grid grid-cols-4 gap-1.5 text-center text-[10px]">
          <div className={`rounded-lg border px-1 py-1.5 ${app.todayLogs.length > 0 ? "border-leaf/40 bg-leaf-soft/70 text-leaf font-semibold" : "bg-card text-muted-foreground"}`}>
            Meal<br />+5 pts
          </div>
          <div className={`rounded-lg border px-1 py-1.5 ${app.todayScoreValue >= 70 && app.todayScoreValue <= 80 ? "border-leaf/40 bg-leaf-soft/70 text-leaf font-semibold" : "bg-card text-muted-foreground"}`}>
            70+ Score<br />+10 pts
          </div>
          <div className={`rounded-lg border px-1 py-1.5 ${app.todayScoreValue > 80 && app.todayScoreValue < 90 ? "border-leaf/40 bg-leaf-soft/70 text-leaf font-semibold" : "bg-card text-muted-foreground"}`}>
            &gt;80 Score<br />+15 pts
          </div>
          <div className={`rounded-lg border px-1 py-1.5 ${app.todayScoreValue >= 90 ? "border-leaf/40 bg-leaf-soft/70 text-leaf font-semibold" : "bg-card text-muted-foreground"}`}>
            90+ Score<br />+20 pts
          </div>
        </div>

        {!authUser ? (
          <Link to="/auth" className="block">
            <Button variant="outline" className="w-full rounded-xl border-leaf/40 text-leaf">
              Sign in to access Nutri Points
            </Button>
          </Link>
        ) : app.claimableDailyScorePoints > 0 ? (
          <Button
            onClick={handleClaimScorePoints}
            className="w-full rounded-xl bg-leaf text-primary-foreground hover:bg-leaf/90"
          >
            <Coins className="h-4 w-4" /> Claim +{app.claimableDailyScorePoints} Nutri Points
          </Button>
        ) : scorePts.total > 0 ? (
          <div className="rounded-xl border border-leaf/25 bg-card/80 py-2 text-center text-xs font-semibold text-leaf flex items-center justify-center gap-1">
            <Check className="h-3.5 w-3.5" /> Claimed {app.dailyScoreClaimedToday} pts today — reach higher score tiers for more!
          </div>
        ) : (
          <div className="text-center text-[11px] text-muted-foreground">
            Log a meal today to earn +5 Nutri Points, plus up to +20 bonus for a high daily score.
          </div>
        )}
      </section>

      <section>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-bold">Recently Consumed</h2>
          <button className="text-xs text-leaf">See All ›</button>
        </div>

        <MealGroup title="Today" items={filteredToday} />
        {filteredYesterday.length > 0 && <MealGroup title="Yesterday" items={filteredYesterday} />}
        {filteredToday.length === 0 && filteredYesterday.length === 0 && (
          <div className="text-center text-sm text-muted-foreground py-8 border rounded-2xl">
            Nothing logged{mealFilter !== "All" ? ` for ${mealFilter}` : ""} yet. Tap "Add a Meal" to start tracking.
          </div>
        )}
      </section>

      <section className="rounded-2xl bg-leaf-soft/60 p-3 flex items-center gap-3 text-xs">
        <Stat icon={Flame} label={`Today's Total / ${app.calorieTarget} kcal`} value={`${Math.round(app.totals.calories)} kcal`} color="var(--calorie)" bar={app.totals.calories / app.calorieTarget} />
        <Sep />
        <Stat icon={Beef} label="Protein" value={`${Math.round(app.totals.protein)} g / ${app.proteinTarget} g`} color="var(--protein)" bar={app.totals.protein / app.proteinTarget} />
        <Sep />
        <Stat icon={Wheat} label="Carbs" value={`${Math.round(app.totals.carbs)} g / ${app.carbsTarget} g`} color="var(--carbs)" bar={app.totals.carbs / app.carbsTarget} />
        <Sep />
        <Stat icon={Droplet} label="Fat" value={`${Math.round(app.totals.fat)} g / ${app.fatTarget} g`} color="var(--fat)" bar={app.totals.fat / app.fatTarget} />
      </section>
    </PhoneFrame>
  );
}

function Sep() { return <div className="h-10 w-px bg-border" />; }

function Stat({ icon: Icon, label, value, color, bar }: { icon: any; label: string; value: string; color: string; bar?: number }) {
  return (
    <div className="flex-1 min-w-0">
      <div className="flex items-center gap-1.5">
        <Icon className="h-3.5 w-3.5" style={{ color }} />
        <span className="text-[10px] text-muted-foreground">{label}</span>
      </div>
      <div className="text-[11px] font-semibold truncate">{value}</div>
      {bar !== undefined && (
        <div className="mt-1 h-1 w-full bg-muted rounded-full overflow-hidden">
          <div className="h-full rounded-full" style={{ width: `${Math.min(100, (bar || 0) * 100)}%`, backgroundColor: color }} />
        </div>
      )}
    </div>
  );
}

function MealGroup({ title, items }: { title: string; items: any[] }) {
  const { removeLog, addLog, moveLog, language, updateLogQuantity } = useApp();
  const [info, setInfo] = useState<any | null>(null);
  return (
    <div className="space-y-2 mb-3">
      <FoodInfoDialog
        open={!!info}
        onOpenChange={(v) => { if (!v) setInfo(null); }}
        food={info?.food ?? null}
        quantity={info?.quantity ?? 1}
        meal={info?.meal ?? "Breakfast"}
        time={info?.time ?? ""}
      />
      <div className="text-xs font-semibold text-leaf">{title}</div>
      {items.map((l) => {
        const qty = l.quantity ?? 1;
        return (
          <div key={l.id} className="rounded-2xl border bg-card p-3 flex gap-3 items-start">
            <button
              type="button"
              aria-label={`Nutrition info for ${l.food.name}`}
              onClick={() => setInfo(l)}
              className="h-16 w-16 shrink-0 rounded-xl bg-leaf-soft flex items-center justify-center text-3xl"
            >
              {l.food.emoji}
            </button>
            <div className="flex-1 min-w-0">
              <button type="button" onClick={() => setInfo(l)} className="flex w-full items-center gap-2 text-left">
                <div className="font-semibold text-sm">{foodDisplayName(language, l.food.name)}</div>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-leaf-soft text-leaf">{l.meal} • {l.time}</span>
              </button>

              <div className="mt-2 flex items-center justify-between gap-3">
                <div className="text-[11px] text-muted-foreground truncate">{l.food.serving}</div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    aria-label="Decrease quantity"
                    onClick={() => {
                      const next = Math.max(1, qty - 1);
                      updateLogQuantity(l.id, next);
                    }}
                    className="h-8 w-8 rounded-md border bg-card flex items-center justify-center text-lg"
                  >
                    −
                  </button>
                  <div className="text-sm font-medium w-8 text-center">{qty}</div>
                  <button
                    aria-label="Increase quantity"
                    onClick={() => updateLogQuantity(l.id, qty + 1)}
                    className="h-8 w-8 rounded-md border bg-card flex items-center justify-center text-lg"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button aria-label="Meal options" className="text-muted-foreground self-start p-1 rounded hover:bg-muted">
                  <MoreVertical className="h-4 w-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                <DropdownMenuItem
                  onClick={() => {
                    addLog(l.food.id, l.meal, qty);
                    toast.success(`Duplicated ${l.food.name}`);
                  }}
                >
                  <Copy className="h-4 w-4" /> Duplicate
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    const next: MealType = l.meal === "Breakfast" ? "Lunch" : l.meal === "Lunch" ? "Evening" : l.meal === "Evening" ? "Dinner" : "Breakfast";
                    moveLog(l.id, next);
                    toast(`Moved ${l.food.name} to ${next}`);
                  }}
                >
                  <Replace className="h-4 w-4" /> Move to next meal
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="text-destructive focus:text-destructive"
                  onClick={() => {
                    removeLog(l.id);
                    toast(`Removed ${l.food.name}`);
                  }}
                >
                  <Trash2 className="h-4 w-4" /> Remove meal
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        );
      })}
    </div>
  );
}
