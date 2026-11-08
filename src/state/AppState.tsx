import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { FOODS, type FoodItem } from "@/data/foods";
import { playPop, playWater, playWinners, playRemove, playCheat, playSuccess, playError } from "@/lib/sounds";
import { canLogDuringFast, MAX_CONSECUTIVE_FASTS, type FastEntry, type FastMode } from "@/data/fasts";
import { toast } from "sonner";
import type { ConditionId } from "@/data/conditions";
import { localDateKey, shiftDateKey } from "@/lib/dates";
import { uid } from "@/lib/uid";

export type Gender = "Male" | "Female";
export type Activity = "Sedentary" | "Lightly Active" | "Moderately Active" | "Very Active" | "Extra Active";
export type Goal = "Maintain Weight" | "Lose Weight" | "Gain Weight";
export type Diet = "Vegetarian" | "Non Vegetarian" | "Vegan" | "Eggetarian";
export type MealType = "Breakfast" | "Lunch" | "Evening" | "Dinner";

export type UserProfile = {
  name: string;
  age: number;
  gender: Gender;
  height: number;
  weight: number;
  activityLevel: Activity;
  goal: Goal;
  /** Optional health conditions (diabetes, hypertension...) used to tailor food suggestions. */
  conditions?: ConditionId[];
};

export type LoggedFood = {
  id: string;
  foodId: string;
  meal: MealType;
  date: string; // yyyy-mm-dd
  time: string; // HH:mm
  loggedAt: number;
  quantity?: number; // number of servings (default 1)
};

type State = {
  user: UserProfile | null;
  logs: LoggedFood[];
  water: number;
  waterDate: string; // yyyy-mm-dd the water count belongs to (it resets every day)
  diet: Diet;
  calorieGoalOverride: number | null;
  darkMode: boolean;
  notifications: boolean;
  units: "Metric" | "Imperial";
  avatar: string | null;
  background: string | null;
  cheatDates: string[]; // yyyy-mm-dd marked as cheat days (1/month)
  fasts: FastEntry[]; // days marked as fasting days, with the fast mode
  customFoods: FoodItem[]; // user-added meals with AI-looked-up nutrition
  language: "English" | "Hindi";
  pantry: string[]; // items the user has available at home (for meal planning)
};

const KEY = "nutriwise.v1";

const defaultState: State = {
  user: null,
  logs: [],
  water: 0,
  waterDate: "",
  diet: "Vegetarian",
  calorieGoalOverride: null,
  darkMode: false,
  notifications: true,
  units: "Metric",
  avatar: null,
  background: null,
  cheatDates: [],
  fasts: [],
  customFoods: [],
  language: "English",
  pantry: [],
};

/** Foods that were removed from the database, mapped to the food (and number of servings) that replaces them. */
const RETIRED_FOODS: Record<string, { id: string; servings: number }> = {
  "chapati-2": { id: "chapati", servings: 2 },
  "chapati-3": { id: "chapati", servings: 3 },
};

const MEALS: MealType[] = ["Breakfast", "Lunch", "Evening", "Dinner"];
const DIETS: Diet[] = ["Vegetarian", "Non Vegetarian", "Vegan", "Eggetarian"];
const FAST_MODES_LIST: FastMode[] = ["water", "phalahar", "nirjala", "intermittent"];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const isStr = (v: unknown): v is string => typeof v === "string";
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const isObj = (v: unknown): v is Record<string, any> => !!v && typeof v === "object" && !Array.isArray(v);

function cleanLogs(v: unknown): LoggedFood[] {
  if (!Array.isArray(v)) return [];
  const out: LoggedFood[] = [];
  for (const l of v) {
    if (!isObj(l) || !isStr(l.id) || !isStr(l.foodId) || !isStr(l.date) || !DATE_RE.test(l.date)) continue;
    const retired = RETIRED_FOODS[l.foodId];
    const qty = isNum(l.quantity) && l.quantity > 0 ? Math.max(1, Math.round(l.quantity)) : 1;
    out.push({
      id: l.id,
      foodId: retired ? retired.id : l.foodId,
      meal: MEALS.includes(l.meal) ? l.meal : "Lunch",
      date: l.date,
      time: isStr(l.time) ? l.time : "00:00",
      loggedAt: isNum(l.loggedAt) ? l.loggedAt : 0,
      quantity: qty * (retired?.servings ?? 1),
    });
  }
  return out;
}

