import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useApp } from "@/state/AppState";
import { weightFromKg, weightLabel, weightToKg } from "@/lib/units";
import { daysSinceLast } from "@/lib/weight-progress";
import { localDateKey } from "@/lib/dates";

/** Log today's weight. Your calorie and protein goals update with it. */
export function WeightDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { user, units, logWeight } = useApp();
  const label = weightLabel(units);
  const [value, setValue] = useState("");

  useEffect(() => {
    if (open && user) setValue(String(weightFromKg(user.weight, units)));
  }, [open, user, units]);

  const save = () => {
    const n = parseFloat(value);
    const kg = weightToKg(n, units);
    if (!Number.isFinite(n) || kg < 20 || kg > 300) {
      toast.error(`Please enter a weight between ${weightFromKg(20, units)} and ${weightFromKg(300, units)} ${label}.`);
      return;
    }
    logWeight(kg);
    toast.success("Weight saved. Your daily goals are updated.");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xs">
        <DialogHeader>
          <DialogTitle className="text-leaf">Log your weight</DialogTitle>
          <DialogDescription className="text-xs">Weigh yourself in the morning, before eating, about once a week.</DialogDescription>
        </DialogHeader>
        <div className="flex items-center gap-2">
          <Input type="number" inputMode="decimal" step="0.1" value={value} onChange={(e) => setValue(e.target.value)} className="text-lg" autoFocus />
          <span className="text-sm font-medium text-muted-foreground">{label}</span>
        </div>
        <Button onClick={save} className="w-full rounded-xl bg-leaf text-primary-foreground hover:bg-leaf/90">Save weight</Button>
      </DialogContent>
    </Dialog>
  );
}

/** Home-screen card that appears when it has been a week since the last weigh-in. */
export function WeighInReminder() {
  const { user, weightLog } = useApp();
  const [open, setOpen] = useState(false);
  if (!user) return null;
  const since = daysSinceLast(weightLog, localDateKey());
  if (since !== null && since < 7) return null;
  return (
    <>
      <section className="flex items-center gap-3 rounded-2xl border border-leaf/30 bg-leaf-soft/40 p-3">
        <span className="text-2xl">⚖️</span>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold text-leaf">Time for your weekly weigh-in</div>
          <div className="text-[11px] text-muted-foreground">
            {since === null ? "Log your weight to track your progress." : `Your last check-in was ${since} days ago.`}
          </div>
        </div>
        <Button size="sm" onClick={() => setOpen(true)} className="rounded-xl bg-leaf text-primary-foreground hover:bg-leaf/90">Log</Button>
      </section>
      <WeightDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
