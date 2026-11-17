// kg / lb conversions. Pure functions (no React) so they can be tested.

export type Units = "Metric" | "Imperial";

export const KG_PER_LB = 0.45359237;

const round1 = (n: number) => Math.round(n * 10) / 10;

export const kgToLb = (kg: number) => kg / KG_PER_LB;
export const lbToKg = (lb: number) => lb * KG_PER_LB;

export const weightLabel = (units: Units): "kg" | "lb" => (units === "Imperial" ? "lb" : "kg");

/** A weight in kg, as the number to show in the chosen units (one decimal). */
export function weightFromKg(kg: number, units: Units): number {
  return round1(units === "Imperial" ? kgToLb(kg) : kg);
}

/** What the person typed (in the chosen units) back to kg. */
export function weightToKg(value: number, units: Units): number {
  return units === "Imperial" ? lbToKg(value) : value;
}

/** "65 kg" or "143.3 lb". */
export function formatWeight(kg: number, units: Units): string {
  return `${weightFromKg(kg, units)} ${weightLabel(units)}`;
}
