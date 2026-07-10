import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { foodsForDiet } from "@/data/foods";
import { useApp, type MealType } from "@/state/AppState";
import { Plus, Search, Droplet } from "lucide-react";
import { toast } from "sonner";
import type { ReactNode } from "react";

const WATER_OPTIONS: { id: string; label: string; glasses: number; emoji: string }[] = [
  { id: "w-glass", label: "1 Glass (250 ml)", glasses: 1, emoji: "🥛" },
  { id: "w-half", label: "500 ml Bottle", glasses: 2, emoji: "💧" },
  { id: "w-bottle", label: "1 Litre Bottle", glasses: 4, emoji: "🍶" },
];

export function FoodSearchDialog({ trigger, defaultMeal = "Breakfast" }: { trigger: ReactNode; defaultMeal?: MealType }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [meal, setMeal] = useState<MealType>(defaultMeal);
  const { addLog, addWater, diet } = useApp();

  const available = foodsForDiet(diet);
  const filtered = available.filter((f) => f.name.toLowerCase().includes(q.toLowerCase()));
  const meals: MealType[] = ["Breakfast", "Lunch", "Evening", "Dinner"];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-md p-0 overflow-hidden">
        <DialogHeader className="px-5 pt-5">
          <DialogTitle className="text-leaf">Add a meal</DialogTitle>
        </DialogHeader>
        <div className="px-5 pb-5 space-y-3">
          <div className="flex gap-1 overflow-x-auto">
            {meals.map((m) => (
              <button
                key={m}
                onClick={() => setMeal(m)}
                className={`px-3 py-1.5 rounded-full text-xs border ${meal === m ? "bg-leaf text-primary-foreground border-leaf" : "border-border text-muted-foreground"}`}
              >
                {m}
              </button>
            ))}
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search foods..." className="pl-9 rounded-xl" />
          </div>
          <div className="max-h-72 overflow-y-auto divide-y">
            {q === "" && (
              <div className="pb-2">
                <div className="text-[11px] uppercase tracking-wide text-muted-foreground px-2 pb-1 pt-1 flex items-center gap-1">
                  <Droplet className="h-3 w-3" /> Water
                </div>
                {WATER_OPTIONS.map((w) => (
                  <button
                    key={w.id}
                    onClick={() => {
                      for (let i = 0; i < w.glasses; i++) addWater();
                      toast.success(`Added ${w.label}`);
                      setOpen(false);
                    }}
                    className="w-full flex items-center justify-between gap-3 py-2.5 text-left hover:bg-muted/50 px-2 rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-lg bg-sky-100 dark:bg-sky-950 flex items-center justify-center text-lg">{w.emoji}</div>
                      <div>
                        <div className="text-sm font-medium">{w.label}</div>
                        <div className="text-xs text-muted-foreground">{w.glasses} glass{w.glasses > 1 ? "es" : ""} • 0 kcal</div>
                      </div>
                    </div>
                    <Plus className="h-4 w-4 text-sky-500" />
                  </button>
                ))}
              </div>
            )}
            {filtered.map((f) => (
              <button
                key={f.id}
                onClick={() => {
                  addLog(f.id, meal);
                  toast.success(`${f.name} added to ${meal}`);
                  setOpen(false);
                }}
                className="w-full flex items-center justify-between gap-3 py-2.5 text-left hover:bg-muted/50 px-2 rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-leaf-soft flex items-center justify-center text-lg">{f.emoji ?? "🍽️"}</div>
                  <div>
                    <div className="text-sm font-medium">{f.name}</div>
                    <div className="text-xs text-muted-foreground">{f.serving} • {f.calories} kcal</div>
                  </div>
                </div>
                <Plus className="h-4 w-4 text-leaf" />
              </button>
            ))}
            {filtered.length === 0 && (
              <div className="py-8 text-center text-sm text-muted-foreground">No foods found.</div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
