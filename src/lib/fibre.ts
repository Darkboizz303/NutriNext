// There is no fibre column in the food list, so fibre is ESTIMATED from the carbs.
// Whole grains, pulses, vegetables, fruit and nuts carry far more fibre per gram of carbs than rice, maida or sweets.

const HIGH_FIBRE =
  /dal|rajma|chana|chole|moong|masoor|urad|lobia|peas|sprout|oats|ragi|nachni|bajra|jowar|bhakri|chapati|phulka|thepla|khakhra|sabzi|palak|methi|bhindi|gobi|beans|salad|fruit|apple|guava|orange|papaya|pear|banana|pomegranate|kiwi|strawberry|corn|sattu|almond|walnut|peanut|soy|sambar|khichdi|dalia|besan|makhana|bhutta/i;

export function estimateFibre(foodName: string, carbs: number): number {
  return Math.max(0, carbs) * (HIGH_FIBRE.test(foodName) ? 0.15 : 0.03);
}
