export type PhotoFoodIdentity = {
  name: string;
  serving: string;
  calories: number;
};

/** Stable identity for reusing an already-saved scanned food. */
export function photoFoodKey(food: PhotoFoodIdentity): string {
  const normalize = (value: string) => value.trim().normalize("NFKC").replace(/\s+/g, " ").toLowerCase();
  return JSON.stringify([normalize(food.name), normalize(food.serving), Math.round(food.calories * 10) / 10]);
}