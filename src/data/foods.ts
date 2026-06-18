export type FoodItem = {
  id: string;
  name: string;
  serving: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  tag?: string;
  emoji?: string;
};

export const FOODS: FoodItem[] = [
  { id: "oats", name: "Oats Porridge", serving: "1 bowl", calories: 250, protein: 8, carbs: 37, fat: 6, emoji: "🥣" },
  { id: "chapati", name: "Chapati", serving: "1 medium", calories: 120, protein: 3.5, carbs: 22, fat: 2, emoji: "🫓" },
  { id: "chapati2", name: "2 Chapati", serving: "2 medium", calories: 240, protein: 6, carbs: 40, fat: 4, emoji: "🫓" },
  { id: "dal-tadka", name: "Dal Tadka", serving: "1 bowl", calories: 180, protein: 10, carbs: 18, fat: 6, emoji: "🍲" },
  { id: "moong-dal", name: "Moong Dal", serving: "1 bowl", calories: 170, protein: 10, carbs: 24, fat: 2, tag: "Rich in Iron", emoji: "🍛" },
  { id: "veg-salad", name: "Veg Salad", serving: "1 bowl", calories: 120, protein: 3, carbs: 15, fat: 5, emoji: "🥗" },
  { id: "curd", name: "Curd", serving: "1 bowl", calories: 100, protein: 5, carbs: 7, fat: 4, tag: "Good for Gut", emoji: "🥛" },
  { id: "paneer-bhurji", name: "Paneer Bhurji", serving: "1 bowl", calories: 220, protein: 15, carbs: 8, fat: 14, tag: "High Protein", emoji: "🧀" },
  { id: "paneer-bhujia", name: "Paneer Bhujia", serving: "1 bowl", calories: 240, protein: 16, carbs: 6, fat: 16, tag: "High Protein", emoji: "🧀" },
  { id: "aloo-sabzi", name: "Aloo Sabzi", serving: "1 bowl", calories: 150, protein: 3, carbs: 25, fat: 5, emoji: "🥔" },
  { id: "bhindi", name: "Bhindi Sabzi", serving: "1 bowl", calories: 90, protein: 2, carbs: 10, fat: 4, emoji: "🥒" },
  { id: "palak-sabzi", name: "Palak Sabzi", serving: "1 bowl", calories: 110, protein: 4, carbs: 9, fat: 6, tag: "Iron Rich", emoji: "🥬" },
  { id: "rice", name: "Plain Rice", serving: "1 bowl", calories: 200, protein: 4, carbs: 45, fat: 0.5, emoji: "🍚" },
  { id: "dosa", name: "Masala Dosa", serving: "1 dosa", calories: 320, protein: 7, carbs: 45, fat: 12, emoji: "🥞" },
  { id: "guava", name: "Guava", serving: "1 medium", calories: 68, protein: 2.6, carbs: 14, fat: 1, tag: "High Vitamin C", emoji: "🍈" },
  { id: "banana", name: "Banana", serving: "1 medium", calories: 105, protein: 1.3, carbs: 27, fat: 0.4, emoji: "🍌" },
  { id: "apple", name: "Apple", serving: "1 medium", calories: 95, protein: 0.5, carbs: 25, fat: 0.3, emoji: "🍎" },
  { id: "egg", name: "Boiled Egg", serving: "1 large", calories: 78, protein: 6, carbs: 0.6, fat: 5, emoji: "🥚" },
  { id: "milk", name: "Milk", serving: "1 glass", calories: 150, protein: 8, carbs: 12, fat: 8, emoji: "🥛" },
  { id: "poha", name: "Poha", serving: "1 plate", calories: 270, protein: 6, carbs: 50, fat: 5, emoji: "🍛" },
  { id: "idli", name: "Idli", serving: "2 pieces", calories: 130, protein: 4, carbs: 26, fat: 1, emoji: "⚪" },
  { id: "upma", name: "Upma", serving: "1 plate", calories: 250, protein: 6, carbs: 40, fat: 7, emoji: "🍚" },
  { id: "rajma", name: "Rajma", serving: "1 bowl", calories: 210, protein: 13, carbs: 30, fat: 4, emoji: "🫘" },
  { id: "chole", name: "Chole", serving: "1 bowl", calories: 250, protein: 12, carbs: 32, fat: 8, emoji: "🫛" },
  { id: "paratha", name: "Aloo Paratha", serving: "1 piece", calories: 210, protein: 5, carbs: 30, fat: 8, emoji: "🫓" },
];

export const RECOMMENDED_IDS = ["paneer-bhujia", "moong-dal", "curd", "palak-sabzi", "guava"];
