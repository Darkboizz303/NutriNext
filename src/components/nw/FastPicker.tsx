import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { FAST_MODES, fastModeInfo } from "@/data/fasts";
import { useApp } from "@/state/AppState";
import { toast } from "sonner";
import { MoonStar } from "lucide-react";
import type { ReactNode } from "react";

/** Mode chooser shown from the Add-Meal tab: pick today's fasting mode. */
export function FastPicker({ trigger }: { trigger: ReactNode }) {
  const { startFast, language, fastStreakBeforeToday } = useApp();
  const hi = language === "Hindi";
  // Starting a 3rd consecutive fasting day breaks the streak immediately.
  const willBreakStreak = fastStreakBeforeToday >= 2;

  return (
    <Dialog>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-leaf flex items-center gap-2">
            <MoonStar className="h-5 w-5" /> {hi ? "आज उपवास है?" : "Fasting today?"}
          </DialogTitle>
          <DialogDescription>
            {hi ? "उपवास के दिन स्ट्रीक नहीं टूटती — अधिकतम 2 दिन लगातार।" : "Your streak stays safe on a fasting day — max 2 days in a row."}
          </DialogDescription>
          {willBreakStreak && (
            <div className="mt-1 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs px-3 py-2">
              ⚠️ {hi ? "यह लगातार तीसरा उपवास होगा — स्ट्रीक तुरंत टूट जाएगी।" : "This would be the 3rd fasting day in a row — your streak will break immediately."}
            </div>
          )}
        </DialogHeader>
        <div className="space-y-2 mt-2">
          {FAST_MODES.map((m) => (
            <button
              key={m.id}
              onClick={() => {
                startFast(m.id);
                if (willBreakStreak) {
                  toast.error(hi ? "लगातार 3 दिन उपवास — स्ट्रीक टूट गई। आज का उपवास रद्द करने पर वापस मिल जाएगी।" : "3 fasting days in a row — your streak broke. Undo today's fast to restore it.");
                } else {
                  toast.success(`${hi ? m.nameHi : m.name} — ${hi ? "स्ट्रीक सुरक्षित है" : "streak protected today"}`);
                }
              }}
              className="w-full text-left rounded-2xl border bg-card p-3 hover:bg-leaf-soft/50 hover:border-leaf active:scale-[0.98] transition"
            >
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-leaf-soft flex items-center justify-center text-xl shrink-0">{m.emoji}</div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold">{hi ? m.nameHi : m.name}</div>
                  <div className="text-[11px] text-muted-foreground leading-snug">{hi ? m.blurbHi : m.blurb}</div>
                </div>
              </div>
            </button>
          ))}
        </div>
        <p className="text-[10px] text-muted-foreground mt-1">
          {hi
            ? "उपवास के दौरान भोजन दर्ज बंद रहता है — सिर्फ पानी (फलाहार में उपवास के पदार्थ) दर्ज कर सकते हैं।"
            : "While fasting, meal logging is off — only water (plus upwas foods in phalahar mode) can be logged."}
        </p>
      </DialogContent>
    </Dialog>
  );
}

// Re-exported for convenience so callers don't import two modules.
export { fastModeInfo };