function cleanFoods(v: unknown): FoodItem[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((f) => isObj(f) && isStr(f.id) && isStr(f.name) && [f.calories, f.protein, f.carbs, f.fat].every((n) => isNum(n) && n >= 0))
    .map((f) => ({ ...f, serving: isStr(f.serving) ? f.serving : "1 serving", category: f.category === "egg" || f.category === "nonveg" ? f.category : "veg" }) as FoodItem);
}

function cleanFasts(v: unknown): FastEntry[] {
  if (!Array.isArray(v)) return [];
  return v.filter((f) => isObj(f) && isStr(f.date) && DATE_RE.test(f.date) && FAST_MODES_LIST.includes(f.mode)).map((f) => ({ date: f.date, mode: f.mode }));
}

/** Makes saved or cloud data safe to use: wrong types are dropped, old food ids are upgraded. Only keys that are present are touched. */
function sanitize(p: Record<string, any>): Partial<State> {
  const out: Partial<State> = {};
  if ("user" in p) {
    const u = p.user;
    out.user = isObj(u) && isStr(u.name) && isNum(u.age) && isNum(u.height) && isNum(u.weight) && u.age > 0 && u.height > 0 && u.weight > 0 ? (u as UserProfile) : null;
  }
  if ("logs" in p) out.logs = cleanLogs(p.logs);
  if ("water" in p) out.water = isNum(p.water) && p.water >= 0 ? Math.round(p.water) : 0;
  if ("waterDate" in p) out.waterDate = isStr(p.waterDate) ? p.waterDate : "";
  if ("diet" in p) out.diet = DIETS.includes(p.diet) ? p.diet : "Vegetarian";
  if ("calorieGoalOverride" in p) out.calorieGoalOverride = isNum(p.calorieGoalOverride) && p.calorieGoalOverride > 0 ? Math.round(p.calorieGoalOverride) : null;
  if ("darkMode" in p) out.darkMode = p.darkMode === true;
  if ("notifications" in p) out.notifications = p.notifications !== false;
  if ("units" in p) out.units = p.units === "Imperial" ? "Imperial" : "Metric";
  if ("avatar" in p) out.avatar = isStr(p.avatar) ? p.avatar : null;
  if ("background" in p) out.background = isStr(p.background) ? p.background : null;
  if ("cheatDates" in p) out.cheatDates = Array.isArray(p.cheatDates) ? p.cheatDates.filter((d: unknown) => isStr(d) && DATE_RE.test(d)) : [];
  if ("fasts" in p) out.fasts = cleanFasts(p.fasts);
  if ("customFoods" in p) out.customFoods = cleanFoods(p.customFoods);
  if ("language" in p) out.language = p.language === "Hindi" ? "Hindi" : "English";
  if ("pantry" in p) out.pantry = Array.isArray(p.pantry) ? p.pantry.filter(isStr).slice(0, 60) : [];
  return out;
}

function load(): State {
  if (typeof window === "undefined") return defaultState;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultState;
    const data = JSON.parse(raw);
    if (!isObj(data)) return defaultState;
    // Wrong types are dropped, legacy entries get quantity 1, removed foods are upgraded.
    return { ...defaultState, ...sanitize(data) } as State;
  } catch {
    return defaultState;
  }
}

