import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useApp, type MealType } from "@/state/AppState";
import { useServerFn } from "@tanstack/react-start";
import { lookupCustomMeal } from "@/lib/custom-food.functions";
import { toast } from "sonner";
import { Loader2, Sparkles, Utensils } from "lucide-react";
import { t } from "@/lib/i18n";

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
  const { addLog, addCustomFood, language } = useApp();
  const lookup = useServerFn(lookupCustomMeal);

  const [name, setName] = useState(initialName);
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
  };

  const submit = async () => {
    const dish = name.trim();
    if (!dish) {
      setError("Please enter the name of the food.");
      return;
    }
    const amount = `${qty || "1"} ${unit}${notes.trim() ? ` (${notes.trim()})` : ""}`;
    setLoading(true);
    setError(null);
    try {
      const res = await lookup({ data: { name: dish, amount } });
      if (!res.exists) {
        setError(res.reason || "No such meal exists.");
        return;
      }
      const food = addCustomFood(res.food);
      addLog(food.id, meal);
      toast.success(`${food.name} (${food.calories} kcal) added to ${t(language, meal)}`);
      reset();
      setName("");
      onOpenChange(false);
    } catch {
      setError("Could not look that up. Please try again.");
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
      <DialogContent className="max-w-md">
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
              placeholder="e.g. Sabudana khichdi"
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
              placeholder="e.g. cooked in ghee, medium bowl"
              className="rounded-xl"
            />
          </div>

          {error && <div className="text-xs font-medium text-red-600">{error}</div>}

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
        </div>
      </DialogContent>
    </Dialog>
  );
}
