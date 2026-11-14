import { describe, it, expect } from "vitest";
import { suggestGoal, bmiOf } from "../lib/goal-suggestion.ts";

const adult = (heightCm: number, weightKg: number) => suggestGoal({ age: 30, heightCm, weightKg });

describe("goal suggestion from height and weight", () => {
  it("calculates BMI", () => {
    expect(bmiOf(170, 65)).toBe(22.5);
    expect(bmiOf(160, 40)).toBe(15.6);
  });

  it("underweight adults: gain weight", () => {
    const s = adult(170, 50)!; // BMI 17.3
    expect(s.goal).toBe("Gain Weight");
    expect(s.category).toBe("Underweight");
  });

  it("healthy-range adults: maintain", () => {
    expect(adult(170, 65)!.goal).toBe("Maintain Weight"); // 22.5
    expect(adult(170, 53.5)!.goal).toBe("Maintain Weight"); // 18.5
  });

  it("overweight adults: lose weight (Indian cut-off is BMI 23)", () => {
    expect(adult(170, 70)!.goal).toBe("Lose Weight"); // 24.2
    expect(adult(170, 90)!.goal).toBe("Lose Weight");
  });

  it("the cut-offs sit at BMI 18.5 and 23", () => {
    expect(adult(170, 52)!.goal).toBe("Gain Weight"); // 18.0
    expect(adult(170, 53.5)!.goal).toBe("Maintain Weight"); // 18.5
    expect(adult(170, 66.2)!.goal).toBe("Maintain Weight"); // 22.9
    expect(adult(170, 66.5)!.goal).toBe("Lose Weight"); // 23.0
  });

  it("under 18: always maintain, with a note about growing", () => {
    const s = suggestGoal({ age: 14, heightCm: 160, weightKg: 35 })!;
    expect(s.goal).toBe("Maintain Weight");
    expect(s.category).toBe("Still growing");
  });

  it("gives nothing until the numbers make sense", () => {
    expect(suggestGoal({ age: NaN, heightCm: 170, weightKg: 65 })).toBe(null);
    expect(suggestGoal({ age: 30, heightCm: NaN, weightKg: 65 })).toBe(null);
    expect(suggestGoal({ age: 30, heightCm: 170, weightKg: 5 })).toBe(null);
    expect(suggestGoal({ age: 30, heightCm: 20, weightKg: 65 })).toBe(null);
  });

  it("the message mentions the BMI", () => {
    expect(adult(170, 50)!.message.includes("17.3")).toBe(true);
  });
});
