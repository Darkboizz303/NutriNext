import type { MealType } from "@/state/AppState";

// Curated meal-typical picks by meal (ids from foods.ts).
export const MEAL_TYPICAL: Record<MealType, string[]> = {
  Breakfast: ["poha", "upma", "idli", "plain-dosa", "masala-dosa", "oats", "besan-chilla", "boiled-egg", "scrambled-eggs", "masala-chai", "filter-coffee", "milk-toned", "banana", "apple"],
  Lunch: ["chapati-half", "chapati", "chapati-2", "chapati-3", "phulka", "tandoori-roti", "rice", "toor-dal", "moong-dal", "mixed-veg-sabzi", "palak-sabzi", "curd", "veg-pulao", "rajma", "chole-masala", "chicken-curry", "fish-curry"],
  Evening: ["masala-chai", "green-tea", "filter-coffee", "bhutta", "poha-chivda", "corn-chivda", "roasted-chana", "khakhra", "dhokla", "sev", "makhana-roasted", "peanuts-roasted", "banana"],
  Dinner: ["chapati-half", "chapati", "chapati-2", "chapati-3", "phulka", "tandoori-roti", "mixed-veg-sabzi", "moong-dal", "khichdi", "paneer-bhurji", "grilled-chicken-breast", "tandoori-chicken", "grilled-salmon", "curd"],
};

