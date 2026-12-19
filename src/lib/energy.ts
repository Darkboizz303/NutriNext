// Daily calorie target. Pure functions (no React) so they can be tested.

export type EnergyProfile = {
  gender: "Male" | "Female";
  age: number;
  height: number; // cm
  weight: number; // kg
  activityLevel: "Sedentary" | "Lightly Active" | "Moderately Active" | "Very Active" | "Extra Active";
  goal: "Maintain Weight" | "Lose Weight" | "Gain Weight";
};

const ADULT_MULT: Record<EnergyProfile["activityLevel"], number> = {
  Sedentary: 1.2,
  "Lightly Active": 1.375,
  "Moderately Active": 1.55,
  "Very Active": 1.725,
  "Extra Active": 1.9,
};

/**
 * Energy needs of children and teenagers (ICMR-NIN 2020, kcal/day for MODERATE activity).
 * The adult Mifflin-St Jeor formula was built for adults and gives far too little for growing bodies.
 */
export function childEnergyModerate(age: number, gender: "Male" | "Female"): number {
  const male = gender === "Male";
  if (age <= 6) return 1350;
  if (age <= 9) return 1690;
  if (age <= 12) return male ? 2190 : 1970;
  if (age <= 15) return male ? 2750 : 2330;
  return male ? 3020 : 2440; // 16-17
}

// Same sedentary / moderate / heavy proportions ICMR-NIN uses for adults (2110 : 2710 : 3470).
const CHILD_ACTIVITY: Record<EnergyProfile["activityLevel"], number> = {
  Sedentary: 0.78,
  "Lightly Active": 0.89,
  "Moderately Active": 1,
  "Very Active": 1.14,
  "Extra Active": 1.28,
};

/** Estimated maintenance calories (what the person burns in a day). */
export function maintenanceCalories(u: EnergyProfile): number {
  if (u.age < 18) return childEnergyModerate(u.age, u.gender) * CHILD_ACTIVITY[u.activityLevel];
  // Mifflin-St Jeor BMR x activity factor
  const bmr =
    u.gender === "Male"
      ? 10 * u.weight + 6.25 * u.height - 5 * u.age + 5
      : 10 * u.weight + 6.25 * u.height - 5 * u.age - 161;
  return bmr * ADULT_MULT[u.activityLevel];
}

/** The calorie goal shown in the app. */
export function estimateCalorieTarget(u: EnergyProfile): number {
  const tdee = maintenanceCalories(u);
  // Safe deficit/surplus: ~20% of maintenance, at most 500 kcal/day (about 0.45 kg a week).
  const delta = Math.min(500, Math.round(tdee * 0.2));
  // No calorie deficit for anyone under 18 or who is already underweight (BMI < 18.5).
  const bmiNow = u.height > 0 ? u.weight / Math.pow(u.height / 100, 2) : 22;
  const noDeficit = u.age < 18 || bmiNow < 18.5;
  let target = tdee;
  if (u.goal === "Lose Weight" && !noDeficit) target = tdee - delta;
  else if (u.goal === "Gain Weight") target = tdee + delta;
  return Math.max(minimumCalories(u), Math.round(target));
}

/** Lowest calorie goal we will ever show. */
export function minimumCalories(u: Pick<EnergyProfile, "age" | "gender">): number {
  // Teens get a higher floor than the old 1000: growing bodies should never be
  // pushed toward a very low intake, even if a future edit adds a teen deficit.
  if (u.age < 18) return 1200;
  return u.gender === "Male" ? 1500 : 1200;
}
