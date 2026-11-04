import { useMemo, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { foodsForDiet, FOODS } from "@/data/foods";
import { useApp, type MealType } from "@/state/AppState";
import { Plus, Search, Droplet, Star, Utensils, Sparkles, Check, MoonStar, Lightbulb, ChevronRight, Leaf } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CustomMealDialog } from "./CustomMealDialog";
import { FastPicker } from "./FastPicker";
import { fastModeInfo, PHALAHAR_IDS } from "@/data/fasts";
import { MEAL_TYPICAL } from "@/data/meal-picks";
import { toast } from "sonner";
import type { ReactNode } from "react";
import { t, foodName, foodDisplayName, foodMatches } from "@/lib/i18n";

const WATER_OPTIONS: { id: string; label: string; glasses: number; emoji: string }[] = [
  { id: "w-glass", label: "1 Glass (250 ml)", glasses: 1, emoji: "🥛" },
  { id: "w-half", label: "500 ml Bottle", glasses: 2, emoji: "💧" },
  { id: "w-bottle", label: "1 Litre Bottle", glasses: 4, emoji: "🍶" },
];

export function FoodSearchDialog({ trigger, defaultMeal = "Breakfast" }: { trigger: ReactNode; defaultMeal?: MealType }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [meal, setMeal] = useState<MealType>(defaultMeal);
  const { addLog, addWater, diet, logs, language, customFoods, fastToday, undoFast } = useApp();
  const hi = language === "Hindi";
  const mode = fastToday ? fastModeInfo(fastToday.mode) : null;
  const [customOpen, setCustomOpen] = useState(false);
  const [justAdded, setJustAdded] = useState<Record<string, boolean>>({}); // shows a ✓ on foods just added
  const [addedCount, setAddedCount] = useState(0);

  // Local per-food quantities inside the add dialog
  const [qtys, setQtys] = useState<Record<string, number>>({});
  const getQty = (id: string) => qtys[id] ?? 1;
  const bumpQty = (id: string, d: number) => setQtys((s) => ({ ...s, [id]: Math.max(1, (s[id] ?? 1) + d) }));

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

  const renderWaterSection = () => (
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
  );


  const renderFoodButton = (f: (typeof available)[number]) => {
    const qty = getQty(f.id);
    return (
      <div key={f.id} className="w-full py-2.5 px-2">
        <div className="w-full flex items-center justify-between gap-3 rounded-lg hover:bg-muted/50">
          <div className="flex items-center gap-3 w-full">
            <div className="h-9 w-9 rounded-lg bg-leaf-soft flex items-center justify-center text-lg">{f.emoji ?? "🍽️"}</div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium truncate">{foodDisplayName(language, f.name)}</div>
              <div className="text-xs text-muted-foreground flex items-center justify-between mt-0.5">
                <div className="truncate">{f.calories} kcal</div>
                <div className="flex items-center gap-2">
                  <button
                    aria-label={`Decrease ${f.name} quantity`}
                    onClick={(e) => { e.stopPropagation(); bumpQty(f.id, -1); }}
                    className="h-7 w-7 rounded-md border bg-card flex items-center justify-center text-sm"
                  >
                    −
                  </button>
                  <div className="text-xs font-medium w-6 text-center">{qty}</div>
                  <button
                    aria-label={`Increase ${f.name} quantity`}
                    onClick={(e) => { e.stopPropagation(); bumpQty(f.id, +1); }}
                    className="h-7 w-7 rounded-md border bg-card flex items-center justify-center text-sm"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          </div>

          <button
            onClick={() => {
              addLog(f.id, meal, qty);
              toast.success(`${qty > 1 ? qty + '× ' : ''}${foodName(language, f.name)} added to ${t(language, meal)}`);
              setAddedCount((n) => n + 1);
              setQtys((s) => ({ ...s, [f.id]: 1 }));
              setJustAdded((s) => ({ ...s, [f.id]: true }));
              setTimeout(() => setJustAdded((s) => ({ ...s, [f.id]: false })), 1500);
            }}
            className={`ml-2 h-9 shrink-0 rounded-lg px-3 text-sm font-semibold flex items-center gap-1 transition-colors ${
              justAdded[f.id] ? "border border-leaf bg-leaf-soft text-leaf" : "bg-leaf text-primary-foreground"
            }`}
            aria-label={`Add ${f.name} to ${meal}`}
          >
            {justAdded[f.id] ? (
              <>
                <Check className="h-4 w-4" />
                {language === "Hindi" ? "जोड़ा" : "Added"}
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                {t(language, "Add")}
              </>
            )}
          </button>
        </div>
      </div>
    );
  };



  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) {
          setAddedCount(0);
          setJustAdded({});
        }
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-md p-0 overflow-hidden">
        <DialogHeader className="px-5 pt-5">
          <DialogTitle className="text-leaf">{t(language, "Add a meal")}</DialogTitle>
        </DialogHeader>
        <div className="px-5 pb-5 space-y-3">
          {!fastToday && (
            <FastPicker
              trigger={
                <button className="w-full flex items-center justify-between rounded-xl border border-leaf/40 bg-leaf-soft/40 px-3 py-2.5 text-left hover:bg-leaf-soft active:scale-[0.98] transition">
                  <div className="flex items-center gap-2.5">
                    <div className="h-8 w-8 rounded-lg bg-leaf/15 flex items-center justify-center"><MoonStar className="h-4 w-4 text-leaf" /></div>
                    <div>
                      <div className="text-sm font-semibold text-leaf">{hi ? "आज उपवास है?" : "Fasting today?"}</div>
                      <div className="text-[10px] text-muted-foreground">{hi ? "स्ट्रीक सुरक्षित रहेगी • अधिकतम 2 लगातार दिन" : "Streak stays safe • max 2 days in a row"}</div>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-leaf" />
                </button>
              }
            />
          )}
          {fastToday && mode && (
            <div className="rounded-xl border border-orange-200 bg-orange-50 dark:bg-orange-950/30 p-3">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-orange-100 dark:bg-orange-900 flex items-center justify-center text-lg">{mode.emoji}</div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold text-orange-800 dark:text-orange-300 truncate">{hi ? mode.nameHi : mode.name}</div>
                  <div className="text-[10px] text-orange-700/80 dark:text-orange-300/80">{hi ? `दिन ${fastToday.day} / अधिकतम 2` : `Day ${fastToday.day} of max 2`} • {hi ? "स्ट्रीक सुरक्षित" : "streak safe"}</div>
                </div>
                <button
                  onClick={() => { undoFast(); toast.success(hi ? "उपवास रद्द — अब भोजन दर्ज कर सकते हैं।" : "Fast undone — you can log meals again."); }}
                  className="shrink-0 rounded-lg border border-orange-300 bg-white dark:bg-transparent text-orange-700 dark:text-orange-300 text-xs font-semibold px-3 py-1.5 active:scale-95 transition"
                >
                  Undo
                </button>
              </div>
            </div>
          )}
          <div className="flex gap-1 overflow-x-auto">
            {meals.map((m) => (
              <button
                key={m}
                disabled={!!fastToday}
                onClick={() => setMeal(m)}
                className={`px-3 py-1.5 rounded-full text-xs border ${meal === m ? "bg-leaf text-primary-foreground border-leaf" : "border-border text-muted-foreground"} ${fastToday ? "opacity-40 pointer-events-none" : ""}`}
              >
                {t(language, m)}
              </button>
            ))}
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} disabled={!!fastToday} placeholder={t(language, "Search foods...")} className="pl-9 rounded-xl" />
          </div>
          <div className="max-h-80 overflow-y-auto divide-y">
            {fastToday && mode && (
              <>
                {mode.id === "nirjala" ? (
                  <div className="py-6 px-3 text-center space-y-2">
                    <div className="text-3xl">🔥</div>
                    <div className="text-sm font-semibold text-orange-800 dark:text-orange-300">
                      {hi ? "निर्जला उपवास — आज न भोजन, न पानी।" : "Nirjala fast — no food or water today."}
                    </div>
                    <div className="text-[11px] text-muted-foreground">{(hi ? mode.tipsHi : mode.tips)[1]}</div>
                  </div>
                ) : (
                  <>
                    {mode.allowWater && renderWaterSection()}
                    {mode.allowPhalahar && (
                      <div className="pb-2">
                        <div className="text-[11px] uppercase tracking-wide text-muted-foreground px-2 pb-1 pt-1 flex items-center gap-1">
                          <Leaf className="h-3 w-3 text-leaf" /> {hi ? "उपवास में खा सकते हैं" : "Upwas foods you can eat"}
                        </div>
                        {available.filter((f) => PHALAHAR_IDS.has(f.id)).map(renderFoodButton)}
                      </div>
                    )}
                    <div className="pt-2 pb-1 text-[11px] text-muted-foreground flex items-start gap-1.5 px-2">
                      <Lightbulb className="h-3.5 w-3.5 text-amber-500 mt-0.5 shrink-0" />
                      <span>{(() => { const tips = hi ? mode.tipsHi : mode.tips; return tips[new Date().getDate() % tips.length]; })()}</span>
                    </div>
                    {mode.id !== "phalahar" && (
                      <div className="pt-1 pb-2 text-[11px] text-center text-muted-foreground">
                        {hi ? "भोजन दर्ज करना बंद है — उपवास रद्द करने के लिए ऊपर Undo दबाएँ।" : "Meal logging is off — tap Undo above to end your fast."}
                      </div>
                    )}
                  </>
                )}
              </>
            )}
            {!fastToday && q === "" && (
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
            {!fastToday && q !== "" && filtered.map(renderFoodButton)}
            {!fastToday && q !== "" && filtered.length === 0 && (
              <div className="py-6 px-2 text-center space-y-3">
                <div className="text-sm text-muted-foreground">No foods found for “{q}”.</div>
                <Button
                  onClick={() => setCustomOpen(true)}
                  className="w-full rounded-xl bg-leaf text-primary-foreground hover:bg-leaf/90"
                >
                  <Sparkles className="h-4 w-4" /> Add “{q}” as a custom meal
                </Button>
                <div className="text-[11px] text-muted-foreground">
                  We&apos;ll ask for the amount you ate, look up its nutrition online, and save it to your food list.
                </div>
              </div>
            )}
          </div>
          {addedCount > 0 && (
            <Button onClick={() => setOpen(false)} className="w-full rounded-xl bg-leaf text-primary-foreground hover:bg-leaf/90">
              <Check className="h-4 w-4" /> {language === "Hindi" ? `हो गया · ${addedCount} जोड़े` : `Done · ${addedCount} added`}
            </Button>
          )}
          <Button
            variant="outline"
            onClick={() => setCustomOpen(true)}
            className="w-full rounded-xl border-leaf/40 text-leaf hover:bg-leaf/10"
          >
            <Sparkles className="h-4 w-4" /> Add a custom meal
          </Button>
        </div>
      </DialogContent>
      <CustomMealDialog key={customOpen ? q.trim() : "closed"} open={customOpen} onOpenChange={setCustomOpen} meal={meal} initialName={q.trim()} />
    </Dialog>
  );
}
