import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { OnboardingForm } from "@/components/nw/OnboardingForm";
import { SignInGate } from "@/components/nw/SignInGate";
import { useSession } from "@/hooks/use-session";
import { useCloudProfile } from "@/hooks/use-cloud-profile";

import { useApp } from "@/state/AppState";
import { PhoneFrame } from "@/components/nw/Shell";
import { FOODS } from "@/data/foods";
import { getRecommendationPicks, type RecommendationPick } from "@/data/recommend";
import { getAiRecommendations } from "@/lib/recommend.functions";
import {
  Flame,
  Beef,
  Wheat,
  Droplet,
  Lightbulb,
  ChevronRight,
  Check,
  Leaf,
  Sparkles,
  Trophy,
  PartyPopper,
  AlertTriangle,
  MoonStar,
  Loader2,
  BookOpen,
  ShieldCheck,
} from "lucide-react";
import { fastModeInfo } from "@/data/fasts";
import { FoodSearchDialog } from "@/components/nw/FoodSearchDialog";
import { EatingWindowBanner } from "@/components/nw/EatingWindowBanner";
import { WeighInReminder } from "@/components/nw/WeightDialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import { FoodRecipeDialog } from "@/components/nw/FoodRecipeDialog";
import { rt } from "@/lib/recipe-i18n";
import { computeScore } from "@/lib/score";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "NutriNext — Eat Right. Live Bright." },
      { name: "description", content: "Personalized nutrition tracker for Indian meals — calories, macros, and daily insights." },
    ],
  }),
  component: Home,
});

