import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ChefHat, Clock, Lightbulb, Loader2, RefreshCw, Users, HeartPulse } from "lucide-react";
import { useApp } from "@/state/AppState";
import { fetchFoodRecipe } from "@/lib/recipe-food.functions";
import type { RecipeData } from "@/lib/recipe-food";
import { rt } from "@/lib/recipe-i18n";
import { foodName } from "@/lib/i18n";
import { cleanConditions } from "@/data/conditions";
import type { FoodItem } from "@/data/foods";

const CACHE_DAYS = 30;

function cacheKey(foodId: string, language: string, diet: string, conditions: string[]) {
  return `nw.recipe.v1:${foodId}:${language}:${diet}:${conditions.join(",")}`;
}

// Saved recipes open instantly the next time. Storage can be blocked or full, so every access is guarded.
function readCache(key: string): RecipeData | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const { at, recipe } = JSON.parse(raw) as { at: number; recipe: RecipeData };
    if (!recipe || !Array.isArray(recipe.steps) || Date.now() - at > CACHE_DAYS * 86_400_000) return null;
    return recipe;
  } catch {
    return null;
  }
}
function writeCache(key: string, recipe: RecipeData) {
  try {
    localStorage.setItem(key, JSON.stringify({ at: Date.now(), recipe }));
  } catch {
    /* ignore */
  }
}

