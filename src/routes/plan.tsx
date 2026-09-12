import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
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
import { createMealPlan, checkPantryItem } from "@/lib/meal-plan.functions";
import type { MealPlanResult } from "@/lib/meal-plan.server";
import { ListPlus, Loader2, Sparkles, X, ShoppingBasket, Trophy } from "lucide-react";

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
  if (!app.user) {
    if (app.cloudRestoring) return <div className="min-h-screen bg-muted/40" />;
    return <OnboardingForm />;
  }

  const { language, pantry, setPantry } = app;
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<MealPlanResult | null>(null);
  const run = useServerFn(createMealPlan);
  const checkItem = useServerFn(checkPantryItem);

  const addDraft = async () => {
    const parts = draft
      .split(/[,\n]/)
      .map((p) => p.trim())
      .filter(Boolean);
    if (!parts.length || checking) return;
    setChecking(true);
    try {
      const next = [...pantry];
      for (const p of parts) {
        if (next.length >= 60) break;
        if (next.some((n) => n.toLowerCase() === p.toLowerCase())) continue;
        // Verify the item is a real food before adding it to the list.
        const verdict = await checkItem({ data: { name: p } });
        if (verdict?.valid) next.push(p);
        else {
          playError();
          toast.error(verdict?.reason ?? `"${p}" doesn't look like a real food item.`);
        }
      }
      if (next.length !== pantry.length) {
        setPantry(next);
        playTap();
      }
      setDraft("");
    } catch {
      playError();
      toast.error(t(language, "Could not verify that item. Try again."));
    } finally {
      setChecking(false);
    }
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
    setLoading(true);
    setResult(null);
    try {
      const res = (await run({
        data: {
          items: pantry,
          diet: app.diet,
          goal: app.user!.goal,
          calorieTarget: app.calorieTarget,
          proteinTarget: app.proteinTarget,
          carbsTarget: app.carbsTarget,
          fatTarget: app.fatTarget,
          language,
          age: app.user!.age,
          gender: app.user!.gender,
          heightCm: app.user!.height,
          weightKg: app.user!.weight,
          activity: app.user!.activityLevel,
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
      <section className="rounded-2xl border bg-card p-4 shadow-sm">
        <div className="flex items-center gap-2">
          <ShoppingBasket className="h-5 w-5 text-leaf" />
          <h1 className="font-display text-lg font-semibold">{t(language, "Meal Plan")}</h1>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          {t(language, "Tell us what you have at home and we'll build a healthy day of meals from it.")}
        </p>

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
              <Button onClick={addDraft} disabled={!draft.trim()}>
                {t(language, "Add")}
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

      {result?.ok && (
        <>
          {result.summary && (
            <section className="rounded-2xl border bg-leaf-soft/50 p-4 text-sm">{result.summary}</section>
          )}

          <section className="rounded-2xl border bg-card p-4 shadow-sm">
            <h2 className="text-xs font-semibold tracking-wide text-muted-foreground">
              {t(language, "YOUR PLAN FOR TODAY")}
            </h2>
            <div className="mt-3 space-y-3">
              {result.plan.map((p, i) => (
                <div key={i} className="rounded-xl border p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-leaf">{t(language, p.meal)}</span>
                    <span className="text-xs text-muted-foreground">
                      {p.calories} kcal · {p.protein} g {t(language, "Protein")}
                    </span>
                  </div>
                  <div className="mt-0.5 font-medium">{p.dish}</div>
                  {p.uses.length > 0 && (
                    <div className="mt-1 text-xs text-muted-foreground">{p.uses.join(" · ")}</div>
                  )}
                  {p.note && <p className="mt-1 text-xs text-muted-foreground">{p.note}</p>}
                </div>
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
    </PhoneFrame>
  );
}
