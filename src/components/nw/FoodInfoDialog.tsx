import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useApp, type MealType } from "@/state/AppState";
import { foodDisplayName } from "@/lib/i18n";
import type { FoodItem } from "@/data/foods";

const r = (n: number) => Math.round(n * 10) / 10;

/** Small box with the nutrition of one logged food. */
export function FoodInfoDialog({
  open,
  onOpenChange,
  food,
  quantity,
  meal,
  time,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  food: FoodItem | null;
  quantity: number;
  meal: MealType;
  time: string;
}) {
  const { language, calorieTarget } = useApp();
  if (!food) return null;
  const total = {
    calories: Math.round(food.calories * quantity),
    protein: r(food.protein * quantity),
    carbs: r(food.carbs * quantity),
    fat: r(food.fat * quantity),
  };
  const share = calorieTarget > 0 ? Math.round((total.calories / calorieTarget) * 100) : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xs">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-leaf">
            <span className="text-2xl">{food.emoji ?? "🍽️"}</span>
            <span className="min-w-0 break-words">{foodDisplayName(language, food.name)}</span>
          </DialogTitle>
          <DialogDescription className="text-xs">
            {food.serving} · {meal} · {time}
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-xl bg-leaf-soft/60 p-3 text-center">
          <div className="text-3xl font-bold text-leaf">{total.calories}</div>
          <div className="text-xs text-muted-foreground">
            kcal{quantity > 1 ? ` (${quantity} servings)` : ""} · {share}% of your daily goal
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          {[
            { label: "Protein", value: total.protein },
            { label: "Carbs", value: total.carbs },
            { label: "Fat", value: total.fat },
          ].map((m) => (
            <div key={m.label} className="rounded-xl border bg-card p-2">
              <div className="text-base font-semibold">{m.value} g</div>
              <div className="text-[11px] text-muted-foreground">{m.label}</div>
            </div>
          ))}
        </div>

        {quantity > 1 && (
          <p className="text-center text-[11px] text-muted-foreground">
            One serving: {food.calories} kcal · {r(food.protein)} g protein · {r(food.carbs)} g carbs · {r(food.fat)} g fat
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
