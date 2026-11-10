import { describe, it, expect } from "vitest";
import { estimateCalorieTarget, maintenanceCalories, childEnergyModerate, minimumCalories, type EnergyProfile } from "../lib/energy.ts";

const person = (over: Partial<EnergyProfile>): EnergyProfile => ({
  gender: "Female", age: 30, height: 161, weight: 55, activityLevel: "Sedentary", goal: "Maintain Weight", ...over,
});

describe("calorie target", () => {
  it("adults: Mifflin-St Jeor x activity factor (unchanged)", () => {
    expect(Math.round(maintenanceCalories(person({})))).toBe(1494);
    expect(estimateCalorieTarget(person({ gender: "Male", height: 173, weight: 65, activityLevel: "Moderately Active" }))).toBe(2459);
  });

  it("adults losing weight get a 20% deficit, at most 500 kcal", () => {
    const maintain = estimateCalorieTarget(person({ weight: 70, height: 160, age: 35, activityLevel: "Lightly Active" }));
    const lose = estimateCalorieTarget(person({ weight: 70, height: 160, age: 35, activityLevel: "Lightly Active", goal: "Lose Weight" }));
    expect(maintain - lose).toBeLessThanOrEqual(500);
    expect(maintain - lose).toBeGreaterThanOrEqual(300);
  });

  it("never goes below the safety floor", () => {
    expect(estimateCalorieTarget(person({ weight: 40, height: 150, age: 60, goal: "Lose Weight" }))).toBeGreaterThanOrEqual(1200);
    expect(minimumCalories({ age: 30, gender: "Male" })).toBe(1500);
    expect(minimumCalories({ age: 10, gender: "Male" })).toBe(1000);
  });

  it("children and teens use the ICMR-NIN 2020 table", () => {
    expect(childEnergyModerate(8, "Female")).toBe(1690);
    expect(childEnergyModerate(14, "Male")).toBe(2750);
    expect(childEnergyModerate(14, "Female")).toBe(2330);
    expect(estimateCalorieTarget(person({ gender: "Male", age: 14, weight: 50, height: 160, activityLevel: "Moderately Active" }))).toBe(2750);
  });

  it("an 8-year-old no longer gets an adult-formula target (was about 1290)", () => {
    expect(estimateCalorieTarget(person({ age: 8, weight: 25, height: 125, activityLevel: "Moderately Active" }))).toBeGreaterThanOrEqual(1600);
  });

  it("under 18: never a deficit, a surplus is allowed", () => {
    const teen = { age: 15, gender: "Female" as const, weight: 60, height: 160, activityLevel: "Lightly Active" as const };
    const maintain = estimateCalorieTarget(person({ ...teen }));
    expect(estimateCalorieTarget(person({ ...teen, goal: "Lose Weight" }))).toBe(maintain);
    expect(estimateCalorieTarget(person({ ...teen, goal: "Gain Weight" }))).toBeGreaterThan(maintain);
  });

  it("activity level raises the target", () => {
    const low = estimateCalorieTarget(person({ age: 12, gender: "Male", activityLevel: "Sedentary" }));
    const high = estimateCalorieTarget(person({ age: 12, gender: "Male", activityLevel: "Very Active" }));
    expect(high).toBeGreaterThan(low);
  });
});
