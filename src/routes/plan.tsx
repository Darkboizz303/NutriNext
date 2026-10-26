import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { PhoneFrame } from "@/components/nw/Shell";
import { OnboardingForm } from "@/components/nw/OnboardingForm";
import { useApp } from "@/state/AppState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";
import { playTap, playSuccess, playError, playRemove } from "@/lib/sounds";
import { createMealPlan, checkPantryItem, fetchRecipe } from "@/lib/meal-plan.functions";
import { conditionLabel, cleanConditions } from "@/data/conditions";
import type { MealPlanResult, PlanMeal, RecipeResult } from "@/lib/meal-plan.server";
import { RecipeView } from "@/components/nw/RecipeView";
import { ListPlus, Search, ChefHat, Loader2, Plus, Sparkles, X, ShoppingBasket, Trophy } from "lucide-react";

export const Route = createFileRoute("/plan")({
  head: () => ({
    meta: [
      { title: "Meal Plan From Your Kitchen — NutriNext" },
      {
        name: "description",
        content:
          "List the food items you have at home and NutriNext builds a healthy one-day meal plan, ranking your items from healthiest to least healthy.",
      },
      { property: "og:title", content: "Build a meal plan from what you already have" },
      {
        property: "og:description",
        content: "Enter your available items and get a personalised healthy meal plan with a healthiest-first ranking.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PlanPage,
});

function scoreColor(score: number) {
  if (score >= 75) return "bg-leaf text-white";
  if (score >= 50) return "bg-amber-500 text-white";
  return "bg-destructive text-white";
}

function PlanPage() {
  const app = useApp();
  const { language, pantry, setPantry } = app;
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<MealPlanResult | null>(null);
  const [recipeDish, setRecipeDish] = useState<string | null>(null);
  const [recipe, setRecipe] = useState<RecipeResult | null>(null);
  const [recipePlanItem, setRecipePlanItem] = useState<PlanMeal | null>(null);
  const [finderQ, setFinderQ] = useState("");
  const recipeReq = useRef(0);
  const run = useServerFn(createMealPlan);
  const check = useServerFn(checkPantryItem);
  const getRecipe = useServerFn(fetchRecipe);

  if (!app.user) return <OnboardingForm />;

  const addDraft = async () => {
    const parts = draft
      .split(/[,\n]/)
      .map((p) => p.trim())
      .filter(Boolean);
    if (!parts.length || checking) return;
    setChecking(true);
    const next = [...pantry];
    const rejected: string[] = [];
    try {
      for (const p of parts) {
        if (next.length >= 60) break;
        const res = await check({ data: { name: p.slice(0, 60) } });
        if (!res.exists) {
          rejected.push(res.reason);
          continue;
        }
        if (!next.some((n) => n.toLowerCase() === res.name.toLowerCase())) next.push(res.name);
      }
    } catch {
      rejected.push(t(language, "Could not check that item. Please try again."));
    } finally {
      setChecking(false);
    }
    setPantry(next);
    setDraft("");
    if (rejected.length) {
      playError();
      rejected.forEach((r) => toast.error(r));
    } else playTap();
  };

    const openRecipe = async (dish: string, uses?: string[], portion?: string, planItem?: PlanMeal, finder = false) => {
    const myReq = ++recipeReq.current;
    playTap();
    setRecipeDish(dish);
    setRecipe(null);
    setRecipePlanItem(planItem ?? null);
    try {
      const res = await getRecipe({         data: {           dish: dish.slice(0, 80),           items: pantry,           language,           uses: uses?.slice(0, 12),           portion: portion?.slice(0, 200),           finder,           cheat: finder ? app.isCheatToday : undefined,           diet: app.diet,         conditions: cleanConditions(app.user?.conditions),         },       });
      if (myReq === recipeReq.current) setRecipe(res);
    } catch {
      if (myReq === recipeReq.current) setRecipe({ ok: false, reason: t(language, "Could not load the recipe. Please try again.") });
    }
  };

  const addPlannedMeal = () => {
    if (!recipePlanItem) return;
    const p = recipePlanItem;
    const existing = app.customFoods.find((f) => f.name === p.dish && f.calories === Math.round(p.calories));
    const food = existing ?? app.addCustomFood({
      name: p.dish,
      serving: p.portion || "1 serving",
      calories: Math.round(p.calories),
      protein: Math.round(p.protein),
      carbs: Math.round(p.carbs),
      fat: Math.round(p.fat),
    });
    app.addLog(food.id, p.meal);
    playSuccess();
    toast.success(`${p.dish} ${t(language, "added to")} ${t(language, p.meal)}`);
    setRecipeDish(null);
    setRecipePlanItem(null);
  };

  const remove = (item: string) => {
    playRemove();
    setPantry(pantry.filter((p) => p !== item));
  };

  const generate = async () => {
    if (!pantry.length) {
      playError();
      toast.error(t(language, "Add the items you have first."));
      return;
    }
    if (pantry.length < 4) {
      playError();
      toast.error(t(language, "Add at least 4 items for a full plan."));
      return;
    }
    const u = app.user!;
    const bmi = u.height > 0 ? u.weight / Math.pow(u.height / 100, 2) : undefined;
    setLoading(true);
    setResult(null);
    try {
      const res = (await run({
        data: {
          items: pantry,
          diet: app.diet,
          goal: u.goal,
          conditions: cleanConditions(u.conditions),
          bmi: bmi && bmi >= 5 && bmi <= 90 ? Math.round(bmi * 10) / 10 : undefined,
          age: Number.isInteger(u.age) && u.age >= 5 && u.age <= 120 ? u.age : undefined,
          gender: u.gender,
          calorieTarget: Math.round(Math.min(6000, Math.max(800, app.calorieTarget))),
          proteinTarget: Math.min(400, Math.max(10, Math.round(app.proteinTarget))),
          carbsTarget: Math.min(800, Math.max(10, Math.round(app.carbsTarget))),
          fatTarget: Math.min(300, Math.max(5, Math.round(app.fatTarget))),
          language,
        },
      })) as MealPlanResult;
      setResult(res);
      if (res.ok) playSuccess();
      else {
        playError();
        toast.error(res.reason);
      }
    } catch {
      playError();
      toast.error(t(language, "Meal planning failed. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <PhoneFrame>
      <section data-tour="plan-card" className="rounded-2xl border bg-card p-4 shadow-sm">
        <div className="flex items-center gap-2">
          <ShoppingBasket className="h-5 w-5 text-leaf" />
          <h1 className="font-display text-lg font-semibold">{t(language, "Meal Plan")}</h1>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          {t(language, "Tell us what you have at home and we'll build a healthy day of meals from it.")}
        </p>
        {(app.user?.conditions?.length ?? 0) > 0 && (
          <p className="mt-1 text-[11px] text-leaf">
            {language === "Hindi" ? "आपके लिए तैयार: " : "Tailored for: "}
            {app.user!.conditions!.map((c) => conditionLabel(c, language === "Hindi")).join(", ")}
          </p>
        )}

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="mt-3 w-full gap-2" onClick={playTap}>
              <ListPlus className="h-4 w-4" />
              {t(language, "Item List")}
              {pantry.length > 0 && <span className="rounded-full bg-white/20 px-2 text-xs">{pantry.length}</span>}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-[420px]">
            <DialogHeader>
              <DialogTitle>{t(language, "Items you have")}</DialogTitle>
            </DialogHeader>
            <div className="flex gap-2">
              <Input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addDraft();
                  }
                }}
                placeholder={t(language, "e.g. rice, moong dal, curd, tomato")}
              />
              <Button onClick={addDraft} disabled={!draft.trim() || checking}>
                {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : t(language, "Add")}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              {t(language, "Separate several items with a comma.")}
            </p>
            <div className="flex max-h-56 flex-wrap gap-2 overflow-y-auto">
              {pantry.length === 0 && (
                <p className="text-sm text-muted-foreground">{t(language, "No items yet.")}</p>
              )}
              {pantry.map((item) => (
                <span key={item} className="flex items-center gap-1 rounded-full bg-leaf-soft px-3 py-1 text-sm text-leaf">
                  {item}
                  <button aria-label="Remove" onClick={() => remove(item)} className="hover:opacity-70">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              ))}
            </div>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              {t(language, "Done")}
            </Button>
          </DialogContent>
        </Dialog>

        {pantry.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {pantry.slice(0, 12).map((item) => (
              <span key={item} className="rounded-full border px-2.5 py-1 text-xs text-muted-foreground">
                {item}
              </span>
            ))}
            {pantry.length > 12 && (
              <span className="rounded-full border px-2.5 py-1 text-xs text-muted-foreground">+{pantry.length - 12}</span>
            )}
          </div>
        )}

        <Button onClick={generate} disabled={loading} className="mt-3 w-full gap-2" variant="default">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {loading ? t(language, "Building your plan...") : t(language, "Create Meal Plan")}
        </Button>
      </section>

      <section className="rounded-2xl border bg-card p-4 shadow-sm">
        <div className="flex items-center gap-2">
          <ChefHat className="h-5 w-5 text-leaf" />
          <h2 className="font-display text-lg font-semibold">AI Recipe Finder</h2>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Type any dish and get a visual recipe with video{app.isCheatToday ? " — it's your cheat day, so treats are welcome!" : "."}
        </p>
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const d = finderQ.trim();
            if (d) openRecipe(d, undefined, undefined, undefined, true);
          }}
        >
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={finderQ} onChange={(e) => setFinderQ(e.target.value)} placeholder="Which dish do you want to make?" className="pl-9" />
          </div>
          <Button type="submit" disabled={!finderQ.trim()}>Find</Button>
        </form>
      </section>

      {result?.ok && (
        <>
          {result.summary && (
            <section className="rounded-2xl border bg-leaf-soft/50 p-4 text-sm">{result.summary}</section>
          )}

          {result.warnings.length > 0 && (
            <section className="space-y-1 rounded-2xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
              {result.warnings.map((w, i) => (
                <p key={i}>⚠ {w}</p>
              ))}
            </section>
          )}

          <section className="rounded-2xl border bg-card p-4 shadow-sm">
            <h2 className="text-xs font-semibold tracking-wide text-muted-foreground">
              {t(language, "DAY TOTAL VS TARGET")}
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {(
                [
                  ["Calories", "calories", "kcal"],
                  ["Protein", "protein", "g"],
                  ["Carbs", "carbs", "g"],
                  ["Fat", "fat", "g"],
                ] as const
              ).map(([label, key, unit]) => {
                const got = result.totals[key];
                const want = result.targets[key];
                const pct = want > 0 ? Math.round((got / want) * 100) : 0;
                return (
                  <div key={key}>
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">{t(language, label)}</span>
                      <span className="font-medium">
                        {Math.round(got)}/{Math.round(want)} {unit}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className={cn("h-full rounded-full", pct > 115 ? "bg-amber-500" : "bg-leaf")}
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-2xl border bg-card p-4 shadow-sm">
            <h2 className="text-xs font-semibold tracking-wide text-muted-foreground">
              {t(language, "YOUR PLAN FOR TODAY")}
            </h2>
            <div className="mt-3 space-y-3">
              {result.plan.map((p, i) => (
                <button type="button" key={i} onClick={() => openRecipe(p.dish, p.uses, p.portion, p)} className="block w-full rounded-xl border p-3 text-left">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-leaf">
                      {t(language, p.meal)} · {p.time}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {p.calories} kcal · {p.protein} g {t(language, "Protein")}
                    </span>
                  </div>
                  <div className="mt-0.5 font-medium">{p.dish}</div>
                  {p.portion && <div className="mt-0.5 text-xs">{p.portion}</div>}
                  <div className="mt-0.5 text-[11px] text-muted-foreground">
                    C {p.carbs}g · F {p.fat}g
                  </div>
                  {p.uses.length > 0 && (
                    <div className="mt-1 text-xs text-muted-foreground">{p.uses.join(" · ")}</div>
                  )}
                  {p.note && <p className="mt-1 text-xs text-muted-foreground">{p.note}</p>}
                  <p className="mt-1 text-xs font-medium text-leaf">{t(language, "Tap to see how to make it")}</p>
                </button>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border bg-card p-4 shadow-sm">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-leaf" />
              <h2 className="text-xs font-semibold tracking-wide text-muted-foreground">
                {t(language, "YOUR ITEMS — HEALTHIEST FIRST")}
              </h2>
            </div>
            <div className="mt-3 space-y-2">
              {result.ranked.map((r, i) => (
                <div key={`${r.name}-${i}`} className="flex items-start gap-3 rounded-xl border p-3">
                  <span className="text-sm font-semibold text-muted-foreground">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-medium">{r.name}</span>
                      <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", scoreColor(r.healthScore))}>
                        {r.healthScore}
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {r.calories} kcal · P {r.protein}g · C {r.carbs}g · F {r.fat}g
                    </div>
                    {r.why && <p className="text-xs text-muted-foreground">{r.why}</p>}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {result.missing.length > 0 && (
            <section className="rounded-2xl border bg-card p-4 shadow-sm">
              <h2 className="text-xs font-semibold tracking-wide text-muted-foreground">
                {t(language, "WORTH BUYING NEXT")}
              </h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {result.missing.map((m) => (
                  <span key={m} className="rounded-full bg-leaf-soft px-3 py-1 text-sm text-leaf">
                    {m}
                  </span>
                ))}
              </div>
            </section>
          )}
        </>
      )}
      <Dialog open={!!recipeDish} onOpenChange={(o) => { if (!o) { setRecipeDish(null); setRecipePlanItem(null); } }}>
        <DialogContent className="max-w-[460px]">
          <DialogHeader>
            <DialogTitle className="sr-only">{recipeDish}</DialogTitle>
          </DialogHeader>
          {!recipe && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> {t(language, "Loading steps...")}
            </div>
          )}
          {recipe && !recipe.ok && (
            <div className="rounded-xl border border-leaf/30 bg-leaf-soft/60 p-3 text-sm">
              <div className="font-semibold text-leaf">{recipeDish}</div>
              <p className="mt-0.5 text-muted-foreground">{recipe.reason}</p>
            </div>
          )}
          {recipe?.ok && (
            <div className="max-h-[70vh] space-y-3 overflow-y-auto pr-1">
              <RecipeView recipe={recipe} />
              {recipePlanItem && (
                <Button
                  onClick={addPlannedMeal}
                  className="w-full rounded-xl bg-leaf text-primary-foreground hover:bg-leaf/90"
                >
                  <Plus className="h-4 w-4" /> {t(language, "Add this meal to")} {t(language, recipePlanItem.meal)}
                </Button>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </PhoneFrame>
  );
}