function Home() {
  const app = useApp();
  const [trophy, setTrophy] = useState(false);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [recipeId, setRecipeId] = useState<string | null>(null);
  const { user: authUser, loading: authLoading } = useSession();
  const { restoring } = useCloudProfile();
  const [guest, setGuest] = useState(() => {
    try {
      return localStorage.getItem("nn_guest") === "1";
    } catch {
      return false;
    }
  });

  const targets = { protein: app.proteinTarget, carbs: app.carbsTarget, fat: app.fatTarget, calories: app.calorieTarget };
  const [hour, setHour] = useState(() => new Date().getHours());
  useEffect(() => {
    const timer = setInterval(() => setHour(new Date().getHours()), 60_000);
    return () => clearInterval(timer);
  }, []);
  const ruleBased = useMemo(
    () =>
      app.user
        ? getRecommendationPicks({
            diet: app.diet,
            goal: app.user.goal,
            totals: app.totals,
            targets,
            loggedFoodIds: app.todayLogs.map((l) => l.food.id),
            hour,
            conditions: app.user.conditions,
          })
        : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [app.user, app.diet, app.totals, app.todayLogs, app.proteinTarget, app.carbsTarget, app.fatTarget, app.calorieTarget, hour],
  );
  const needsFood = ruleBased.length > 0;
  const loggedKey = app.todayLogs.map((l) => l.food.id).join(",");
  const condKey = (app.user?.conditions ?? []).join(",");
  const gaps = {
    protein: Math.max(0, targets.protein - app.totals.protein),
    carbs: Math.max(0, targets.carbs - app.totals.carbs),
    fat: Math.max(0, targets.fat - app.totals.fat),
    calories: Math.max(0, targets.calories - app.totals.calories),
  };
  const gapKey = [Math.round(gaps.protein / 10), Math.round(gaps.carbs / 20), Math.round(gaps.fat / 10), Math.round(gaps.calories / 100)].join("_");
  const moment = hour < 11 ? "breakfast" : hour < 15 ? "lunch" : hour < 19 ? "evening snack" : "dinner";
  const [aiPicks, setAiPicks] = useState<{ id: string; reason: string }[] | null>(null);
  const [aiState, setAiState] = useState<"idle" | "loading" | "ready" | "failed">("idle");
  useEffect(() => {
    if (!app.user || !needsFood || app.isCheatToday || app.fastToday) {
      setAiPicks(null);
      setAiState("idle");
      return;
    }
    const cacheKey = `nn_ai_rec_${app.diet}_${app.user.goal}_${moment}_${app.language}_${gapKey}_${condKey}_${loggedKey}`;
    try {
      const cached = sessionStorage.getItem(cacheKey);
      if (cached) {
        setAiPicks(JSON.parse(cached));
        setAiState("ready");
        return;
      }
    } catch {
      /* ignore */
    }
    let cancelled = false;
    setAiState("loading");
    const timer = setTimeout(() => {
      getAiRecommendations({
        data: {
          diet: app.diet,
          goal: app.user?.goal ?? "Maintain Weight",
          moment,
          gaps,
          targets,
          loggedIds: app.todayLogs.map((l) => l.food.id),
          language: app.language === "Hindi" ? "hi" : "en",
          conditions: app.user?.conditions ?? [],
        },
      })
        .then((res) => {
          if (cancelled) return;
          if (res.ok && res.picks.length >= 3) {
            setAiPicks(res.picks);
            setAiState("ready");
            try {
              sessionStorage.setItem(cacheKey, JSON.stringify(res.picks));
            } catch {
              /* ignore */
            }
          } else {
            setAiPicks(null);
            setAiState("failed");
          }
        })
        .catch(() => {
          if (!cancelled) {
            setAiPicks(null);
            setAiState("failed");
          }
        });
    }, 800);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsFood, app.diet, app.user?.goal, moment, app.language, gapKey, condKey, loggedKey, app.isCheatToday, app.fastToday]);

  const loggedNow = new Set(app.todayLogs.map((l) => l.food.id));
  const picks: RecommendationPick[] =
    !needsFood || app.isCheatToday
      ? []
      : aiState === "failed"
        ? ruleBased
        : (aiPicks ?? [])
            .filter((p) => !loggedNow.has(p.id) && FOODS.some((f) => f.id === p.id))
            .map((p) => ({ id: p.id, reason: p.reason, score: 0 }));

  if (!app.user) {
    if (authLoading || restoring) return <div className="min-h-screen bg-muted/40" />;
    if (!authUser && !guest) {
      return (
        <SignInGate
          onGuest={() => {
            try {
              localStorage.setItem("nn_guest", "1");
            } catch {
              /* ignore */
            }
            setGuest(true);
          }}
        />
      );
    }
    return <OnboardingForm />;
  }

  const quickAddRecommended = (foodId: string) => {
    const hr = new Date().getHours();
    const meal = hr < 11 ? "Breakfast" : hr < 15 ? "Lunch" : hr < 19 ? "Evening" : "Dinner";
    const food = FOODS.find((f) => f.id === foodId);
    app.addLog(foodId, meal as never);
    toast.success(`${food?.name ?? "Meal"} added to ${meal}`);
    setTrophy(true);
    setTimeout(() => setTrophy(false), 2400);
  };

  const goalLabel = app.user?.goal ?? "your goal";
  const macros = [
    {
      key: "Calories",
      icon: Flame,
      value: Math.round(app.totals.calories),
      target: app.calorieTarget,
      unit: "kcal",
      color: "var(--calorie)",
      explain: `Mifflin-St Jeor BMR × activity multiplier, adjusted for ${goalLabel} (safe ±20%, capped 500 kcal).`,
    },
    {
      key: "Protein",
      icon: Beef,
      value: Math.round(app.totals.protein),
      target: app.proteinTarget,
      unit: "g",
      color: "var(--protein)",
      explain: `Set from your healthy body weight and goal (${
        app.user?.conditions?.includes("kidney")
          ? "0.8"
          : app.user?.goal === "Lose Weight"
            ? "1.4"
            : app.user?.goal === "Gain Weight"
              ? "1.6"
              : "1.0"
      } g/kg).`,
    },
    {
      key: "Carbs",
      icon: Wheat,
      value: Math.round(app.totals.carbs),
      target: app.carbsTarget,
      unit: "g",
      color: "var(--carbs)",
      explain: "Remaining calories after protein and fat, converted to grams (4 kcal/g).",
    },
    {
      key: "Fat",
      icon: Droplet,
      value: Math.round(app.totals.fat),
      target: app.fatTarget,
      unit: "g",
      color: "var(--fat)",
      explain: `${app.user?.goal === "Lose Weight" ? "22.5%" : app.user?.goal === "Gain Weight" ? "30%" : "25%"} of total calories (9 kcal/g), floored at 0.5 g/kg.`,
    },
  ];

  const deficiencies = [
    app.totals.protein < app.proteinTarget * 0.8 && {
      level: "Low",
      name: "Protein",
      desc: `${Math.max(0, Math.round(app.proteinTarget - app.totals.protein))}g less than needed`,
      color: "bg-red-100 text-red-600",
    },
    app.totals.calories < app.calorieTarget * 0.6 && {
      level: "Low",
      name: "Calories",
      desc: `${Math.max(0, Math.round(app.calorieTarget - app.totals.calories))} kcal to go`,
      color: "bg-amber-100 text-amber-700",
    },
  ].filter(Boolean) as { level: string; name: string; desc: string; color: string }[];

  const fiberConsumed = app.todayLogs.reduce((s, l) => s + l.food.carbs * 0.1, 0);
  const microRich = new Set(
    app.todayLogs
      .filter((l) => /palak|methi|moong|guava|orange|mosambi|curd|yogurt|milk|paneer|egg|salmon|tuna|spinach|beetroot|drumstick|pomegranate|kiwi/i.test(l.food.name))
      .map((l) => l.food.id),
  ).size;
  const scoreBreakdown = computeScore({
    calories: { consumed: app.totals.calories, required: app.calorieTarget },
    protein: { consumed: app.totals.protein, required: app.proteinTarget },
    carbs: { consumed: app.totals.carbs, required: app.carbsTarget },
    fat: { consumed: app.totals.fat, required: app.fatTarget },
    fiber: { consumed: fiberConsumed, required: 25 },
    water: { consumed: app.water, required: app.waterTarget },
    micronutrients: { consumed: microRich, required: 3 },
  });
  const healthScore = scoreBreakdown.total;

  const hi = app.language === "Hindi";
  const fm = app.fastToday ? fastModeInfo(app.fastToday.mode) : null;
  const fastTips = fm ? (hi ? fm.tipsHi : fm.tips) : [];

  return (
    <PhoneFrame>
      <EatingWindowBanner />
      <WeighInReminder />
      {/* Cheat day / streak saver / fast / streak status */}
      <section
        className={`rounded-2xl border p-3 flex items-center gap-3 ${
          app.fastToday && app.fastRuleBrokenToday
            ? "bg-red-50 border-red-200"
            : app.fastToday
              ? "bg-orange-50 border-orange-200"
              : app.isStreakSavedToday
                ? "bg-emerald-50 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-900/50"
                : app.isCheatToday
                  ? "bg-purple-50 border-purple-200"
                  : app.streakBrokenToday
                    ? "bg-red-50 border-red-200"
                    : "bg-card"
        }`}
      >
        {app.fastToday && app.fastRuleBrokenToday ? (
          <>
            <div className="h-10 w-10 rounded-xl bg-red-200 flex items-center justify-center">
              <AlertTriangle className="h-5 w-5 text-red-700" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-bold text-red-700">{hi ? "लगातार 2 से ज़्यादा दिन उपवास" : "Fasted more than 2 days in a row"}</div>
              <div className="text-[11px] text-red-700/80">
                {hi
                  ? "उपवास 2 दिन से आगे नहीं चल सकता — स्ट्रीक टूट गई। आज का उपवास रद्द करें तो वापस मिल जाएगी।"
                  : "Fasts can't go beyond 2 consecutive days — the streak broke. Undo today's fast to restore it."}
              </div>
            </div>
            <button
              onClick={() => {
                app.undoFast();
                toast.success(hi ? "उपवास रद्द — स्ट्रीक वापस मिल गई।" : "Fast undone — your streak is restored.");
              }}
              className="shrink-0 rounded-xl border border-red-300 bg-white text-red-700 text-xs font-semibold px-3 py-2 active:scale-95 transition"
            >
              Undo Fast
            </button>
          </>
        ) : app.fastToday && fm ? (
          <>
            <div className="h-10 w-10 rounded-xl bg-orange-200 flex items-center justify-center">
              <MoonStar className="h-5 w-5 text-orange-700" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-bold text-orange-800">
                {hi ? fm.nameHi : fm.name} — {hi ? `दिन ${app.fastToday.day}` : `Day ${app.fastToday.day}`}
              </div>
              <div className="text-[11px] text-orange-700/80">{fastTips[new Date().getDate() % fastTips.length]}</div>
            </div>
            <button
              onClick={() => {
                app.undoFast();
                toast.success(hi ? "उपवास रद्द — अब भोजन दर्ज कर सकते हैं।" : "Fast undone — you can log meals again.");
              }}
              className="shrink-0 rounded-xl border border-orange-300 bg-white text-orange-700 text-xs font-semibold px-3 py-2 active:scale-95 transition"
            >
              Undo
            </button>
          </>
        ) : app.isStreakSavedToday ? (
          <>
            <div className="h-10 w-10 rounded-xl bg-emerald-200 flex items-center justify-center">
              <ShieldCheck className="h-5 w-5 text-emerald-800" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-bold text-emerald-800 dark:text-emerald-300">Streak Saver Active 🛡️</div>
              <div className="text-[11px] text-emerald-700/80 dark:text-emerald-300/80">
                Your Streak Saver protected your streak today — keep going!
              </div>
            </div>
          </>
        ) : app.isCheatToday ? (
          <>
            <div className="h-10 w-10 rounded-xl bg-purple-200 flex items-center justify-center">
              <PartyPopper className="h-5 w-5 text-purple-700" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-bold text-purple-800">Cheat Day Active 🎉</div>
              <div className="text-[11px] text-purple-700/80">Enjoy whatever you want — your streak is safe today.</div>
            </div>
            <button
              onClick={() => {
                app.undoCheatDay();
                toast.success("Cheat day undone — it's available again this month.");
              }}
              className="shrink-0 rounded-xl border border-purple-300 bg-white text-purple-700 text-xs font-semibold px-3 py-2 active:scale-95 transition"
            >
              Undo
            </button>
          </>
        ) : app.streakBrokenToday ? (
          <>
            <div className="h-10 w-10 rounded-xl bg-red-200 flex items-center justify-center">
              <AlertTriangle className="h-5 w-5 text-red-700" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-bold text-red-700">Streak broken today</div>
              <div className="text-[11px] text-red-700/80">
                You exceeded your daily limits.{" "}
                {authUser && app.streakSavers > 0
                  ? "Use a Streak Saver in Shop or a Cheat Day to save it."
                  : "Use a cheat day to save it."}
              </div>
            </div>
            <div className="flex flex-col gap-1 shrink-0">
              {!app.cheatUsedThisMonth && (
                <button
                  onClick={() => {
                    app.useCheatDay();
                    toast.success("Cheat day used — streak saved!");
                  }}
                  className="rounded-xl bg-purple-600 text-white text-xs font-semibold px-3 py-1.5 active:scale-95 transition"
                >
                  Use Cheat Day
                </button>
              )}
              {authUser && app.streakSavers > 0 && (
                <Link
                  to="/shop"
                  className="rounded-xl bg-emerald-600 text-white text-center text-xs font-semibold px-3 py-1.5 active:scale-95 transition"
                >
                  Use Streak Saver
                </Link>
              )}
            </div>
          </>
        ) : (
          <>
            <div className="h-10 w-10 rounded-xl bg-leaf-soft flex items-center justify-center">
              <PartyPopper className="h-5 w-5 text-leaf" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-bold text-leaf">Monthly Cheat Day</div>
              <div className="text-[11px] text-muted-foreground">
                {app.cheatUsedThisMonth ? "Already used this month — back next month!" : "Eat whatever you want — once a month, no streak penalty."}
              </div>
            </div>
            {!app.cheatUsedThisMonth && (
              <button
                onClick={() => {
                  app.useCheatDay();
                  toast.success("Cheat day activated for today 🎉");
                }}
                className="shrink-0 rounded-xl bg-leaf text-primary-foreground text-xs font-semibold px-3 py-2 active:scale-95 transition"
              >
                Use Today
              </button>
            )}
          </>
        )}
      </section>

      {/* Daily overview */}
      <section data-tour="home-overview" className="rounded-2xl border bg-card p-4">
        <h2 className="text-xs font-bold tracking-wider text-leaf mb-3">DAILY OVERVIEW</h2>
        <div className="grid grid-cols-4 gap-3">
          {macros.map((m) => {
            const pct = Math.min(100, Math.round((m.value / m.target) * 100 || 0));
            const Icon = m.icon;
            return (
              <div key={m.key} className="text-center" title={m.explain}>
                <div className="flex items-center justify-center gap-1 text-xs text-foreground/80">
                  <Icon className="h-3.5 w-3.5" style={{ color: m.color }} />
                  <span className="font-medium">{m.key}</span>
                </div>
                <div className="mt-1.5 font-display text-xl font-bold" style={{ color: m.color }}>
                  {m.value}
                  <span className="text-xs text-muted-foreground"> / {m.target}</span>
                </div>
                <div className="text-[10px] text-muted-foreground">{m.unit}</div>
                <div className="mt-2 h-1.5 w-full rounded-full bg-muted overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: m.color }} />
                </div>
                <div className="text-[10px] mt-1" style={{ color: m.color }}>
                  {pct}%
                </div>
              </div>
            );
          })}
        </div>

        <div
          className="mt-4 flex items-center gap-3 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/40 px-3 py-2"
          title="Water target: ~35 ml per kg body weight (+500 ml if very/extra active)."
        >
          <Droplet className="h-4 w-4 text-blue-500" />
          <div className="flex-1 min-w-0">
            <div className="text-xs font-semibold text-blue-700 dark:text-blue-300">Water</div>
            <div className="text-[10px] text-blue-700/70 dark:text-blue-300/70">~35 ml / kg body weight</div>
          </div>
          <div className="text-sm font-bold text-blue-700 dark:text-blue-300">
            {app.water} / {app.waterTarget} glasses
          </div>
        </div>

        {!app.isCheatToday && !app.fastToday && deficiencies.length > 0 && (
          <div className="mt-5 border-t pt-4">
            <h3 className="text-xs font-bold tracking-wider text-red-500 mb-3">DEFICIENCIES TODAY</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {deficiencies.map((d, i) => (
                <div key={i} className={`flex items-center gap-2 rounded-xl ${d.color} px-3 py-2`}>
                  <span className="text-[10px] font-semibold rounded-full bg-white/70 px-2 py-0.5">{d.level}</span>
                  <div className="leading-tight">
                    <div className="text-xs font-semibold">{d.name}</div>
                    <div className="text-[10px] opacity-80">{d.desc}</div>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-muted-foreground flex items-start gap-1.5">
              <Lightbulb className="h-3.5 w-3.5 text-amber-500 mt-0.5 shrink-0" />
              Tip: Include more protein-rich foods to close today's gap.
            </p>
          </div>
        )}
      </section>

      {!app.isCheatToday && !app.fastToday && needsFood && picks.length === 0 && aiState !== "failed" && (
        <section className="rounded-2xl border border-leaf/30 bg-leaf-soft/30 p-4 flex items-center gap-3">
          <Loader2 className="h-5 w-5 text-leaf animate-spin" />
          <div className="text-sm font-semibold text-leaf">Finding the best foods for you…</div>
        </section>
      )}

      {!app.isCheatToday && !app.fastToday && picks.length > 0 && (
        <section
          data-tour="home-recommendations"
          className="relative rounded-2xl bg-gradient-to-br from-leaf-soft to-leaf-soft/40 p-4 ring-2 ring-leaf/40 shadow-lg shadow-leaf/10"
        >
          <span className="absolute -top-2 left-4 inline-flex items-center gap-1 rounded-full bg-leaf text-primary-foreground text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 shadow">
            <Sparkles className="h-3 w-3" /> For You
          </span>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-bold tracking-wider text-leaf">FILL YOUR DEFICIENCIES</h2>
            <Dialog>
              <DialogTrigger asChild>
                <button className="text-xs text-leaf font-semibold flex items-center gap-0.5 active:scale-95 transition">
                  See All <ChevronRight className="h-3 w-3" />
                </button>
              </DialogTrigger>
              <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2 text-leaf">
                    <Sparkles className="h-4 w-4" /> Recommended for You
                  </DialogTitle>
                  <DialogDescription>Picks chosen to close today's nutrient gaps — nothing extra.</DialogDescription>
                </DialogHeader>
                <div className="space-y-3 mt-2">
                  {picks.map((p) => {
                    const id = p.id;
                    const f = FOODS.find((x) => x.id === id)!;
                    return (
                      <div key={id} className="rounded-2xl border bg-card p-3">
                        <div className="flex items-start gap-3">
                          <div className="h-14 w-14 rounded-xl bg-leaf-soft flex items-center justify-center text-3xl shrink-0">
                            {f.emoji}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <h3 className="font-semibold leading-tight">{f.name}</h3>
                              <span className="text-[10px] font-semibold text-leaf bg-leaf-soft rounded-full px-2 py-0.5 shrink-0">
                                {f.tag ?? "Healthy"}
                              </span>
                            </div>
                            <p className="text-[11px] text-muted-foreground">Serving: {f.serving}</p>
                            <p className="text-[11px] text-leaf mt-0.5">{p.reason}</p>
                          </div>
                        </div>
                        <div className="mt-3 grid grid-cols-4 gap-2 text-center">
                          {[
                            { k: "Cal", v: f.calories, u: "kcal", c: "var(--calorie)" },
                            { k: "Protein", v: f.protein, u: "g", c: "var(--protein)" },
                            { k: "Carbs", v: f.carbs, u: "g", c: "var(--carbs)" },
                            { k: "Fat", v: f.fat, u: "g", c: "var(--fat)" },
                          ].map((m) => (
                            <div key={m.k} className="rounded-lg bg-muted/50 py-1.5">
                              <div className="text-[10px] text-muted-foreground">{m.k}</div>
                              <div className="font-display font-bold text-sm" style={{ color: m.c }}>
                                {m.v}
                              </div>
                              <div className="text-[9px] text-muted-foreground">{m.u}</div>
                            </div>
                          ))}
                        </div>
                        <div className="mt-3 grid grid-cols-2 gap-2">
                          <button
                            onClick={() => setRecipeId(id)}
                            className="flex items-center justify-center gap-1.5 rounded-xl border border-leaf/40 text-leaf text-xs font-semibold py-2 active:scale-95 transition"
                          >
                            <BookOpen className="h-3.5 w-3.5" /> {rt(app.language, "See the recipe")}
                          </button>
                          <button
                            onClick={() => quickAddRecommended(id)}
                            className="rounded-xl bg-leaf text-primary-foreground text-xs font-semibold py-2 active:scale-95 transition"
                          >
                            + Log this meal
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </DialogContent>
            </Dialog>
          </div>
          <div className="flex gap-3 overflow-x-auto -mx-1 px-1 pb-1">
            {picks.map((p) => {
              const f = FOODS.find((x) => x.id === p.id)!;
              return (
                <button key={p.id} onClick={() => setPreviewId(p.id)} className="shrink-0 w-28 text-left active:scale-95 transition">
                  <div className="h-24 w-28 rounded-xl bg-card border-2 border-leaf/20 flex items-center justify-center text-4xl shadow-sm">
                    {f.emoji}
                  </div>
                  <div className="mt-1.5 text-sm font-semibold leading-tight">{f.name}</div>
                  <div className="text-[11px] text-leaf leading-snug">{p.reason}</div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <Dialog open={!!previewId} onOpenChange={(o) => !o && setPreviewId(null)}>
        <DialogContent className="max-w-sm">
          {(() => {
            const f = FOODS.find((x) => x.id === previewId);
            if (!f) return null;
            return (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <span className="text-2xl">{f.emoji}</span> {f.name}
                  </DialogTitle>
                  <DialogDescription>
                    Serving: {f.serving} · {f.tag ?? "Healthy pick"}
                  </DialogDescription>
                  {(() => {
                    const p = picks.find((x) => x.id === previewId);
                    return p ? <p className="text-[11px] text-leaf">{p.reason}</p> : null;
                  })()}
                </DialogHeader>
                <div className="grid grid-cols-4 gap-2 text-center mt-1">
                  {[
                    { k: "Cal", v: f.calories, u: "kcal", c: "var(--calorie)" },
                    { k: "Protein", v: f.protein, u: "g", c: "var(--protein)" },
                    { k: "Carbs", v: f.carbs, u: "g", c: "var(--carbs)" },
                    { k: "Fat", v: f.fat, u: "g", c: "var(--fat)" },
                  ].map((m) => (
                    <div key={m.k} className="rounded-xl bg-muted/50 py-2">
                      <div className="text-[10px] text-muted-foreground">{m.k}</div>
                      <div className="font-display font-bold text-base" style={{ color: m.c }}>
                        {m.v}
                      </div>
                      <div className="text-[9px] text-muted-foreground">{m.u}</div>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => {
                    setRecipeId(f.id);
                    setPreviewId(null);
                  }}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-leaf/40 text-leaf text-sm font-semibold py-2.5 active:scale-95 transition"
                >
                  <BookOpen className="h-4 w-4" /> {rt(app.language, "See the recipe")}
                </button>
                <button
                  onClick={() => {
                    quickAddRecommended(f.id);
                    setPreviewId(null);
                  }}
                  className="mt-2 w-full rounded-xl bg-leaf text-primary-foreground text-sm font-semibold py-2.5 active:scale-95 transition"
                >
                  + Add this meal
                </button>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>

      <FoodRecipeDialog
        food={FOODS.find((x) => x.id === recipeId) ?? null}
        onClose={() => setRecipeId(null)}
        onLog={(id) => {
          quickAddRecommended(id);
          setRecipeId(null);
        }}
      />

      {!app.isCheatToday && !app.fastToday && !needsFood && app.todayLogs.length > 0 && (
        <section className="rounded-2xl border border-leaf/30 bg-leaf-soft/30 p-4 flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-leaf/20 flex items-center justify-center">
            <Check className="h-5 w-5 text-leaf" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-bold text-leaf">You're on track</div>
            <div className="text-[11px] text-muted-foreground">No deficiencies right now — we won't push extra food you don't need.</div>
          </div>
        </section>
      )}

      <section className="rounded-2xl border bg-card p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-bold tracking-wider text-leaf">FOODS EATEN TODAY</h2>
          <Link to="/meals" className="text-xs text-leaf flex items-center gap-0.5 active:scale-95 transition">
            See All <ChevronRight className="h-3 w-3" />
          </Link>
        </div>
        {app.todayLogs.length === 0 && (
          <div className="text-center text-sm text-muted-foreground py-6">
            No meals logged yet today.
            <br />
            <FoodSearchDialog trigger={<button className="text-leaf font-medium mt-2">+ Add your first meal</button>} />
          </div>
        )}
        <ul className="divide-y">
          {app.todayLogs.map((l) => (
            <li key={l.id} className="flex items-center gap-3 py-2.5">
              <div className="h-10 w-10 rounded-lg bg-leaf-soft flex items-center justify-center text-xl">{l.food.emoji}</div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold truncate">{l.food.name}</div>
                <div className="text-[11px] text-muted-foreground">
                  {l.meal} • {l.time}
                  {(l.quantity ?? 1) > 1 ? ` • ×${l.quantity}` : ""}
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm font-semibold">
                  {Math.round(l.food.calories * (l.quantity ?? 1))} <span className="text-[10px] text-muted-foreground">kcal</span>
                </div>
                <div className="text-[11px] text-muted-foreground">
                  {Math.round(l.food.protein * (l.quantity ?? 1) * 10) / 10}g Protein
                </div>
              </div>
              <div className="h-6 w-6 rounded-full bg-leaf-soft flex items-center justify-center">
                <Check className="h-3.5 w-3.5 text-leaf" />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section
        className="rounded-2xl border bg-card p-4"
        title="Calories 30 • Protein 20 • Carbs 15 • Fat 15 • Fiber 10 • Water 5 • Micronutrients 5"
      >
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-xs font-bold tracking-wider text-leaf">DAILY NUTRITION SCORE</h2>
            <p className="text-[11px] text-muted-foreground">Weighted across 7 nutrients (max 100)</p>
          </div>
          <div className="flex items-center gap-2">
            <RingScore value={healthScore} color={scoreBreakdown.rating.color} />
            <div className="text-right">
              <div className="text-sm font-bold" style={{ color: scoreBreakdown.rating.color }}>
                {scoreBreakdown.rating.emoji} {scoreBreakdown.rating.label}
              </div>
              <div className="text-[10px] text-muted-foreground">{`${healthScore} / 100`}</div>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-1">
          {scoreBreakdown.parts.map((p) => {
            const pct = Math.round((p.score / p.max) * 100);
            const unit = p.key === "Calories" ? "" : p.key === "Water" ? " gl" : p.key === "Micros" ? "" : "g";
            const shownConsumed = Math.round(p.consumed);
            const shownReq = Math.round(p.required);
            return (
              <div
                key={p.key}
                className="text-center"
                title={`${p.key}: ${shownConsumed}${unit} of ${shownReq}${unit} (${(p.ratio * 100).toFixed(0)}%) — score ${p.score.toFixed(1)}/${p.max}`}
              >
                <div className="h-12 w-full rounded bg-muted/50 relative overflow-hidden flex items-end">
                  <div className="w-full" style={{ height: `${pct}%`, backgroundColor: scoreBreakdown.rating.color, transition: "height 300ms" }} />
                </div>
                <div className="text-[9px] mt-1 font-medium truncate">{p.key}</div>
                <div className="text-[9px] text-muted-foreground">
                  {shownConsumed}/{shownReq}
                  {unit}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {trophy && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-sm animate-fade-in pointer-events-none">
          <div className="flex flex-col items-center gap-4 px-8 py-6 rounded-3xl bg-card border-2 border-leaf shadow-2xl animate-scale-in">
            <div className="relative">
              <div className="absolute inset-0 rounded-full bg-amber-300/50 blur-2xl animate-pulse" />
              <Trophy
                className="relative h-24 w-24 text-amber-400 drop-shadow-lg"
                style={{ animation: "trophyPop 0.6s cubic-bezier(0.34,1.56,0.64,1)" }}
                strokeWidth={2.2}
              />
            </div>
            <p className="text-base font-semibold text-center text-foreground max-w-[16rem]">Good job — you are filling those gaps! 🎉</p>
          </div>
          <style>{`@keyframes trophyPop{0%{transform:scale(0) rotate(-30deg);opacity:0}60%{transform:scale(1.2) rotate(10deg);opacity:1}100%{transform:scale(1) rotate(0);opacity:1}}`}</style>
        </div>
      )}
    </PhoneFrame>
  );
}

function RingScore({ value, color = "var(--leaf)" }: { value: number; color?: string }) {
  const r = 18;
  const c = 2 * Math.PI * r;
  const off = c - (value / 100) * c;
  return (
    <svg width="44" height="44" viewBox="0 0 44 44">
      <circle cx="22" cy="22" r={r} stroke="var(--leaf-soft)" strokeWidth="4" fill="none" />
      <circle
        cx="22"
        cy="22"
        r={r}
        stroke={color}
        strokeWidth="4"
        fill="none"
        strokeDasharray={c}
        strokeDashoffset={off}
        strokeLinecap="round"
        transform="rotate(-90 22 22)"
      />
      <text x="22" y="26" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--leaf)">{`${value}%`}</text>
    </svg>
  );
}
