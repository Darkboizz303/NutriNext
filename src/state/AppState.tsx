import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { FOODS, type FoodItem } from "@/data/foods";
import { playPop, playWater, playWinners, playRemove, playCheat, playSuccess, playError } from "@/lib/sounds";
import { canLogDuringFast, MAX_CONSECUTIVE_FASTS, type FastEntry, type FastMode } from "@/data/fasts";
import { toast } from "sonner";
import type { ConditionId } from "@/data/conditions";
import { localDateKey, shiftDateKey } from "@/lib/dates";
import { uid } from "@/lib/uid";
import { estimateCalorieTarget } from "@/lib/energy";
import { goalHints, meetsGoal, STRICT_STREAK_START } from "@/lib/streak-rules";
import { upsertWeight, type WeightEntry } from "@/lib/weight-progress";
import { isInsideWindow, isValidWindow, formatHM, ZERO_CAL_LIMIT, type EatingWindow } from "@/lib/eating-window";
import {
  dailyScorePointsBreakdown,
  evaluateRank1Change,
  getShopItem,
  isBadgeId,
  streakPointsForDay,
  type BadgeId,
  type Rank1State,
  type ShopItemId,
} from "@/lib/nutri-points";
import { dailyScoreTotal } from "@/lib/daily-score";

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
  strictStreak: boolean; // a day only counts toward the streak when the goals were (nearly) met
  weightLog: WeightEntry[]; // weight check-ins (kg), one per day
  eatingWindow: EatingWindow | null; // intermittent fasting: food can only be logged inside this window
  // Nutri Points & Shop
  pointsBalance: number;
  streakClaimDate: string; // yyyy-mm-dd when streak points were last claimed
  dailyScoreClaimDate: string; // yyyy-mm-dd for dailyScoreClaimedAmount
  dailyScoreClaimedAmount: number; // points already claimed today from daily score tiers
  rank1Claimed: Rank1State; // whether #1 bonus was already awarded for current stint on each leaderboard
  ownedBadges: BadgeId[];
  equippedBadge: BadgeId | null;
  streakSavers: number;
  streakSaverDates: string[]; // yyyy-mm-dd dates saved using a Streak Saver
  // Admin-managed metadata
  banned: boolean;
  banReason: string;
  adminPointsTotal: number;
  adminPointsVersion: number;
  adminGrants: { id: string; amount: number; reason: string; by: string; at: number }[];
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
  strictStreak: true,
  weightLog: [],
  eatingWindow: null,
  pointsBalance: 0,
  streakClaimDate: "",
  dailyScoreClaimDate: "",
  dailyScoreClaimedAmount: 0,
  rank1Claimed: { score: false, streak: false },
  ownedBadges: [],
  equippedBadge: null,
  streakSavers: 0,
  streakSaverDates: [],
  banned: false,
  banReason: "",
  adminPointsTotal: 0,
  adminPointsVersion: 0,
  adminGrants: [],
};

/** Foods that were removed from the database, mapped to the food (and number of servings) that replaces them. */
const RETIRED_FOODS: Record<string, { id: string; servings: number }> = {
  "chapati-2": { id: "chapati", servings: 2 },
  "chapati-3": { id: "chapati", servings: 3 },
};

