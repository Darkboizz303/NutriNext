// Suggests a sensible goal from age, height and weight. Pure functions (no React), so they can be tested.
//
// Uses the Asian BMI cut-offs recommended for Indians (WHO expert consultation 2004, Indian consensus 2009):
//   below 18.5 = underweight, 18.5 to 22.9 = healthy range, 23 and above = overweight.
// BMI is only a guide: it can't tell muscle from fat.

export type SuggestedGoal = "Maintain Weight" | "Lose Weight" | "Gain Weight";

export type GoalSuggestion = {
  goal: SuggestedGoal;
  bmi: number;
  category: "Underweight" | "Healthy range" | "Overweight" | "Still growing";
  message: string;
};

export const BMI_UNDERWEIGHT = 18.5;
export const BMI_OVERWEIGHT = 23;

export function bmiOf(heightCm: number, weightKg: number): number {
  return Math.round((weightKg / Math.pow(heightCm / 100, 2)) * 10) / 10;
}

/** Returns null until age, height and weight are all sensible numbers. */
export function suggestGoal(input: { age: number; heightCm: number; weightKg: number }): GoalSuggestion | null {
  const { age, heightCm, weightKg } = input;
  if (!Number.isFinite(age) || age < 5 || age > 120) return null;
  if (!Number.isFinite(heightCm) || heightCm < 80 || heightCm > 250) return null;
  if (!Number.isFinite(weightKg) || weightKg < 20 || weightKg > 300) return null;

  const bmi = bmiOf(heightCm, weightKg);

  if (age < 18) {
    return {
      goal: "Maintain Weight",
      bmi,
      category: "Still growing",
      message:
        "You are still growing, and adult BMI numbers don't apply to you. Staying at your current weight while you grow is the safe choice. A doctor can tell you if you should change it.",
    };
  }
  if (bmi < BMI_UNDERWEIGHT) {
    return {
      goal: "Gain Weight",
      bmi,
      category: "Underweight",
      message: `Your BMI is ${bmi}, which is below the healthy range (18.5 to 22.9). Gaining some weight is suggested.`,
    };
  }
  if (bmi < BMI_OVERWEIGHT) {
    return {
      goal: "Maintain Weight",
      bmi,
      category: "Healthy range",
      message: `Your BMI is ${bmi}, which is in the healthy range (18.5 to 22.9). Maintaining your weight is suggested.`,
    };
  }
  return {
    goal: "Lose Weight",
    bmi,
    category: "Overweight",
    message: `Your BMI is ${bmi}, which is above the healthy range for Indians (18.5 to 22.9). Losing some weight is suggested.`,
  };
}
