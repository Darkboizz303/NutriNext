import { useMemo, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { foodsForDiet, FOODS } from "@/data/foods";
import { useApp, type MealType } from "@/state/AppState";
import { Plus, Search, Droplet, Star, Utensils, Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useServerFn } from "@tanstack/react-start";
import { lookupCustomMeal } from "@/lib/custom-food.functions";
import { toast } from "sonner";
import type { ReactNode } from "react";
import { t, foodName, foodDisplayName, foodMatches } from "@/lib/i18n";

const WATER_OPTIONS: { id: string; label: string; glasses: number; emoji: string }[] = [
  { id: "w-glass", label: "1 Glass (250 ml)", glasses: 1, emoji: "🥛" },
  { id: "w-half", label: "500 ml Bottle", glasses: 2, emoji: "💧" },
  { id: "w-bottle", label: "1 Litre Bottle", glasses: 4, emoji: "🍶" },
];

// Curated meal-typical picks by meal (ids from foods.ts).
const MEAL_TYPICAL: Record<MealType, string[]> = {
  Breakfast: ["poha", "upma", "idli", "plain-dosa", "masala-dosa", "oats", "besan-chilla", "boiled-egg", "scrambled-eggs", "masala-chai", "filter-coffee", "milk-toned", "banana", "apple"],
  Lunch: ["chapati-half", "chapati", "chapati-2", "chapati-3", "phulka", "tandoori-roti", "rice", "toor-dal", "moong-dal", "mixed-veg-sabzi", "palak-sabzi", "curd", "veg-pulao", "rajma", "chole-masala", "chicken-curry", "fish-curry"],
  Evening: ["masala-chai", "green-tea", "filter-coffee", "bhutta", "poha-chivda", "corn-chivda", "roasted-chana", "khakhra", "dhokla", "sev", "makhana-roasted", "peanuts-roasted", "banana"],
  Dinner: ["chapati-half", "chapati", "chapati-2", "chapati-3", "phulka", "tandoori-roti", "mixed-veg-sabzi", "moong-dal", "khichdi", "paneer-bhurji", "grilled-chicken-breast", "tandoori-chicken", "grilled-salmon", "curd"],
};

export function FoodSearchDialog({ trigger, defaultMeal = "Breakfast" }: { trigger: ReactNode; defaultMeal?: MealType }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [meal, setMeal] = useState<MealType>(defaultMeal);
  const { addLog, addWater, diet, logs, language, addCustomFood, customFoods } = useApp();
  const lookup = useServerFn(lookupCustomMeal);
  const [customLoading, setCustomLoading] = useState(false);
  const [customError, setCustomError] = useState<string | null>(null);

  const available = useMemo(() => [...foodsForDiet(diet), ...customFoods], [diet, customFoods]);

  // User's most-eaten foods for THIS meal (across all history).
  const mostEatenForMeal = useMemo(() => {
    const counts = new Map<string, number>();
    for (const l of logs) {
      if (l.meal !== meal) continue;
      counts.set(l.foodId, (counts.get(l.foodId) ?? 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([id]) => FOODS.find((f) => f.id === id))
      .filter((f): f is NonNullable<typeof f> => !!f && available.some((a) => a.id === f.id));
  }, [logs, meal, available]);

  // Curated typical foods for the meal (filtered by diet).
  const typicalForMeal = useMemo(() => {
    return MEAL_TYPICAL[meal]
      .map((id) => available.find((f) => f.id === id))
      .filter((f): f is NonNullable<typeof f> => !!f);
  }, [meal, available]);

  const filtered = q
    ? available.filter((f) => foodMatches(f.name, q))
    : [];

  const meals: MealType[] = ["Breakfast", "Lunch", "Evening", "Dinner"];

  const renderFoodButton = (f: (typeof available)[number]) => (
    <button
      key={f.id}
      onClick={() => {
        addLog(f.id, meal);
        toast.success(`${foodName(language, f.name)} added to ${t(language, meal)}`);
      }}
      className="w-full flex items-center justify-between gap-3 py-2.5 text-left hover:bg-muted/50 px-2 rounded-lg"
    >
      <div className="flex items-center gap-3">
        <div className="h-9 w-9 rounded-lg bg-leaf-soft flex items-center justify-center text-lg">{f.emoji ?? "🍽️"}</div>
        <div>
          <div className="text-sm font-medium">{foodDisplayName(language, f.name)}</div>
          <div className="text-xs text-muted-foreground">{f.serving} • {f.calories} kcal</div>
        </div>
      </div>
      <Plus className="h-4 w-4 text-leaf" />
    </button>
  );

  const handleCustomMeal = async () => {
    const name = q.trim();
    if (!name) return;
    setCustomLoading(true);
    setCustomError(null);
    try {
      const res = await lookup({ data: { name } });
      if (!res.exists) {
        setCustomError(res.reason || "No such meal exists.");
        return;
      }
      const food = addCustomFood(res.food);
      addLog(food.id, meal);
      toast.success(`${food.name} (${food.calories} kcal) added to ${t(language, meal)}`);
      setQ("");
    } catch {
      setCustomError("Could not look that up. Please try again.");
    } finally {
      setCustomLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-md p-0 overflow-hidden">
        <DialogHeader className="px-5 pt-5">
          <DialogTitle className="text-leaf">{t(language, "Add a meal")}</DialogTitle>
        </DialogHeader>
        <div className="px-5 pb-5 space-y-3">
          <div className="flex gap-1 overflow-x-auto">
            {meals.map((m) => (
              <button
                key={m}
                onClick={() => setMeal(m)}
                className={`px-3 py-1.5 rounded-full text-xs border ${meal === m ? "bg-leaf text-primary-foreground border-leaf" : "border-border text-muted-foreground"}`}
              >
                {t(language, m)}
              </button>
            ))}
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t(language, "Search foods...")} className="pl-9 rounded-xl" />
          </div>
          <div className="max-h-80 overflow-y-auto divide-y">
            {q === "" && (
              <>
                <div className="pb-2">
                  <div className="text-[11px] uppercase tracking-wide text-muted-foreground px-2 pb-1 pt-1 flex items-center gap-1">
                    <Droplet className="h-3 w-3" /> {t(language, "Water")}
                  </div>
                  {WATER_OPTIONS.map((w) => (
                    <button
                      key={w.id}
                      onClick={() => {
                        for (let i = 0; i < w.glasses; i++) addWater();
                        toast.success(`Added ${t(language, w.label)}`);
                      }}
                      className="w-full flex items-center justify-between gap-3 py-2.5 text-left hover:bg-muted/50 px-2 rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-lg bg-sky-100 dark:bg-sky-950 flex items-center justify-center text-lg">{w.emoji}</div>
                        <div>
                          <div className="text-sm font-medium">{t(language, w.label)}</div>
                          <div className="text-xs text-muted-foreground">{w.glasses} glass{w.glasses > 1 ? "es" : ""} • 0 kcal</div>
                        </div>
                      </div>
                      <Plus className="h-4 w-4 text-sky-500" />
                    </button>
                  ))}
                </div>

                {mostEatenForMeal.length > 0 && (
                  <div className="pb-2 pt-2">
                    <div className="text-[11px] uppercase tracking-wide text-muted-foreground px-2 pb-1 pt-1 flex items-center gap-1">
                      <Star className="h-3 w-3 text-amber-500" /> {t(language, "Your most eaten")} — {t(language, meal)}
                    </div>
                    {mostEatenForMeal.map(renderFoodButton)}
                  </div>
                )}

                <div className="pb-2 pt-2">
                  <div className="text-[11px] uppercase tracking-wide text-muted-foreground px-2 pb-1 pt-1 flex items-center gap-1">
                    <Utensils className="h-3 w-3 text-leaf" /> {t(language, "Popular for")} {t(language, meal)}
                  </div>
                  {typicalForMeal.map(renderFoodButton)}
                </div>

                <div className="pt-2">
                  <div className="text-[11px] uppercase tracking-wide text-muted-foreground px-2 pb-1 pt-1">
                    {language === "Hindi" ? "सभी भोजन" : "All foods"}
                  </div>
                  {available.slice(0, 20).map(renderFoodButton)}
                </div>
              </>
            )}
            {q !== "" && filtered.map(renderFoodButton)}
            {q !== "" && filtered.length === 0 && (
              <div className="py-6 px-2 text-center space-y-3">
                <div className="text-sm text-muted-foreground">No foods found for “{q}”.</div>
                <Button
                  onClick={handleCustomMeal}
                  disabled={customLoading}
                  className="w-full rounded-xl bg-leaf text-primary-foreground hover:bg-leaf/90"
                >
                  {customLoading ? (
                    <><Loader2 className="h-4 w-4 animate-spin" /> Looking up nutrition…</>
                  ) : (
                    <><Sparkles className="h-4 w-4" /> Add “{q}” as a custom meal</>
                  )}
                </Button>
                <div className="text-[11px] text-muted-foreground">
                  We&apos;ll look up its nutrition values online and add them for you.
                </div>
                {customError && <div className="text-xs font-medium text-red-600">{customError}</div>}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