const MEALS: MealType[] = ["Breakfast", "Lunch", "Evening", "Dinner"];
const DIETS: Diet[] = ["Vegetarian", "Non Vegetarian", "Vegan", "Eggetarian"];
const FAST_MODES_LIST: FastMode[] = ["water", "phalahar", "nirjala"];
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
  if ("strictStreak" in p) out.strictStreak = p.strictStreak !== false;
  if ("weightLog" in p) {
    const list = Array.isArray(p.weightLog) ? p.weightLog : [];
    out.weightLog = list
      .filter((e: unknown) => isObj(e) && isStr(e.date) && DATE_RE.test(e.date) && isNum(e.weight) && e.weight >= 20 && e.weight <= 300)
      .map((e: any) => ({ date: e.date, weight: e.weight }))
      .sort((a: WeightEntry, b: WeightEntry) => (a.date < b.date ? -1 : 1))
      .slice(-730);
  }
  if ("eatingWindow" in p) out.eatingWindow = isValidWindow(p.eatingWindow) ? { start: p.eatingWindow.start, end: p.eatingWindow.end } : null;
  if ("pointsBalance" in p) out.pointsBalance = isNum(p.pointsBalance) && p.pointsBalance >= 0 ? Math.round(p.pointsBalance) : 0;
  if ("streakClaimDate" in p) out.streakClaimDate = isStr(p.streakClaimDate) && DATE_RE.test(p.streakClaimDate) ? p.streakClaimDate : "";
  if ("dailyScoreClaimDate" in p) out.dailyScoreClaimDate = isStr(p.dailyScoreClaimDate) && DATE_RE.test(p.dailyScoreClaimDate) ? p.dailyScoreClaimDate : "";
  if ("dailyScoreClaimedAmount" in p) out.dailyScoreClaimedAmount = isNum(p.dailyScoreClaimedAmount) && p.dailyScoreClaimedAmount >= 0 ? Math.round(p.dailyScoreClaimedAmount) : 0;
  if ("rank1Claimed" in p) {
    const r = p.rank1Claimed;
    out.rank1Claimed = isObj(r) ? { score: r.score === true, streak: r.streak === true } : { score: false, streak: false };
  }
  if ("ownedBadges" in p) {
    const list = Array.isArray(p.ownedBadges) ? p.ownedBadges.filter(isBadgeId) : [];
    out.ownedBadges = Array.from(new Set(list));
  }
  if ("equippedBadge" in p) {
    out.equippedBadge = isBadgeId(p.equippedBadge) ? p.equippedBadge : null;
  }
  if ("streakSavers" in p) out.streakSavers = isNum(p.streakSavers) && p.streakSavers >= 0 ? Math.round(p.streakSavers) : 0;
  if ("streakSaverDates" in p) {
    out.streakSaverDates = Array.isArray(p.streakSaverDates)
      ? Array.from(new Set(p.streakSaverDates.filter((d: unknown) => isStr(d) && DATE_RE.test(d))))
      : [];
  }
  if ("banned" in p) out.banned = p.banned === true;
  if ("banReason" in p) out.banReason = isStr(p.banReason) ? p.banReason : "";
  if ("adminPointsTotal" in p) out.adminPointsTotal = isNum(p.adminPointsTotal) && p.adminPointsTotal >= 0 ? Math.round(p.adminPointsTotal) : 0;
  if ("adminPointsVersion" in p) out.adminPointsVersion = isNum(p.adminPointsVersion) && p.adminPointsVersion >= 0 ? Math.round(p.adminPointsVersion) : 0;
  if ("adminGrants" in p) {
    out.adminGrants = Array.isArray(p.adminGrants)
      ? p.adminGrants
          .filter((g: any) => isObj(g) && isStr(g.id) && isNum(g.amount) && isNum(g.at))
          .slice(-50)
      : [];
  }
  return out;
}

function load(): State {
  if (typeof window === "undefined") return defaultState;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultState;
    const data = JSON.parse(raw);
    if (!isObj(data)) return defaultState;
    const loaded = { ...defaultState, ...sanitize(data) } as State;
    if (loaded.equippedBadge && !loaded.ownedBadges.includes(loaded.equippedBadge)) {
      loaded.equippedBadge = null;
    }
    if (loaded.user && loaded.weightLog.length === 0) loaded.weightLog = [{ date: today(), weight: loaded.user.weight }];
    return loaded;
  } catch {
    return defaultState;
  }
}