/** Opens for a food and shows an AI-written recipe. Pass food=null to keep it closed. */
export function FoodRecipeDialog({ food, onClose, onLog }: { food: FoodItem | null; onClose: () => void; onLog?: (foodId: string) => void }) {
  const { language, diet, user } = useApp();
  const fetchRecipe = useServerFn(fetchFoodRecipe);
  const L = (key: string, vars?: Record<string, string | number>) => rt(language, key, vars);

  const [recipe, setRecipe] = useState<RecipeData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const runId = useRef(0); // ignore answers for a food the user has already closed or switched away from

  const conditions = cleanConditions(user?.conditions);
  const conditionsKey = conditions.join(",");

  const load = async (f: FoodItem, force = false) => {
    const id = ++runId.current;
    const key = cacheKey(f.id, language, diet, conditions);
    if (!force) {
      const cached = readCache(key);
      if (cached) {
        setRecipe(cached);
        setError(null);
        setLoading(false);
        return;
      }
    }
    setRecipe(null);
    setError(null);
    setLoading(true);
    try {
      const res = await fetchRecipe({ data: { dish: f.name, serving: f.serving, diet, language, conditions } });
      if (id !== runId.current) return;
      if (res.ok) {
        setRecipe(res.recipe);
        writeCache(key, res.recipe);
      } else {
        setError(res.reason);
      }
    } catch {
      if (id === runId.current) setError("Couldn't load the recipe. Check your connection and try again.");
    } finally {
      if (id === runId.current) setLoading(false);
    }
  };

  const foodId = food?.id ?? null;
  useEffect(() => {
    if (!food) {
      runId.current++;
      setRecipe(null);
      setError(null);
      setLoading(false);
      return;
    }
    void load(food);
    // Reload when a different food is opened, or the language / diet / conditions change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [foodId, language, diet, conditionsKey]);

  return (
    <Dialog open={!!food} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        {food && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-leaf">
                <span className="text-2xl">{food.emoji}</span> {foodName(language, food.name)}
              </DialogTitle>
              <DialogDescription>{L("Recipe")}</DialogDescription>
            </DialogHeader>

            {loading && (
              <div className="flex flex-col items-center gap-2 py-10 text-sm text-muted-foreground" role="status">
                <Loader2 className="h-6 w-6 animate-spin text-leaf" />
                {L("Writing your recipe…")}
              </div>
            )}

            {error && !loading && (
              <div className="space-y-3">
                <div className="rounded-xl border border-leaf/30 bg-leaf-soft/60 p-3 text-xs">
                  <div className="font-semibold text-leaf">{L("Couldn't load the recipe")}</div>
                  <div className="mt-0.5 text-muted-foreground">{L(error)}</div>
                </div>
                <Button type="button" variant="outline" onClick={() => food && void load(food, true)} className="w-full rounded-xl">
                  <RefreshCw className="h-4 w-4" /> {L("Try again")}
                </Button>
              </div>
            )}

            {recipe && !loading && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-display text-lg font-semibold leading-tight">{recipe.title}</h3>
                  {recipe.description && <p className="mt-1 text-xs text-muted-foreground">{recipe.description}</p>}
                </div>

                <div className="flex flex-wrap gap-1.5 text-xs">
                  {recipe.prepMinutes > 0 && (
                    <span className="flex items-center gap-1 rounded-full bg-muted px-2.5 py-1">
                      <Clock className="h-3 w-3" /> {L("Prep {n} min", { n: recipe.prepMinutes })}
                    </span>
                  )}
                  {recipe.cookMinutes > 0 && (
                    <span className="flex items-center gap-1 rounded-full bg-muted px-2.5 py-1">
                      <Clock className="h-3 w-3" /> {L("Cook {n} min", { n: recipe.cookMinutes })}
                    </span>
                  )}
                  <span className="flex items-center gap-1 rounded-full bg-muted px-2.5 py-1">
                    <Users className="h-3 w-3" /> {L("Serves {n}", { n: recipe.servings })}
                  </span>
                  <span className="flex items-center gap-1 rounded-full bg-muted px-2.5 py-1">
                    <ChefHat className="h-3 w-3" /> {L(recipe.difficulty)}
                  </span>
                </div>

                {recipe.ingredients.length > 0 && (
                  <section>
                    <h4 className="mb-1.5 text-xs font-bold tracking-wider text-leaf">{L("Ingredients").toUpperCase()}</h4>
                    <ul className="divide-y rounded-xl border bg-card text-sm">
                      {recipe.ingredients.map((ing, i) => (
                        <li key={i} className="flex items-baseline justify-between gap-3 px-3 py-1.5">
                          <span>{ing.name}</span>
                          <span className="shrink-0 text-xs text-muted-foreground">{ing.amount}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                <section>
                  <h4 className="mb-1.5 text-xs font-bold tracking-wider text-leaf">{L("Method").toUpperCase()}</h4>
                  <ol className="space-y-2">
                    {recipe.steps.map((step, i) => (
                      <li key={i} className="flex gap-2.5 text-sm">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-leaf text-[11px] font-bold text-primary-foreground">{i + 1}</span>
                        <span className="leading-snug">{step}</span>
                      </li>
                    ))}
                  </ol>
                </section>

                {recipe.tips.length > 0 && (
                  <section className="rounded-xl bg-leaf-soft/60 p-3">
                    <h4 className="mb-1 flex items-center gap-1 text-xs font-bold tracking-wider text-leaf">
                      <Lightbulb className="h-3.5 w-3.5" /> {L("Tips").toUpperCase()}
                    </h4>
                    <ul className="list-disc space-y-1 pl-4 text-xs text-muted-foreground">
                      {recipe.tips.map((tip, i) => (
                        <li key={i}>{tip}</li>
                      ))}
                    </ul>
                  </section>
                )}

                {recipe.healthNote && (
                  <p className="flex items-start gap-1.5 text-xs text-leaf">
                    <HeartPulse className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>
                      <span className="font-semibold">{L("Good for you")}: </span>
                      {recipe.healthNote}
                    </span>
                  </p>
                )}

                <p className="text-[10px] text-muted-foreground">{L("AI-written recipe. Check the ingredients against any allergies or health advice you follow.")}</p>

                {onLog && (
                  <Button onClick={() => onLog(food.id)} className="w-full rounded-xl bg-leaf text-primary-foreground hover:bg-leaf/90">
                    {L("+ Log this meal")}
                  </Button>
                )}
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
