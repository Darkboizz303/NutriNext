import { useMemo, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useApp, type MealType } from "@/state/AppState";
import { useServerFn } from "@tanstack/react-start";
import { lookupCustomMeal } from "@/lib/custom-food.functions";
import { toast } from "sonner";
import { Loader2, Sparkles, Utensils, Plus, Minus, Search } from "lucide-react";
import { t, foodName, foodMatches } from "@/lib/i18n";
import { foodsForDiet } from "@/data/foods";
import { MEAL_TYPICAL } from "@/data/meal-picks";

const UNITS = [
  "spoon (teaspoon)",
  "tablespoon",
  "bowl",
  "plate",
  "piece",
  "cup",
  "glass",
  "katori",
  "gram",
  "ml",
];

export function CustomMealDialog({
  open,
  onOpenChange,
  meal,
  initialName = "",
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  meal: MealType;
  initialName?: string;
}) {
  const { addLog, addCustomFood, language, diet, customFoods } = useApp();
  const [name, setName] = useState(initialName);
  const [tray, setTray] = useState<Record<string, number>>({});
  const [browse, setBrowse] = useState("");
  const available = useMemo(() => [...customFoods, ...foodsForDiet(diet)], [diet, customFoods]);
  const picks = useMemo(() => {
    const q = (browse || name).trim();
    const matches = q ? available.filter((f) => foodMatches(f.name, q)).slice(0, 6) : [];
    const typical = MEAL_TYPICAL[meal].map((id) => available.find((f) => f.id === id)).filter((f): f is NonNullable<typeof f> => !!f);
    const seen = new Set<string>();
    return [...matches, ...typical].filter((f) => (seen.has(f.id) ? false : (seen.add(f.id), true))).slice(0, 14);
  }, [available, browse, name, meal]);
  const trayItems = Object.entries(tray).filter(([, n]) => n > 0).map(([id, n]) => ({ food: available.find((f) => f.id === id)!, n })).filter((x) => x.food);
  const trayKcal = trayItems.reduce((a, x) => a + x.food.calories * x.n, 0);
  const bump = (id: string, d: number) => setTray((tr) => ({ ...tr, [id]: Math.max(0, (tr[id] ?? 0) + d) }));
  const addTray = () => {
    const logged = trayItems.filter(({ food, n }) => addLog(food.id, meal, n));
    if (logged.length === 0) return;
    toast.success(`${logged.length} item${logged.length > 1 ? "s" : ""} added to ${t(language, meal)}`);
    setTray({});
    onOpenChange(false);
  };
  const lookup = useServerFn(lookupCustomMeal);

  const [qty, setQty] = useState("1");
  const [unit, setUnit] = useState(UNITS[2]);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setQty("1");
    setUnit(UNITS[2]);
    setNotes("");
    setError(null);
    setTray({});
    setBrowse("");
  };

  const submit = async () => {
    const dish = name.trim();
    if (!dish) {
      setError("Type a dish name above, or just tap foods below to build your meal.");
      return;
    }
    const amount = `${qty || "1"} ${unit}${notes.trim() ? ` (${notes.trim()})` : ""}`;
    setLoading(true);
    setError(null);
    try {
      const res = await lookup({ data: { name: dish, amount } });
      if (!res.exists) {
        setError(`We couldn't find "${dish}". Check the spelling, or pick something similar below.`);
        return;
      }
      const food = addCustomFood(res.food);
      const ok = addLog(food.id, meal, 1, { calories: food.calories });
      if (!ok) return;
      toast.success(`${food.name} (${food.calories} kcal) added to ${t(language, meal)}`);
      reset();
      setName("");
      onOpenChange(false);
    } catch {
      setError("We couldn't look that up right now. You can still tap foods below to add them.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) reset();
        onOpenChange(v);
      }}
    >
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-leaf flex items-center gap-2">
            <Utensils className="h-4 w-4" /> Add a custom meal
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <p className="text-xs text-muted-foreground">
            Tell us what you ate and how much — we&apos;ll look up its nutrition online, log it to{" "}
            <span className="font-medium">{t(language, meal)}</span>, and save it to your food list so you can add it
            again in one tap.
          </p>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Food / dish name</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter the food or dish name"
              className="rounded-xl"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">How much did you eat?</label>
            <div className="flex gap-2">
              <Input
                type="number"
                min="0.25"
                step="0.25"
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                className="w-24 rounded-xl"
              />
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="flex-1 rounded-xl border border-input bg-background px-3 text-sm"
              >
                {UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Extra details (optional)</label>
            <Input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any extra details"
              className="rounded-xl"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-leaf/30 bg-leaf-soft/60 p-3 text-xs">
              <div className="font-semibold text-leaf">Let&apos;s complete your meal</div>
              <div className="mt-0.5 text-muted-foreground">{error}</div>
            </div>
          )}

          <Button
            onClick={submit}
            disabled={loading}
            className="w-full rounded-xl bg-leaf text-primary-foreground hover:bg-leaf/90"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Looking up nutrition…
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" /> Find nutrition &amp; add
              </>
            )}
          </Button>

          <div className="space-y-2 border-t pt-3">
            <div className="text-sm font-semibold text-leaf">Add more foods</div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={browse} onChange={(e) => setBrowse(e.target.value)} placeholder={t(language, "Search foods...")} className="rounded-xl pl-9" />
            </div>
            <div className="text-[11px] uppercase tracking-wide text-muted-foreground">Recommended for {t(language, meal)}</div>
            <div className="max-h-56 space-y-1 overflow-y-auto">
              {picks.map((f) => (
                <div key={f.id} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 hover:bg-muted/50">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="text-lg">{f.emoji ?? "🍽️"}</span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium">{foodName(language, f.name)}</div>
                      <div className="text-[11px] text-muted-foreground">{f.serving} • {f.calories} kcal</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {(tray[f.id] ?? 0) > 0 && (
                      <>
                        <button aria-label="Remove one" onClick={() => bump(f.id, -1)} className="flex h-7 w-7 items-center justify-center rounded-full border"><Minus className="h-3.5 w-3.5" /></button>
                        <span className="w-5 text-center text-sm font-semibold">{tray[f.id]}</span>
                      </>
                    )}
                    <button aria-label="Add one" onClick={() => bump(f.id, 1)} className="flex h-7 w-7 items-center justify-center rounded-full bg-leaf text-primary-foreground"><Plus className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
              ))}
            </div>
            {trayItems.length > 0 && (
              <div className="space-y-2 rounded-xl border bg-muted/30 p-3">
                <div className="text-xs font-semibold">Your meal · {Math.round(trayKcal)} kcal</div>
                <div className="flex flex-wrap gap-1.5">
                  {trayItems.map(({ food, n }) => (
                    <span key={food.id} className="rounded-full bg-leaf-soft px-2 py-0.5 text-xs text-leaf">{n}× {foodName(language, food.name)}</span>
                  ))}
                </div>
                {trayItems.length < 2 && <div className="text-[11px] text-muted-foreground">Add another food to build a balanced meal.</div>}
                <Button onClick={addTray} className="w-full rounded-xl bg-leaf text-primary-foreground hover:bg-leaf/90">
                  <Plus className="h-4 w-4" /> Add {trayItems.length} item{trayItems.length > 1 ? "s" : ""} to {t(language, meal)}
                </Button>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
