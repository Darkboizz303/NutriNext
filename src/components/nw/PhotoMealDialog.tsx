import { useRef, useState, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Camera, ImagePlus, Loader2, Sparkles, X, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { useApp, type MealType } from "@/state/AppState";
import { scanMealPhoto } from "@/lib/photo-food.functions";
import { findSavedFood, groupScannedItems } from "@/lib/photo-food";
import { formatHM, isInsideWindow, ZERO_CAL_LIMIT } from "@/lib/eating-window";
import { resizePhoto } from "@/lib/image-resize";
import { t } from "@/lib/i18n";

type ScannedItem = {
  key: string;
  name: string;
  serving: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  emoji: string;
};

const MEALS: MealType[] = ["Breakfast", "Lunch", "Evening", "Dinner"];
const MAX_PHOTO_BYTES = 20 * 1024 * 1024;

function guessMeal(): MealType {
  const h = new Date().getHours();
  if (h < 11) return "Breakfast";
  if (h < 16) return "Lunch";
  if (h < 19) return "Evening";
  return "Dinner";
}

export function PhotoMealDialog({ trigger, defaultMeal }: { trigger: ReactNode; defaultMeal?: MealType }) {
  const { addLog, addCustomFood, customFoods, fastToday, eatingWindow, language } = useApp();
  const scan = useServerFn(scanMealPhoto);

  const [open, setOpen] = useState(false);
  const [meal, setMeal] = useState<MealType>(defaultMeal ?? guessMeal());
  const [preview, setPreview] = useState<string | null>(null);
  const [items, setItems] = useState<ScannedItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const runId = useRef(0); // lets us ignore the answer of a scan the user has already abandoned
  const adding = useRef(false); // stops a double-tap from adding everything twice

  const reset = () => {
    runId.current++;
    adding.current = false;
    setPreview(null);
    setItems([]);
    setError(null);
    setLoading(false);
  };

  const onPick = async (file: File | undefined) => {
    if (!file) return;
    if (fastToday) {
      setError("Photo meal logging is unavailable during Fast Mode. Undo the fast before adding food.");
      return;
    }
    if (!file.type.startsWith("image/")) {
      setError("Please choose a photo (JPG, PNG or WebP).");
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setError("That photo is too large to prepare. Choose an image under 20 MB.");
      return;
    }
    const id = ++runId.current;
    let stage: "prepare" | "scan" = "prepare";
    setError(null);
    setItems([]);
    setLoading(true);
    try {
      const photo = await resizePhoto(file);
      if (id !== runId.current) return;
      setPreview(photo.previewUrl);
      stage = "scan";
      const res = await scan({ data: { imageBase64: photo.base64, mimeType: photo.mimeType } });
      if (id !== runId.current) return;
      if (!res.ok) {
        setError(res.reason);
        return;
      }
      setItems(res.items.map((it, i) => ({ ...it, key: `${i}-${it.name}` })));
    } catch {
      if (id !== runId.current) return;
      setError(
        stage === "prepare"
          ? "We couldn't prepare that image. Try a clear JPG, PNG, or WebP photo."
          : "Gemini couldn't scan this photo right now. Check your connection and try again.",
      );
    } finally {
      if (id === runId.current) setLoading(false);
    }
  };

  const totalKcal = items.reduce((a, x) => a + x.calories, 0);

  // Intermittent fasting: outside the eating window only (nearly) zero-calorie things can be logged.
  const windowBlocked =
    !!eatingWindow && !isInsideWindow(new Date(), eatingWindow) && items.some((i) => i.calories > ZERO_CAL_LIMIT);
  const windowMessage = eatingWindow ? `You're in your fasting window. Eating opens at ${formatHM(eatingWindow.start)}.` : "";

  const addAll = () => {
    if (items.length === 0 || adding.current) return;
    if (fastToday) {
      toast.error("You're fasting today — meals can't be logged.");
      return;
    }
    if (windowBlocked) {
      toast.error(windowMessage);
      return;
    }
    adding.current = true;
    // Foods already saved (plus the ones we add below, which are not in state yet) so nothing is saved twice.
    const saved = [...customFoods];
    for (const { item, quantity } of groupScannedItems(items)) {
      let food = findSavedFood(saved, item);
      if (!food) {
        food = addCustomFood({
          name: item.name,
          serving: item.serving,
          calories: item.calories,
          protein: item.protein,
          carbs: item.carbs,
          fat: item.fat,
          emoji: item.emoji,
        });
        saved.push(food);
      }
      addLog(food.id, meal, quantity);
    }
    toast.success(`${items.length} item${items.length > 1 ? "s" : ""} (${Math.round(totalKcal)} kcal) added to ${t(language, meal)}`);
    setOpen(false);
    reset();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) reset();
        else if (!defaultMeal) setMeal(guessMeal());
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-leaf flex items-center gap-2">
            <Camera className="h-4 w-4" /> Add a meal with a photo
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <input
            ref={cameraRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              void onPick(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <input
            ref={galleryRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              void onPick(e.target.files?.[0]);
              e.target.value = "";
            }}
          />

          {!preview && !loading && (fastToday ? (
            <div role="status" className="rounded-xl border border-orange-300 bg-orange-50 p-3 text-sm text-orange-900 dark:bg-orange-950/30 dark:text-orange-100">
              Photo meal logging is unavailable during Fast Mode. Undo the fast before adding food.
            </div>
          ) : (
            <>
              <p className="text-xs text-muted-foreground">
                Take or choose a photo of your food. AI will spot what&apos;s on the plate and estimate its calories and nutrition. You can review everything before it&apos;s added.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => cameraRef.current?.click()}
                  className="flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-leaf/50 bg-leaf-soft/50 p-5 text-leaf transition-colors hover:bg-leaf-soft"
                >
                  <Camera className="h-7 w-7" />
                  <span className="text-sm font-semibold">Take photo</span>
                </button>
                <button
                  type="button"
                  onClick={() => galleryRef.current?.click()}
                  className="flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-leaf/50 bg-leaf-soft/50 p-5 text-leaf transition-colors hover:bg-leaf-soft"
                >
                  <ImagePlus className="h-7 w-7" />
                  <span className="text-sm font-semibold">Choose from gallery</span>
                </button>
              </div>
            </>
          ))}

          {preview && (
            <div className="relative overflow-hidden rounded-2xl border bg-muted">
              <img src={preview} alt="Your meal" className="max-h-56 w-full object-cover" />
              {loading && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/50 text-white">
                  <Loader2 className="h-6 w-6 animate-spin" />
                  <span className="text-xs font-medium">Analysing your meal…</span>
                </div>
              )}
            </div>
          )}

          {loading && !preview && (
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Preparing photo…
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-leaf/30 bg-leaf-soft/60 p-3 text-xs">
              <div className="font-semibold text-leaf">Couldn&apos;t scan that photo</div>
              <div className="mt-0.5 text-muted-foreground">{error}</div>
            </div>
          )}

          {items.length > 0 && !loading && (
            <div className="space-y-3">
              <div className="flex items-center gap-1.5 text-sm font-semibold text-leaf">
                <Sparkles className="h-4 w-4" /> We found {items.length} item{items.length > 1 ? "s" : ""}
              </div>
              <div className="space-y-2">
                {items.map((it) => (
                  <div key={it.key} className="flex items-start gap-3 rounded-xl border bg-card p-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-leaf-soft text-2xl">{it.emoji}</div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold">{it.name}</div>
                      <div className="text-[11px] text-muted-foreground">{it.serving}</div>
                      <div className="mt-1 text-[11px]">
                        <span className="font-semibold text-leaf">{it.calories} kcal</span>
                        <span className="text-muted-foreground"> · P {it.protein}g · C {it.carbs}g · F {it.fat}g</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove ${it.name}`}
                      onClick={() => setItems((xs) => xs.filter((x) => x.key !== it.key))}
                      className="rounded p-1 text-muted-foreground hover:bg-muted"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-medium text-muted-foreground">Add to</div>
                <div className="grid grid-cols-4 gap-1.5">
                  {MEALS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMeal(m)}
                      className={`rounded-full border px-2 py-1 text-[11px] transition-colors ${meal === m ? "border-leaf bg-leaf text-primary-foreground" : "bg-card text-muted-foreground hover:bg-leaf-soft"}`}
                    >
                      {t(language, m)}
                    </button>
                  ))}
                </div>
              </div>

              <p className="text-[10px] text-muted-foreground">AI estimates can be off by a bit — you can change the quantity after adding.</p>

              {fastToday ? (
                <div role="alert" className="rounded-xl border border-orange-300 bg-orange-50 p-3 text-xs text-orange-900 dark:bg-orange-950/30 dark:text-orange-100">
                  Fast Mode is active. Undo the fast before adding these foods.
                </div>
              ) : windowBlocked ? (
                <div role="alert" className="rounded-xl border border-orange-300 bg-orange-50 p-3 text-xs text-orange-900 dark:bg-orange-950/30 dark:text-orange-100">
                  {windowMessage} You can add these foods once it opens.
                </div>
              ) : (
                <Button onClick={addAll} className="w-full rounded-xl bg-leaf text-primary-foreground hover:bg-leaf/90">
                  Add {items.length} item{items.length > 1 ? "s" : ""} · {Math.round(totalKcal)} kcal
                </Button>
              )}
            </div>
          )}

          {preview && !loading && !error && items.length === 0 && (
            <div className="rounded-xl border bg-muted/40 p-3 text-xs text-muted-foreground">No items left. Try another photo to start again.</div>
          )}

          {(preview || error) && !loading && (
            <Button type="button" variant="outline" onClick={reset} className="w-full rounded-xl">
              <RefreshCw className="h-4 w-4" /> Try another photo
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
