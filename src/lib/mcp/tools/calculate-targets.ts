import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";

const ACTIVITY_MULTIPLIERS = {
  Sedentary: 1.2,
  Light: 1.375,
  Moderate: 1.55,
  Active: 1.725,
  "Very Active": 1.9,
} as const;

export default defineTool({
  name: "calculate_daily_targets",
  title: "Calculate daily nutrition targets",
  description:
    "Calculate daily calorie and macro (protein/carbs/fat) targets from user stats using Mifflin-St Jeor BMR × activity multiplier, adjusted for goal. Same formula NutriNext uses in-app.",
  inputSchema: {
    age: z.number().int().min(5).max(120),
    gender: z.enum(["Male", "Female"]),
    heightCm: z.number().min(80).max(250),
    weightKg: z.number().min(20).max(300),
    activity: z.enum(["Sedentary", "Light", "Moderate", "Active", "Very Active"]),
    goal: z.enum(["Lose Weight", "Maintain", "Gain Weight"]),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: ({ age, gender, heightCm, weightKg, activity, goal }) => {
    const bmr =
      gender === "Male"
        ? 10 * weightKg + 6.25 * heightCm - 5 * age + 5
        : 10 * weightKg + 6.25 * heightCm - 5 * age - 161;
    const tdee = bmr * ACTIVITY_MULTIPLIERS[activity];
    const calories = Math.round(
      goal === "Lose Weight" ? tdee - 500 : goal === "Gain Weight" ? tdee + 500 : tdee,
    );
    const targets = {
      calories,
      protein: Math.round((calories * 0.25) / 4),
      carbs: Math.round((calories * 0.5) / 4),
      fat: Math.round((calories * 0.25) / 9),
      bmr: Math.round(bmr),
      tdee: Math.round(tdee),
    };
    return {
      content: [{ type: "text", text: JSON.stringify(targets, null, 2) }],
      structuredContent: targets,
    };
  },
});
