import { useRef, useState, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Camera, ImagePlus, Loader2, Sparkles, X, RefreshCw, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { useApp, type MealType } from "@/state/AppState";
import { scanMealPhoto } from "@/lib/photo-food.functions";
import {
  findSavedFood,
  formatQty,
  groupScannedItems,
  itemTotals,
  pluralize,
  portionOptions,
  servingText,
  type PhotoFoodItem,
} from "@/lib/photo-food";
import { pt, unitLabel } from "@/lib/photo-i18n";
import { formatHM, isInsideWindow, ZERO_CAL_LIMIT } from "@/lib/eating-window";
import { resizePhoto } from "@/lib/image-resize";
import { t } from "@/lib/i18n";

type ScannedItem = PhotoFoodItem & {
  key: string;
  /** The name the AI gave, used if the user clears the name box. */
  baseName: string;
  /** Portion chosen by the user (number of units). Starts as what the AI saw. */
  qty: number;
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
  const L = (key: string, vars?: Record<string, string | number>) => pt(language, key, vars);

  const [open, setOpen] = useState(false);
  const [meal, setMeal] = useState<MealType>(defaultMeal ?? guessMeal());
  const [preview, setPreview] = useState<string | null>(null);
  const [items, setItems] = useState<ScannedItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hint, setHint] = useState("");
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const image = useRef<{ base64: string; mimeType: "image/jpeg" } | null>(null); // kept so we can re-scan with a hint
  const runId = useRef(0); // lets us ignore the answer of a scan the user has already abandoned
  const adding = useRef(false); // stops a double-tap from adding everything twice

  const reset = () => {
    runId.current++;
    adding.current = false;
    image.current = null;
    setPreview(null);
    setItems([]);
    setError(null);
    setHint("");
    setLoading(false);
  };

  const doScan = async (img: { base64: string; mimeType: "image/jpeg" }, hintText: string, id: number) => {
    setError(null);
    setItems([]);
    setLoading(true);
    try {
      const res = await scan({ data: { imageBase64: img.base64, mimeType: img.mimeType, hint: hintText.trim() || undefined } });
      if (id !== runId.current) return;
      if (!res.ok) {
        setError(res.reason);
        return;
      }
      setItems(res.items.map((it, i) => ({ ...it, key: `${i}-${it.name}`, baseName: it.name, qty: it.quantity })));
    } catch {
      if (id !== runId.current) return;
      setError("We couldn't scan this photo right now. Check your connection and try again.");
    } finally {
      if (id === runId.current) setLoading(false);
    }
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
    setError(null);
    setItems([]);
    setHint("");
    setLoading(true);
    let photo: Awaited<ReturnType<typeof resizePhoto>>;
    try {
      photo = await resizePhoto(file);
    } catch {
      if (id === runId.current) {
        setError("We couldn't prepare that image. Try a clear JPG, PNG, or WebP photo.");
        setLoading(false);
      }
      return;
    }
    if (id !== runId.current) return;
    setPreview(photo.previewUrl);
    image.current = { base64: photo.base64, mimeType: photo.mimeType };
    await doScan(image.current, "", id);
  };

  const rescan = () => {
    if (!image.current || loading) return;
    const id = ++runId.current;
    void doScan(image.current, hint, id);
  };

  const setQty = (key: string, qty: number) => setItems((xs) => xs.map((x) => (x.key === key ? { ...x, qty } : x)));
  const setName = (key: string, name: string) => setItems((xs) => xs.map((x) => (x.key === key ? { ...x, name } : x)));

  // What will actually be saved for each item, with the user's portion and name applied.
  const resolved = items.map((it) => ({
    ...itemTotals(it, it.qty),
    name: it.name.trim().slice(0, 60) || it.baseName,
    serving: servingText(it, it.qty),
    emoji: it.emoji,
  }));
  const totalKcal = resolved.reduce((a, x) => a + x.calories, 0);

  // Intermittent fasting: outside the eating window only (nearly) zero-calorie things can be logged.
  const windowBlocked = !!eatingWindow && !isInsideWindow(new Date(), eatingWindow) && resolved.some((i) => i.calories > ZERO_CAL_LIMIT);
  const windowMessage = eatingWindow ? L("You're in your fasting window. Eating opens at {time}.", { time: formatHM(eatingWindow.start) }) : "";

  const addAll = () => {
    if (resolved.length === 0 || adding.current) return;
    if (fastToday) {
      toast.error(L("You're fasting today — meals can't be logged."));
      return;
    }
    if (windowBlocked) {
      toast.error(windowMessage);
      return;
    }
    adding.current = true;
    // Foods already saved (plus the ones we add below, which are not in state yet) so nothing is saved twice.
    const saved = [...customFoods];
    for (const { item, quantity } of groupScannedItems(resolved)) {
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
    toast.success(L(resolved.length > 1 ? "{n} items ({kcal} kcal) added to {meal}" : "{n} item ({kcal} kcal) added to {meal}", { n: resolved.length, kcal: Math.round(totalKcal), meal: t(language, meal) }));
    setOpen(false);
    reset();
  };

  const showHint = !!preview && !loading && !fastToday && (items.length > 0 || !!error);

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
            <Camera className="h-4 w-4" /> {L("Add a meal with a photo")}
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
              {L("Photo meal logging is unavailable during Fast Mode. Undo the fast before adding food.")}
            </div>
          ) : (
            <>
              <p className="text-xs text-muted-foreground">
                {L("Take or choose a photo of your food. AI will spot what's on the plate and estimate its calories and nutrition. You can review everything before it's added.")}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => cameraRef.current?.click()}
                  className="flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-leaf/50 bg-leaf-soft/50 p-5 text-leaf transition-colors hover:bg-leaf-soft"
                >
                  <Camera className="h-7 w-7" />
                  <span className="text-sm font-semibold">{L("Take photo")}</span>
                </button>
                <button
                  type="button"
                  onClick={() => galleryRef.current?.click()}
                  className="flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-leaf/50 bg-leaf-soft/50 p-5 text-leaf transition-colors hover:bg-leaf-soft"
                >
                  <ImagePlus className="h-7 w-7" />
                  <span className="text-sm font-semibold">{L("Choose from gallery")}</span>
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
                  <span className="text-xs font-medium">{L("Analysing your meal…")}</span>
                </div>
              )}
            </div>
          )}

          {loading && !preview && (
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> {L("Preparing photo…")}
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-leaf/30 bg-leaf-soft/60 p-3 text-xs">
              <div className="font-semibold text-leaf">{L("Couldn't scan that photo")}</div>
              <div className="mt-0.5 text-muted-foreground">{L(error)}</div>
            </div>
          )}

          {items.length > 0 && !loading && (
            <div className="space-y-3">
              <div className="flex items-center gap-1.5 text-sm font-semibold text-leaf">
                <Sparkles className="h-4 w-4" /> {L(items.length > 1 ? "We found {n} items" : "We found {n} item", { n: items.length })}
              </div>

              <div className="space-y-2">
                {items.map((it, idx) => {
                  const totals = resolved[idx];
                  const options = portionOptions(it.unit, it.quantity);
                  return (
                    <div key={it.key} className="rounded-xl border bg-card p-3">
                      <div className="flex items-start gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-leaf-soft text-2xl">{it.emoji}</div>
                        <div className="min-w-0 flex-1">
                          <input
                            value={it.name}
                            maxLength={60}
                            onChange={(e) => setName(it.key, e.target.value)}
                            aria-label={L("Food name")}
                            className="w-full truncate border-b border-transparent bg-transparent text-sm font-semibold outline-none focus:border-leaf"
                          />
                          {it.description && <div className="line-clamp-2 text-[11px] text-muted-foreground">{it.description}</div>}
                        </div>
                        <button
                          type="button"
                          aria-label={L("Remove {name}", { name: it.name })}
                          onClick={() => setItems((xs) => xs.filter((x) => x.key !== it.key))}
                          className="rounded p-1 text-muted-foreground hover:bg-muted"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-2.5 space-y-1">
                        <div className="text-[11px] font-medium text-muted-foreground">
                          {L("Portion")} · {language === "Hindi" ? unitLabel(language, it.unit, it.unitName) : pluralize(it.unitName, 2)}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {options.map((q) => (
                            <button
                              key={q}
                              type="button"
                              aria-pressed={it.qty === q}
                              onClick={() => setQty(it.key, q)}
                              className={`min-w-10 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${it.qty === q ? "border-leaf bg-leaf text-primary-foreground" : "bg-card text-muted-foreground hover:bg-leaf-soft"}`}
                            >
                              {formatQty(q)}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="mt-2 text-[11px]">
                        <span className="font-semibold text-leaf">{totals.calories} kcal</span>
                        <span className="text-muted-foreground">
                          {" "}
                          · P {totals.protein}g · C {totals.carbs}g · F {totals.fat}g · {totals.serving}
                        </span>
                      </div>

                      {it.confidence === "low" && (
                        <div className="mt-1.5 flex items-center gap-1 text-[11px] text-orange-700 dark:text-orange-300">
                          <AlertTriangle className="h-3 w-3 shrink-0" /> {L("Estimate may be off — please check the portion.")}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-medium text-muted-foreground">{L("Add to")}</div>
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

              <p className="text-[10px] text-muted-foreground">{L("AI estimates can be off — check the portion above before adding.")}</p>

              {fastToday ? (
                <div role="alert" className="rounded-xl border border-orange-300 bg-orange-50 p-3 text-xs text-orange-900 dark:bg-orange-950/30 dark:text-orange-100">
                  {L("Fast Mode is active. Undo the fast before adding these foods.")}
                </div>
              ) : windowBlocked ? (
                <div role="alert" className="rounded-xl border border-orange-300 bg-orange-50 p-3 text-xs text-orange-900 dark:bg-orange-950/30 dark:text-orange-100">
                  {windowMessage} {L("You can add these foods once it opens.")}
                </div>
              ) : (
                <Button onClick={addAll} className="w-full rounded-xl bg-leaf text-primary-foreground hover:bg-leaf/90">
                  {L(items.length > 1 ? "Add {n} items · {kcal} kcal" : "Add {n} item · {kcal} kcal", { n: items.length, kcal: Math.round(totalKcal) })}
                </Button>
              )}
            </div>
          )}

          {preview && !loading && !error && items.length === 0 && (
            <div className="rounded-xl border bg-muted/40 p-3 text-xs text-muted-foreground">{L("No items left. Try another photo to start again.")}</div>
          )}

          {showHint && (
            <div className="space-y-1.5 rounded-xl border border-dashed p-3">
              <div className="text-xs font-medium text-muted-foreground">{L("Not quite right? Tell us what it is")}</div>
              <div className="flex gap-2">
                <Input
                  value={hint}
                  maxLength={100}
                  onChange={(e) => setHint(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && hint.trim()) rescan();
                  }}
                  placeholder={L("e.g. paneer butter masala, homemade")}
                  className="rounded-xl text-sm"
                />
                <Button type="button" variant="outline" onClick={rescan} disabled={!hint.trim()} className="shrink-0 rounded-xl">
                  <RefreshCw className="h-4 w-4" /> {L("Re-scan")}
                </Button>
              </div>
            </div>
          )}

          {(preview || error) && !loading && (
            <Button type="button" variant="outline" onClick={reset} className="w-full rounded-xl">
              <RefreshCw className="h-4 w-4" /> {L("Try another photo")}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
