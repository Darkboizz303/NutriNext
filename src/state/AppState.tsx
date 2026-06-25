import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { FOODS, type FoodItem } from "@/data/foods";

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
};

export type LoggedFood = {
  id: string;
  foodId: string;
  meal: MealType;
  date: string; // yyyy-mm-dd
  time: string; // HH:mm
  loggedAt: number;
};

type State = {
  user: UserProfile | null;
  logs: LoggedFood[];
  water: number;
  diet: Diet;
  calorieGoalOverride: number | null;
  darkMode: boolean;
  notifications: boolean;
  units: "Metric" | "Imperial";
  avatar: string | null;
  background: string | null;
  cheatDates: string[]; // yyyy-mm-dd marked as cheat days (1/month)
};

const KEY = "nutriwise.v1";

const defaultState: State = {
  user: null,
  logs: [],
  water: 0,
  diet: "Vegetarian",
  calorieGoalOverride: null,
  darkMode: false,
  notifications: true,
  units: "Metric",
  avatar: null,
  background: null,
  cheatDates: [],
};

function load(): State {
  if (typeof window === "undefined") return defaultState;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultState;
    return { ...defaultState, ...JSON.parse(raw) };
  } catch {
    return defaultState;
  }
}

type Ctx = State & {
  saveUser: (u: UserProfile) => void;
  resetUser: () => void;
  addLog: (foodId: string, meal: MealType) => void;
  removeLog: (id: string) => void;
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
  // derived
  calorieTarget: number;
  proteinTarget: number;
  carbsTarget: number;
  fatTarget: number;
  todayLogs: (LoggedFood & { food: FoodItem })[];
  totals: { calories: number; protein: number; carbs: number; fat: number };
  todayStr: string;
  streak: number;
  isCheatToday: boolean;
  cheatUsedThisMonth: boolean;
  streakBrokenToday: boolean;
};

const AppCtx = createContext<Ctx | null>(null);

function today() {
  return new Date().toISOString().slice(0, 10);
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
    localStorage.setItem(KEY, JSON.stringify(s));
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
    let target = tdee;
    if (u.goal === "Lose Weight") target = tdee - delta;
    else if (u.goal === "Gain Weight") target = tdee + delta;
    // Medical safety floor: never recommend below 1500 kcal (men) / 1200 kcal (women).
    const floor = u.gender === "Male" ? 1500 : 1200;
    return Math.max(floor, Math.round(target));
  }, [s.user, s.calorieGoalOverride]);


  const proteinTarget = Math.round((calorieTarget * 0.25) / 4);
  const carbsTarget = Math.round((calorieTarget * 0.5) / 4);
  const fatTarget = Math.round((calorieTarget * 0.25) / 9);

  const t = today();
  const todayLogs = useMemo(() => {
    return s.logs
      .filter((l) => l.date === t)
      .map((l) => ({ ...l, food: FOODS.find((f) => f.id === l.foodId)! }))
      .filter((l) => l.food);
  }, [s.logs, t]);

  const totals = useMemo(() => {
    return todayLogs.reduce(
      (acc, l) => ({
        calories: acc.calories + l.food.calories,
        protein: acc.protein + l.food.protein,
        carbs: acc.carbs + l.food.carbs,
        fat: acc.fat + l.food.fat,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 },
    );
  }, [todayLogs]);

  // Aggregate totals per day across all logs (for streak evaluation)
  const dailyTotals = useMemo(() => {
    const map = new Map<string, { calories: number; protein: number; carbs: number; fat: number }>();
    for (const l of s.logs) {
      const food = FOODS.find((f) => f.id === l.foodId);
      if (!food) continue;
      const cur = map.get(l.date) ?? { calories: 0, protein: 0, carbs: 0, fat: 0 };
      cur.calories += food.calories;
      cur.protein += food.protein;
      cur.carbs += food.carbs;
      cur.fat += food.fat;
      map.set(l.date, cur);
    }
    return map;
  }, [s.logs]);

  // A day is "broken" when limits exceeded (and not a cheat day)
  const isBroken = (date: string) => {
    if (s.cheatDates.includes(date)) return false;
    const tot = dailyTotals.get(date);
    if (!tot) return false;
    return (
      tot.calories > calorieTarget + 200 ||
      tot.carbs > carbsTarget + 150 ||
      tot.fat > fatTarget + 50
    );
    // Note: protein overage never breaks the streak.
  };

  const streakBrokenToday = isBroken(t);
  const isCheatToday = s.cheatDates.includes(t);
  const monthPrefix = t.slice(0, 7);
  const cheatUsedThisMonth = s.cheatDates.some((d) => d.startsWith(monthPrefix));

  // Walk backwards from today counting consecutive successful days.
  const streak = useMemo(() => {
    let count = 0;
    const d = new Date(t);
    // If today already broken, streak is 0.
    if (streakBrokenToday) return 0;
    // Count today only if user logged something or marked cheat.
    if (dailyTotals.has(t) || s.cheatDates.includes(t)) count++;
    // Step back day by day.
    for (let i = 1; i < 400; i++) {
      d.setDate(d.getDate() - 1);
      const key = d.toISOString().slice(0, 10);
      if (s.cheatDates.includes(key)) { count++; continue; }
      if (!dailyTotals.has(key)) break; // gap
      if (isBroken(key)) break;
      count++;
    }
    return count;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dailyTotals, s.cheatDates, t, calorieTarget, carbsTarget, fatTarget]);

  const value: Ctx = {
    ...s,
    saveUser: (user) => update({ user }),
    resetUser: () => update({ user: null, logs: [], water: 0, cheatDates: [] }),
    addLog: (foodId, meal) => {
      const now = new Date();
      const log: LoggedFood = {
        id: crypto.randomUUID(),
        foodId,
        meal,
        date: t,
        time: now.toTimeString().slice(0, 5),
        loggedAt: now.getTime(),
      };
      update((p) => ({ ...p, logs: [...p.logs, log] }));
    },
    removeLog: (id) => update((p) => ({ ...p, logs: p.logs.filter((l) => l.id !== id) })),
    addWater: () => update((p) => ({ ...p, water: p.water + 1 })),
    setDiet: (diet) => update({ diet }),
    setCalorieGoal: (n) => update({ calorieGoalOverride: n }),
    toggleDark: () => update((p) => ({ ...p, darkMode: !p.darkMode })),
    toggleNotifications: () => update((p) => ({ ...p, notifications: !p.notifications })),
    setUnits: (units) => update({ units }),
    setAvatar: (avatar) => update({ avatar }),
    setBackground: (background) => update({ background }),
    updateUser: (patch) => update((p) => ({ ...p, user: p.user ? { ...p.user, ...patch } : p.user })),
    useCheatDay: () =>
      update((p) => {
        const today_ = today();
        const mp = today_.slice(0, 7);
        if (p.cheatDates.some((d) => d.startsWith(mp))) return p; // already used this month
        return { ...p, cheatDates: [...p.cheatDates, today_] };
      }),
    calorieTarget,
    proteinTarget,
    carbsTarget,
    fatTarget,
    todayLogs,
    totals,
    todayStr: t,
    streak,
    isCheatToday,
    cheatUsedThisMonth,
    streakBrokenToday,
  };

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp() {
  const ctx = useContext(AppCtx);
  if (!ctx) throw new Error("useApp must be used within AppStateProvider");
  return ctx;
}