type Ctx = State & {
  saveUser: (u: UserProfile) => void;
  resetUser: () => void;
  addLog: (foodId: string, meal: MealType, quantity?: number) => boolean;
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
  claimStreakPoints: () => number;
  claimDailyScorePoints: () => number;
  applyRank1Reward: (current: Rank1State) => { awarded: number; newlyWon: ("score" | "streak")[] };
  buyShopItem: (id: ShopItemId) => boolean;
  equipBadge: (id: BadgeId | null) => void;
  useStreakSaver: () => boolean;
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
  isStreakSavedToday: boolean;
  cheatUsedThisMonth: boolean;
  streakBrokenToday: boolean;
  strictStreak: boolean;
  setStrictStreak: (on: boolean) => void;
  logWeight: (kg: number) => void;
  setEatingWindow: (w: EatingWindow | null) => void;
  streakCountsToday: boolean;
  streakGoalHintsToday: string[];
  fastToday: { mode: FastMode; day: number } | null;
  fastRuleBrokenToday: boolean;
  fastStreakBeforeToday: number;
  streakPointsForToday: number;
  streakClaimedToday: boolean;
  canClaimStreakPoints: boolean;
  todayScoreValue: number;
  dailyScorePointsEntitled: number;
  dailyScoreClaimedToday: number;
  claimableDailyScorePoints: number;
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
      /* storage full or blocked */
    }
    document.documentElement.classList.toggle("dark", s.darkMode);
  }, [s, hydrated]);

  const update = (patch: Partial<State> | ((p: State) => State)) =>
    setS((prev) => (typeof patch === "function" ? patch(prev) : { ...prev, ...patch }));

  const calorieTarget = useMemo(() => {
    if (s.calorieGoalOverride) return s.calorieGoalOverride;
    if (!s.user) return 2200;
    return estimateCalorieTarget(s.user);
  }, [s.user, s.calorieGoalOverride]);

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
    const heightCm = s.user.height;
    const idealKg = (s.user.gender === "Male" ? 50 : 45.5) + 0.9065 * Math.max(0, heightCm - 152.4);
    const bmi = heightCm > 0 ? w / Math.pow(heightCm / 100, 2) : 22;
    const refKg = bmi >= 25 ? Math.min(w, idealKg + 0.25 * (w - idealKg)) : w;
    const kidney = s.user.conditions?.includes("kidney");
    const proteinPerKg = kidney ? 0.8 : goal === "Lose Weight" ? 1.4 : goal === "Gain Weight" ? 1.6 : 1.0;
    let protein = Math.round(refKg * proteinPerKg);
    protein = clamp(protein, Math.round(refKg * 0.6), Math.round(refKg * 2.0));

    const fatPct = goal === "Lose Weight" ? 0.225 : goal === "Gain Weight" ? 0.30 : 0.25;
    let fat = Math.round((calorieTarget * fatPct) / 9);
    fat = Math.max(fat, Math.round(w * 0.5));

    const remaining = calorieTarget - protein * 4 - fat * 9;
    let carbs = Math.max(Math.round(w * 2), Math.round(remaining / 4));
    carbs = clamp(carbs, Math.round(w * 1.5), Math.round((calorieTarget * 0.7) / 4));

    const actBonus = s.user.activityLevel === "Very Active" || s.user.activityLevel === "Extra Active" ? 500 : 0;
    const waterMl = Math.round(w * 35 + actBonus);
    const water = clamp(Math.round(waterMl / 250), 6, 16);

    return { proteinTarget: protein, fatTarget: fat, carbsTarget: carbs, waterTarget: water };
  }, [s.user, calorieTarget]);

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

  const isBroken = (date: string) => {
    if (s.streakSaverDates.includes(date)) return false;
    if (fastOn(date)) return consecutiveFasts(date) > MAX_CONSECUTIVE_FASTS;
    if (s.cheatDates.includes(date)) return false;
    const tot = dailyTotals.get(date);
    if (!tot) return false;
    return (
      tot.calories > calorieTarget + 1000 ||
      tot.carbs > carbsTarget + 250 ||
      tot.fat > fatTarget + 50
    );
  };

  const streakBrokenToday = isBroken(t);
  const isCheatToday = s.cheatDates.includes(t);
  const isStreakSavedToday = s.streakSaverDates.includes(t);
  const fastEntry = s.fasts.find((f) => f.date === t) ?? null;
  const monthPrefix = t.slice(0, 7);
  const cheatUsedThisMonth = s.cheatDates.some((d) => d.startsWith(monthPrefix));

  const targetsNow = { calories: calorieTarget, protein: proteinTarget, carbs: carbsTarget, fat: fatTarget };
  const isStrictDay = (date: string) => s.strictStreak && date >= STRICT_STREAK_START;
  const qualifies = (date: string) => meetsGoal(dailyTotals.get(date), targetsNow);
  const streakGoalHintsToday =
    isStrictDay(t) && !isCheatToday && !isStreakSavedToday && !fastEntry ? goalHints(dailyTotals.get(t), targetsNow) : [];
  const streakCountsToday = !streakBrokenToday && streakGoalHintsToday.length === 0;

  const streak = useMemo(() => {
    let count = 0;
    if (streakBrokenToday) return 0;
    if (
      s.cheatDates.includes(t) ||
      s.streakSaverDates.includes(t) ||
      fastOn(t) ||
      (dailyTotals.has(t) && (!isStrictDay(t) || qualifies(t)))
    ) {
      count++;
    }
    let missed = 0;
    for (let i = 1; i < 400; i++) {
      const key = shiftDateKey(t, -i);
      if (s.streakSaverDates.includes(key)) {
        missed = 0;
        count++;
        continue;
      }
      if (fastOn(key)) {
        if (isBroken(key)) break;
        missed = 0;
        count++;
        continue;
      }
      if (s.cheatDates.includes(key)) {
        missed = 0;
        count++;
        continue;
      }
      if (dailyTotals.has(key) && isBroken(key)) break;
      if (!dailyTotals.has(key) || (isStrictDay(key) && !qualifies(key))) {
        missed++;
        if (missed > 1) break;
        continue;
      }
      missed = 0;
      count++;
    }
    return count;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dailyTotals, s.cheatDates, s.streakSaverDates, s.fasts, s.strictStreak, t, calorieTarget, proteinTarget, carbsTarget, fatTarget]);

  const prevStreak = useRef<number | null>(null);
  useEffect(() => {
    if (prevStreak.current !== null && streak > prevStreak.current) {
      playWinners();
    }
    prevStreak.current = streak;
  }, [streak]);

  const activeWater = s.waterDate === t ? s.water : 0;

  const todayScoreValue = useMemo(
    () =>
      dailyScoreTotal({
        todayLogs,
        totals,
        calorieTarget,
        proteinTarget,
        carbsTarget,
        fatTarget,
        water: activeWater,
        waterTarget,
      }),
    [todayLogs, totals, calorieTarget, proteinTarget, carbsTarget, fatTarget, activeWater, waterTarget],
  );

  const streakPointsForToday = streak > 0 && !streakBrokenToday ? streakPointsForDay(streak) : 0;
  const streakClaimedToday = s.streakClaimDate === t;
  const canClaimStreakPoints = streakPointsForToday > 0 && !streakClaimedToday;

  const dailyScorePointsEntitled = dailyScorePointsBreakdown(todayLogs.length > 0, todayScoreValue).total;
  const dailyScoreClaimedToday = s.dailyScoreClaimDate === t ? s.dailyScoreClaimedAmount : 0;
  const claimableDailyScorePoints = Math.max(0, dailyScorePointsEntitled - dailyScoreClaimedToday);

  const stateRef = useRef(s);
  stateRef.current = s;

  const value: Ctx = {
    ...s,
    water: activeWater,
    saveUser: (user) =>
      update((p) => ({
        ...p,
        user,
        weightLog: !p.user || p.user.weight !== user.weight ? upsertWeight(p.weightLog, today(), user.weight) : p.weightLog,
      })),
    resetUser: () =>
      update({
        user: null,
        logs: [],
        water: 0,
        waterDate: "",
        cheatDates: [],
        fasts: [],
        weightLog: [],
        streakSaverDates: [],
      }),
    logWeight: (kg) => {
      const w = Math.round(kg * 10) / 10;
      if (!(w >= 20 && w <= 300)) return;
      playPop();
      update((p) => ({
        ...p,
        user: p.user ? { ...p.user, weight: w } : p.user,
        weightLog: upsertWeight(p.weightLog, today(), w),
      }));
    },
    setEatingWindow: (w) => update({ eatingWindow: w && isValidWindow(w) ? w : null }),
    addLog: (foodId, meal, quantity = 1) => {
      const fast = stateRef.current.fasts.find((f) => f.date === today())?.mode;
      if (fast && !canLogDuringFast(fast, foodId)) {
        playError();
        toast.error(fast === "nirjala" ? "Nirjala fast today — no food can be logged." : "You're fasting — only water can be logged today.");
        return false;
      }
      if (!fast && stateRef.current.eatingWindow && !isInsideWindow(new Date(), stateRef.current.eatingWindow) && (getFood(foodId)?.calories ?? 1) > ZERO_CAL_LIMIT) {
        playError();
        toast.error(`You're in your fasting window. Eating opens at ${formatHM(stateRef.current.eatingWindow!.start)}.`);
        return false;
      }
      playPop();
      const now = new Date();
      const log: LoggedFood = {
        id: uid(),
        foodId,
        meal,
        date: today(),
        time: now.toTimeString().slice(0, 5),
        loggedAt: now.getTime(),
        quantity: Math.max(1, Math.round(quantity || 1)),
      };
      update((p) => ({ ...p, logs: [...p.logs, log] }));
      return true;
    },
    removeLog: (id) => {
      playRemove();
      update((p) => ({ ...p, logs: p.logs.filter((l) => l.id !== id) }));
    },
    moveLog: (id, meal) => {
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
    setStrictStreak: (on) => update({ strictStreak: on }),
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
        if (p.cheatDates.some((d) => d.startsWith(mp))) return p;
        return { ...p, cheatDates: [...p.cheatDates, today_] };
      });
    },
    undoCheatDay: () =>
      update((p) => ({ ...p, cheatDates: p.cheatDates.filter((d) => d !== today()) })),
         startFast: (mode) => {
      playPop();
      update((p) => {
        const day = today();
        if (p.fasts.some((f) => f.date === day)) return p;
        return { ...p, fasts: [...p.fasts, { date: day, mode }] };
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

    claimStreakPoints: () => {
      if (!canClaimStreakPoints) return 0;
      const pts = streakPointsForToday;
      playSuccess();
      update((p) => {
        const day = today();
        if (p.streakClaimDate === day) return p;
        return {
          ...p,
          pointsBalance: p.pointsBalance + pts,
          streakClaimDate: day,
        };
      });
      return pts;
    },
    claimDailyScorePoints: () => {
      const pts = claimableDailyScorePoints;
      if (pts <= 0) return 0;
      playSuccess();
      update((p) => {
        const day = today();
        const already = p.dailyScoreClaimDate === day ? p.dailyScoreClaimedAmount : 0;
        const delta = Math.max(0, dailyScorePointsEntitled - already);
        if (delta <= 0) return p;
        return {
          ...p,
          pointsBalance: p.pointsBalance + delta,
          dailyScoreClaimDate: day,
          dailyScoreClaimedAmount: already + delta,
        };
      });
      return pts;
    },
    applyRank1Reward: (current) => {
      const res = evaluateRank1Change(stateRef.current.rank1Claimed, current);
      if (
        res.awarded === 0 &&
        res.next.score === stateRef.current.rank1Claimed.score &&
        res.next.streak === stateRef.current.rank1Claimed.streak
      ) {
        return { awarded: 0, newlyWon: [] };
      }
      update((p) => {
        const check = evaluateRank1Change(p.rank1Claimed, current);
        if (
          check.awarded === 0 &&
          check.next.score === p.rank1Claimed.score &&
          check.next.streak === p.rank1Claimed.streak
        ) {
          return p;
        }
        return {
          ...p,
          pointsBalance: p.pointsBalance + check.awarded,
          rank1Claimed: check.next,
        };
      });
      return { awarded: res.awarded, newlyWon: res.newlyWon };
    },
    buyShopItem: (id) => {
      const item = getShopItem(id);
      const cur = stateRef.current;
      if (cur.pointsBalance < item.price) {
        playError();
        return false;
      }
      if (item.kind === "badge" && cur.ownedBadges.includes(id as BadgeId)) {
        playError();
        return false;
      }
      playSuccess();
      update((p) => {
        if (p.pointsBalance < item.price) return p;
        if (item.kind === "badge") {
          const bid = id as BadgeId;
          if (p.ownedBadges.includes(bid)) return p;
          return {
            ...p,
            pointsBalance: p.pointsBalance - item.price,
            ownedBadges: [...p.ownedBadges, bid],
          };
        }
        return {
          ...p,
          pointsBalance: p.pointsBalance - item.price,
          streakSavers: p.streakSavers + 1,
        };
      });
      return true;
    },
    equipBadge: (id) => {
      playPop();
      update((p) => ({
        ...p,
        equippedBadge: id && p.ownedBadges.includes(id) ? id : null,
      }));
    },
    useStreakSaver: () => {
      if (!streakBrokenToday || stateRef.current.streakSavers <= 0) {
        playError();
        return false;
      }
      playSuccess();
      update((p) => {
        const day = today();
        if (p.streakSavers <= 0 || p.streakSaverDates.includes(day)) return p;
        return {
          ...p,
          streakSavers: p.streakSavers - 1,
          streakSaverDates: [...p.streakSaverDates, day],
        };
      });
      return true;
    },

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
    isStreakSavedToday,
    cheatUsedThisMonth,
    streakBrokenToday,
    strictStreak: s.strictStreak,
    streakCountsToday,
    streakGoalHintsToday,
    fastToday: fastEntry ? { mode: fastEntry.mode, day: consecutiveFasts(t) } : null,
    fastRuleBrokenToday: !!fastEntry && consecutiveFasts(t) > MAX_CONSECUTIVE_FASTS,
    fastStreakBeforeToday: consecutiveFasts(shiftDateKey(t, -1)),
    streakPointsForToday,
    streakClaimedToday,
    canClaimStreakPoints,
    todayScoreValue,
    dailyScorePointsEntitled,
    dailyScoreClaimedToday,
    claimableDailyScorePoints,
  };

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp() {
  const ctx = useContext(AppCtx);
  if (!ctx) throw new Error("useApp must be used within AppStateProvider");
  return ctx;
}
