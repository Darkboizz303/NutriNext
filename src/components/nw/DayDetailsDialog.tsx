import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useApp, type MealType } from "@/state/AppState";
import { foodDisplayName } from "@/lib/i18n";
import { fastModeInfo } from "@/data/fasts";

const MEALS: MealType[] = ["Breakfast", "Lunch", "Evening", "Dinner"];
const r = (n: number) => Math.round(n * 10) / 10;

function Bar({ label, value, target, unit, color }: { label: string; value: number; target: number; unit: string; color: string }) {
  const pct = target > 0 ? Math.min(100, (value / target) * 100) : 0;
  return (
    <div>
      <div className="flex justify-between text-xs">
        <span className="font-medium">{label}</span>
        <span className="text-muted-foreground">{Math.round(value)} / {Math.round(target)} {unit}</span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}

/** Nutrition of everything eaten on one day (yyyy-mm-dd). */
export function DayDetailsDialog({
  date,
  onOpenChange,
}: {
  date: string | null;
  onOpenChange: (v: boolean) => void;
}) {
  const app = useApp();
  if (!date) return null;

  const [y, m, d] = date.split("-").map(Number);
  const title = new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "short" });

  const logs = app.logs
    .filter((l) => l.date === date)
    .map((l) => ({ ...l, food: app.getFood(l.foodId), qty: l.quantity ?? 1 }))
    .filter((l): l is typeof l & { food: NonNullable<typeof l.food> } => !!l.food);
  const totals = logs.reduce(
    (a, l) => ({
      calories: a.calories + l.food.calories * l.qty,
      protein: a.protein + l.food.protein * l.qty,
      carbs: a.carbs + l.food.carbs * l.qty,
      fat: a.fat + l.food.fat * l.qty,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );
  const fast = app.fasts.find((f) => f.date === date);
  const isCheat = app.cheatDates.includes(date);

  return (
    <Dialog open={!!date} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-sm overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-leaf">{title}</DialogTitle>
          <DialogDescription className="text-xs">
            {logs.length ? `${logs.length} item${logs.length > 1 ? "s" : ""} logged` : "Nothing logged on this day"}
            {fast ? ` · ${fastModeInfo(fast.mode).emoji} Fasting day` : ""}
            {isCheat ? " · 🍕 Cheat day" : ""}
          </DialogDescription>
        </DialogHeader>

        {logs.length > 0 ? (
          <>
            <div className="rounded-xl bg-leaf-soft/60 p-3 text-center">
              <div className="text-3xl font-bold text-leaf">{Math.round(totals.calories)}</div>
              <div className="text-xs text-muted-foreground">kcal of {Math.round(app.calorieTarget)} goal</div>
            </div>

            <div className="space-y-2.5">
              <Bar label="Calories" value={totals.calories} target={app.calorieTarget} unit="kcal" color="var(--leaf)" />
              <Bar label="Protein" value={totals.protein} target={app.proteinTarget} unit="g" color="var(--protein)" />
              <Bar label="Carbs" value={totals.carbs} target={app.carbsTarget} unit="g" color="var(--carbs)" />
              <Bar label="Fat" value={totals.fat} target={app.fatTarget} unit="g" color="var(--fat)" />
            </div>

            <div className="space-y-2">
              {MEALS.map((meal) => {
                const items = logs.filter((l) => l.meal === meal);
                if (!items.length) return null;
                const kcal = Math.round(items.reduce((a, l) => a + l.food.calories * l.qty, 0));
                return (
                  <div key={meal} className="rounded-xl border p-2.5">
                    <div className="flex justify-between text-xs font-semibold text-leaf">
                      <span>{meal}</span>
                      <span>{kcal} kcal</span>
                    </div>
                    <ul className="mt-1 space-y-0.5 text-xs text-muted-foreground">
                      {items.map((l) => (
                        <li key={l.id} className="flex justify-between gap-2">
                          <span className="min-w-0 truncate">{l.food.emoji} {foodDisplayName(app.language, l.food.name)}{l.qty > 1 ? ` ×${l.qty}` : ""}</span>
                          <span className="shrink-0">{Math.round(l.food.calories * l.qty)} kcal · {r(l.food.protein * l.qty)} g P</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <p className="py-4 text-center text-sm text-muted-foreground">No meals were logged on this day.</p>
        )}
      </DialogContent>
    </Dialog>
  );
}
