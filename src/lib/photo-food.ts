export type PhotoFoodIdentity = {
  name: string;
  serving: string;
  calories: number;
};

const normalize = (value: string) => value.trim().normalize("NFKC").replace(/\s+/g, " ").toLowerCase();

/** Stable identity for reusing an already-saved scanned food. */
export function photoFoodKey(food: PhotoFoodIdentity): string {
  return JSON.stringify([normalize(food.name), normalize(food.serving), Math.round(food.calories * 10) / 10]);
}

/**
 * Finds a food the user already saved that is the same as a scanned one: same name and portion,
 * and calories within about 10% (AI estimates vary a little from photo to photo).
 * This stops the food list from filling up with near-identical copies of the same dish.
 */
export function findSavedFood<T extends PhotoFoodIdentity>(saved: readonly T[], item: PhotoFoodIdentity): T | undefined {
  const key = photoFoodKey(item);
  const exact = saved.find((f) => photoFoodKey(f) === key);
  if (exact) return exact;
  const name = normalize(item.name);
  const serving = normalize(item.serving);
  const tolerance = Math.max(10, item.calories * 0.1);
  return saved.find((f) => normalize(f.name) === name && normalize(f.serving) === serving && Math.abs(f.calories - item.calories) <= tolerance);
}

/** Merges identical items from one photo (e.g. two rotis) into one entry with a quantity. */
export function groupScannedItems<T extends PhotoFoodIdentity>(items: readonly T[]): { item: T; quantity: number }[] {
  const groups = new Map<string, { item: T; quantity: number }>();
  for (const item of items) {
    const key = photoFoodKey(item);
    const g = groups.get(key);
    if (g) g.quantity += 1;
    else groups.set(key, { item, quantity: 1 });
  }
  return [...groups.values()];
}
