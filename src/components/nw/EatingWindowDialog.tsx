import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { useApp } from "@/state/AppState";
import { WINDOW_PRESETS, formatHM, isValidWindow, windowHours } from "@/lib/eating-window";

/** Intermittent fasting: choose the hours when you eat each day. */
export function EatingWindowDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { eatingWindow, setEatingWindow } = useApp();
  const [enabled, setEnabled] = useState(false);
  const [start, setStart] = useState("12:00");
  const [end, setEnd] = useState("20:00");

  useEffect(() => {
    if (!open) return;
    setEnabled(!!eatingWindow);
    setStart(eatingWindow?.start ?? WINDOW_PRESETS[0].start);
    setEnd(eatingWindow?.end ?? WINDOW_PRESETS[0].end);
  }, [open, eatingWindow]);

  const save = () => {
    if (!enabled) {
      setEatingWindow(null);
      toast.success("Intermittent fasting is off");
      onOpenChange(false);
      return;
    }
    if (!isValidWindow({ start, end })) {
      toast.error("The start and end times must be different.");
      return;
    }
    setEatingWindow({ start, end });
    toast.success(`Eating window: ${formatHM(start)} to ${formatHM(end)}`);
    onOpenChange(false);
  };

  const valid = isValidWindow({ start, end });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-leaf">⏳ Intermittent fasting</DialogTitle>
          <DialogDescription className="text-xs">
            Pick the hours when you eat. Outside them, meals can't be logged, but water and black tea or coffee are fine.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-between rounded-xl border p-3">
          <span className="text-sm font-medium">Use an eating window</span>
          <Switch checked={enabled} onCheckedChange={setEnabled} />
        </div>

        {enabled && (
          <>
            <div className="grid grid-cols-2 gap-2">
              {WINDOW_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => { setStart(p.start); setEnd(p.end); }}
                  className={`rounded-xl border px-2 py-2 text-left text-xs font-medium leading-tight ${start === p.start && end === p.end ? "border-leaf bg-leaf-soft/60 text-leaf" : "bg-card"}`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <label className="space-y-1">
                <span className="text-muted-foreground">Eating starts</span>
                <input type="time" value={start} onChange={(e) => setStart(e.target.value)} className="w-full rounded-lg border bg-background px-2 py-2 text-sm" />
              </label>
              <label className="space-y-1">
                <span className="text-muted-foreground">Eating ends</span>
                <input type="time" value={end} onChange={(e) => setEnd(e.target.value)} className="w-full rounded-lg border bg-background px-2 py-2 text-sm" />
              </label>
            </div>
            {valid && (
              <p className="text-center text-xs text-muted-foreground">
                {windowHours({ start, end })} hours of eating, {Math.round((24 - windowHours({ start, end })) * 10) / 10} hours of fasting
              </p>
            )}
          </>
        )}

        <Button onClick={save} className="w-full rounded-xl bg-leaf text-primary-foreground hover:bg-leaf/90">Save</Button>
      </DialogContent>
    </Dialog>
  );
}