type Ctx = State & {
  saveUser: (u: UserProfile) => void;
  resetUser: () => void;
  addLog: (foodId: string, meal: MealType, quantity?: number) => void;
  removeLog: (id: string) => void;
  moveLog: (id: string, meal: MealType) => void;
  updateLogQuantity: (id: string, quantity: number) => void;
  addWater: () => void;
  setDiet: (d: Diet) => void;
  setCalorieGoal: (n: number | null) => void;
  toggleDark: () => void;
  toggleNotifications: () => void;
  setUnits: (u: "Metric" | "Imperial") => void;
  setAvatar: (dataUrl: string | null) => void;
  setBackground: (dataUrl: string | null) => void;
  updateUser: (patch: Partial<UserProfile>) => void;
  useCheatDay: () => void;
  undoCheatDay: () => void;
  startFast: (mode: FastMode) => void;
  undoFast: () => void;
  addCustomFood: (f: Omit<FoodItem, "id" | "category">) => FoodItem;
  setLanguage: (l: "English" | "Hindi") => void;
  setPantry: (items: string[]) => void;
  exportState: () => State;
  importState: (next: Partial<State>) => void;
  // derived
  calorieTarget: number;
  proteinTarget: number;
  carbsTarget: number;
  fatTarget: number;
  waterTarget: number;
  allFoods: FoodItem[];
  getFood: (id: string) => FoodItem | undefined;
  todayLogs: (LoggedFood & { food: FoodItem })[];
  totals: { calories: number; protein: number; carbs: number; fat: number };
  todayStr: string;
  streak: number;
  isCheatToday: boolean;
  cheatUsedThisMonth: boolean;
  streakBrokenToday: boolean;
  fastToday: { mode: FastMode; day: number } | null;
  fastRuleBrokenToday: boolean;
  fastStreakBeforeToday: number;
};

const AppCtx = createContext<Ctx | null>(null);

function today() {
  return localDateKey();
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<State>(defaultState);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setS(load());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(s));
    } catch {
      /* storage full or blocked (e.g. private mode): keep running, just don't save */
    }
    document.documentElement.classList.toggle("dark", s.darkMode);
  }, [s, hydrated]);

  const update = (patch: Partial<State> | ((p: State) => State)) =>
    setS((prev) => (typeof patch === "function" ? patch(prev) : { ...prev, ...patch }));

  const calorieTarget = useMemo(() => {
    if (s.calorieGoalOverride) return s.calorieGoalOverride;
    if (!s.user) return 2200;
    const u = s.user;
    // Mifflin-St Jeor BMR — most accurate predictive equation per the Academy of Nutrition & Dietetics.
    const bmr =
      u.gender === "Male"
        ? 10 * u.weight + 6.25 * u.height - 5 * u.age + 5
        : 10 * u.weight + 6.25 * u.height - 5 * u.age - 161;
    const mult: Record<Activity, number> = {
      Sedentary: 1.2,
      "Lightly Active": 1.375,
      "Moderately Active": 1.55,
      "Very Active": 1.725,
      "Extra Active": 1.9,
    };
    // TDEE = maintenance calories (the "average requirement" for this person).
    const tdee = bmr * mult[u.activityLevel];
    // Standard safe deficit/surplus: ~20% of TDEE, capped at 500 kcal/day (≈1 lb/week).
    // Sources: NIH/CDC weight-management guidelines, Academy of Nutrition & Dietetics.
    const delta = Math.min(500, Math.round(tdee * 0.2));
    // Safety: no calorie deficit for anyone under 18 or who is already underweight (BMI < 18.5).
    const bmiNow = u.height > 0 ? u.weight / Math.pow(u.height / 100, 2) : 22;
    const noDeficit = u.age < 18 || bmiNow < 18.5;
    let target = tdee;
    if (u.goal === "Lose Weight" && !noDeficit) target = tdee - delta;
    else if (u.goal === "Gain Weight") target = tdee + delta;
    // Medical safety floor: never recommend below 1500 kcal (men) / 1200 kcal (women).
    const floor = u.gender === "Male" ? 1500 : 1200;
    return Math.max(floor, Math.round(target));
  }, [s.user, s.calorieGoalOverride]);

  // Personalized macros based on body weight + goal (not fixed % splits).
  // Ranges follow ACSM / ISSN / Academy of Nutrition & Dietetics guidance.
  const { proteinTarget, fatTarget, carbsTarget, waterTarget } = useMemo(() => {
    const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
    if (!s.user) {
      return {
        proteinTarget: Math.round((calorieTarget * 0.25) / 4),
        fatTarget: Math.round((calorieTarget * 0.25) / 9),
        carbsTarget: Math.round((calorieTarget * 0.5) / 4),
        waterTarget: 8,
      };
    }
    const w = s.user.weight;
    const goal = s.user.goal;
    // Protein is based on a healthy REFERENCE weight. Above BMI 25 we use an adjusted weight
    // (ideal weight + 25% of the excess); using full body weight gives unrealistically high targets.
    const heightCm = s.user.height;
    const idealKg = (s.user.gender === "Male" ? 50 : 45.5) + 0.9065 * Math.max(0, heightCm - 152.4); // Devine formula
    const bmi = heightCm > 0 ? w / Math.pow(heightCm / 100, 2) : 22;
    const refKg = bmi >= 25 ? Math.min(w, idealKg + 0.25 * (w - idealKg)) : w;
    // Protein g/kg: ICMR-NIN RDA is ~0.83 g/kg; higher values only for weight loss / muscle gain. Kidney disease: keep at 0.8.
    const kidney = s.user.conditions?.includes("kidney");
    const proteinPerKg = kidney ? 0.8 : goal === "Lose Weight" ? 1.4 : goal === "Gain Weight" ? 1.6 : 1.0;
    let protein = Math.round(refKg * proteinPerKg);
    // Safety: keep protein within sane bounds (0.6–2.0 g/kg of reference weight).
    protein = clamp(protein, Math.round(refKg * 0.6), Math.round(refKg * 2.0));

    // Fat % of total calories — midpoint per goal.
    const fatPct = goal === "Lose Weight" ? 0.225 : goal === "Gain Weight" ? 0.30 : 0.25;
    let fat = Math.round((calorieTarget * fatPct) / 9);
    // Safety floor: ≥ 0.5 g/kg for hormonal health.
    fat = Math.max(fat, Math.round(w * 0.5));

    // Carbs = remaining calories.
    const remaining = calorieTarget - protein * 4 - fat * 9;
    let carbs = Math.max(Math.round(w * 2), Math.round(remaining / 4)); // floor ~2 g/kg
    // Cap carbs so we don't exceed total energy wildly.
    carbs = clamp(carbs, Math.round(w * 1.5), Math.round((calorieTarget * 0.7) / 4));

    // Water — 35 ml/kg baseline, +500 ml for very/extra active. Convert to 250 ml glasses.
    const actBonus = s.user.activityLevel === "Very Active" || s.user.activityLevel === "Extra Active" ? 500 : 0;
    const waterMl = Math.round(w * 35 + actBonus);
    const water = clamp(Math.round(waterMl / 250), 6, 16);

    return { proteinTarget: protein, fatTarget: fat, carbsTarget: carbs, waterTarget: water };
  }, [s.user, calorieTarget]);

  // The current day, kept fresh: it rolls over at local midnight even if the app stays open overnight.
  const [t, setT] = useState(today);
  useEffect(() => {
    const check = () =>
      setT((k) => {
        const n = today();
        return n === k ? k : n;
      });
    const id = setInterval(check, 30_000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);
  const allFoods = useMemo(() => [...FOODS, ...s.customFoods], [s.customFoods]);
  const getFood = (id: string) => allFoods.find((f) => f.id === id);

  const todayLogs = useMemo(() => {
    return s.logs
      .filter((l) => l.date === t)
      .map((l) => ({ ...l, quantity: l.quantity ?? 1, food: allFoods.find((f) => f.id === l.foodId)! }))
      .filter((l) => l.food);
  }, [s.logs, t, allFoods]);

  const totals = useMemo(() => {
    return todayLogs.reduce(
      (acc, l) => ({
        calories: acc.calories + l.food.calories * (l.quantity ?? 1),
        protein: acc.protein + l.food.protein * (l.quantity ?? 1),
        carbs: acc.carbs + l.food.carbs * (l.quantity ?? 1),
        fat: acc.fat + l.food.fat * (l.quantity ?? 1),
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 },
    );
  }, [todayLogs]);

  // Aggregate totals per day across all logs (for streak evaluation)
  const dailyTotals = useMemo(() => {
    const map = new Map<string, { calories: number; protein: number; carbs: number; fat: number }>();
    for (const l of s.logs) {
      const food = allFoods.find((f) => f.id === l.foodId);
      const qty = l.quantity ?? 1;
      if (!food) continue;
      const cur = map.get(l.date) ?? { calories: 0, protein: 0, carbs: 0, fat: 0 };
      cur.calories += food.calories * qty;
      cur.protein += food.protein * qty;
      cur.carbs += food.carbs * qty;
      cur.fat += food.fat * qty;
      map.set(l.date, cur);
    }
    return map;
  }, [s.logs, allFoods]);

  // ---- Fasting ----
  // A fast day is protected: skipping meals on it never breaks the streak.
  // But fasting more than MAX_CONSECUTIVE_FASTS days in a row breaks the streak immediately.
  const fastOn = (date: string) => s.fasts.find((f) => f.date === date)?.mode;
  const consecutiveFasts = (date: string) => {
    let n = 0;
    for (let i = 0; i < 400; i++) {
      const k = i === 0 ? date : shiftDateKey(date, -i);
      if (fastOn(k)) n++;
      else break;
    }
    return n;
  };

  // A day is "broken" when limits exceeded (and not a cheat/fast day)
  const isBroken = (date: string) => {
    if (fastOn(date)) return consecutiveFasts(date) > MAX_CONSECUTIVE_FASTS;
    if (s.cheatDates.includes(date)) return false;
    const tot = dailyTotals.get(date);
    if (!tot) return false;
    return (
      tot.calories > calorieTarget + 1000 ||
      tot.carbs > carbsTarget + 250 ||
      tot.fat > fatTarget + 50
    );
    // Note: protein overage never breaks the streak.
  };

  const streakBrokenToday = isBroken(t);
  const isCheatToday = s.cheatDates.includes(t);
  const fastEntry = s.fasts.find((f) => f.date === t) ?? null;
  const monthPrefix = t.slice(0, 7);
  const cheatUsedThisMonth = s.cheatDates.some((d) => d.startsWith(monthPrefix));

  // Walk backwards from today counting successful days.
  // A single missed day (no logs at all) is forgiven — it does not add to the
  // streak but keeps it alive. Two missed days in a row end the streak.
  const streak = useMemo(() => {
    let count = 0;
    // If today already broken, streak is 0.
    if (streakBrokenToday) return 0;
    // Count today only if user logged something, marked cheat, or is fasting.
    if (dailyTotals.has(t) || s.cheatDates.includes(t) || fastOn(t)) count++;
    // Step back day by day.
    let missed = 0;
    for (let i = 1; i < 400; i++) {
      const key = shiftDateKey(t, -i);
      if (fastOn(key)) { if (isBroken(key)) break; missed = 0; count++; continue; }
      if (s.cheatDates.includes(key)) { missed = 0; count++; continue; }
      if (!dailyTotals.has(key)) {
        missed++;
        if (missed > 1) break; // two blank days in a row ends it
        continue; // one-day gap forgiven
      }
      if (isBroken(key)) break;
      missed = 0;
      count++;
    }
    return count;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dailyTotals, s.cheatDates, s.fasts, t, calorieTarget, carbsTarget, fatTarget]);

  // Celebrate with the winners sound whenever the streak goes up.
  const prevStreak = useRef<number | null>(null);
  useEffect(() => {
    if (prevStreak.current !== null && streak > prevStreak.current) {
      playWinners();
    }
    prevStreak.current = streak;
  }, [streak]);

  const value: Ctx = {
    ...s,
    water: s.waterDate === t ? s.water : 0, // water starts again at 0 every day
    saveUser: (user) => update({ user }),
    resetUser: () => update({ user: null, logs: [], water: 0, waterDate: "", cheatDates: [], fasts: [] }),
    addLog: (foodId, meal, quantity = 1) => {
      const fast = s.fasts.find((f) => f.date === today())?.mode;
      if (fast && !canLogDuringFast(fast, foodId)) {
        playError();
        toast.error(fast === "nirjala" ? "Nirjala fast today — no food can be logged." : "You're fasting — only water can be logged today.");
        return;
      }
      playPop();
      const now = new Date();
      const log: LoggedFood = {
        id: uid(),
        foodId,
        meal,
        date: today(), // read at the moment of logging, never a stale value
        time: now.toTimeString().slice(0, 5),
        loggedAt: now.getTime(),
        quantity: Math.max(1, Math.round(quantity || 1)),
      };
      update((p) => ({ ...p, logs: [...p.logs, log] }));
    },
    removeLog: (id) => {
      playRemove();
      update((p) => ({ ...p, logs: p.logs.filter((l) => l.id !== id) }));
    },
    moveLog: (id, meal) => {
      // Change the meal in place: keeps the original date, time and quantity, and can never lose the entry.
      playPop();
      update((p) => ({ ...p, logs: p.logs.map((l) => (l.id === id ? { ...l, meal } : l)) }));
    },
    updateLogQuantity: (id, quantity) => {
      update((p) => ({ ...p, logs: p.logs.map((l) => (l.id === id ? { ...l, quantity: Math.max(1, Math.round(quantity)) } : l)) }));
    },
    addWater: () => {
      if (s.fasts.find((f) => f.date === today())?.mode === "nirjala") {
        playError();
        toast.error("Nirjala fast today — not even water is consumed.");
        return;
      }
      playWater();
      update((p) => {
        const day = today();
        return { ...p, water: (p.waterDate === day ? p.water : 0) + 1, waterDate: day };
      });
    },
    setDiet: (diet) => update({ diet }),
    setCalorieGoal: (n) => update({ calorieGoalOverride: n }),
    toggleDark: () => update((p) => ({ ...p, darkMode: !p.darkMode })),
    toggleNotifications: () => update((p) => ({ ...p, notifications: !p.notifications })),
    setUnits: (units) => update({ units }),
    setAvatar: (avatar) => update({ avatar }),
    setBackground: (background) => update({ background }),
    updateUser: (patch) => update((p) => ({ ...p, user: p.user ? { ...p.user, ...patch } : p.user })),
    useCheatDay: () => {
      playCheat();
      update((p) => {
        const today_ = today();
        const mp = today_.slice(0, 7);
        if (p.cheatDates.some((d) => d.startsWith(mp))) return p; // already used this month
        return { ...p, cheatDates: [...p.cheatDates, today_] };
      });
    },
    undoCheatDay: () =>
      update((p) => ({ ...p, cheatDates: p.cheatDates.filter((d) => d !== today()) })),
    startFast: (mode) => {
      playSuccess();
      update((p) => {
        const day = today();
        const rest = p.fasts.filter((f) => f.date !== day);
        return { ...p, fasts: [...rest, { date: day, mode }] };
      });
    },
    undoFast: () =>
      update((p) => ({ ...p, fasts: p.fasts.filter((f) => f.date !== today()) })),
    addCustomFood: (f) => {
      const food: FoodItem = { ...f, id: `custom-${uid().slice(0, 8)}`, category: "veg", tag: "Custom" };
      update((p) => ({ ...p, customFoods: [...p.customFoods, food] }));
      return food;
    },
    setLanguage: (language) => update({ language }),
    setPantry: (pantry) => update({ pantry }),
    exportState: () => s,
    importState: (next) => update((p) => ({ ...p, ...sanitize(next as Record<string, any>) })),
    allFoods,
    getFood,
    calorieTarget,
    proteinTarget,
    carbsTarget,
    fatTarget,
    waterTarget,
    todayLogs,
    totals,
    todayStr: t,
    streak,
    isCheatToday,
    cheatUsedThisMonth,
    streakBrokenToday,
    fastToday: fastEntry ? { mode: fastEntry.mode, day: consecutiveFasts(t) } : null,
    fastRuleBrokenToday: !!fastEntry && consecutiveFasts(t) > MAX_CONSECUTIVE_FASTS,
    fastStreakBeforeToday: consecutiveFasts(shiftDateKey(t, -1)),
  };

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp() {
  const ctx = useContext(AppCtx);
  if (!ctx) throw new Error("useApp must be used within AppStateProvider");
  return ctx;
}
