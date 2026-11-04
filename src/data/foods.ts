export type FoodCategory = "veg" | "egg" | "nonveg";

export type FoodItem = {
  id: string;
  name: string;
  serving: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  category: FoodCategory;
  tag?: string;
  emoji?: string;
};

// ---- Vegetarian foods (from uploaded PDF + originals) ----
const VEG: FoodItem[] = [
  // Sabzis
  { id: "aloo-sabzi", name: "Aloo Sabzi", serving: "1 bowl", calories: 150, protein: 3, carbs: 25, fat: 5, category: "veg", emoji: "🥔" },
  { id: "bhindi-sabzi", name: "Bhindi Sabzi", serving: "1 bowl", calories: 90, protein: 2, carbs: 10, fat: 4, category: "veg", emoji: "🥒" },
  { id: "baingan-sabzi", name: "Baingan Sabzi", serving: "1 bowl", calories: 80, protein: 1.5, carbs: 10, fat: 3.5, category: "veg", emoji: "🍆" },
  { id: "baingan-bharta", name: "Baingan Bharta", serving: "1 bowl", calories: 120, protein: 3, carbs: 14, fat: 5, category: "veg", emoji: "🍆" },
  { id: "palak-sabzi", name: "Palak Sabzi", serving: "1 bowl", calories: 70, protein: 3, carbs: 8, fat: 2.5, category: "veg", tag: "Iron Rich", emoji: "🥬" },
  { id: "methi-sabzi", name: "Methi Sabzi", serving: "1 bowl", calories: 80, protein: 3.5, carbs: 9, fat: 3, category: "veg", emoji: "🌿" },
  { id: "gobi-sabzi", name: "Gobi Sabzi", serving: "1 bowl", calories: 85, protein: 3, carbs: 10, fat: 3.5, category: "veg", emoji: "🥦" },
  { id: "cabbage-sabzi", name: "Cabbage Sabzi", serving: "1 bowl", calories: 65, protein: 2, carbs: 8, fat: 2.5, category: "veg", emoji: "🥬" },
  { id: "beans-sabzi", name: "Beans Sabzi", serving: "1 bowl", calories: 75, protein: 2.5, carbs: 10, fat: 2.5, category: "veg", emoji: "🫛" },
  { id: "lauki-sabzi", name: "Lauki Sabzi", serving: "1 bowl", calories: 60, protein: 1.5, carbs: 7, fat: 2, category: "veg", emoji: "🥒" },
  { id: "tori-sabzi", name: "Tori Sabzi", serving: "1 bowl", calories: 65, protein: 1.5, carbs: 8, fat: 2, category: "veg", emoji: "🥒" },
  { id: "karela-sabzi", name: "Karela Sabzi", serving: "1 bowl", calories: 70, protein: 2, carbs: 8, fat: 2.5, category: "veg", emoji: "🥒" },
  { id: "kaddu-sabzi", name: "Kaddu Sabzi", serving: "1 bowl", calories: 80, protein: 1.5, carbs: 14, fat: 2, category: "veg", emoji: "🎃" },
  { id: "gawar-sabzi", name: "Gawar Sabzi", serving: "1 bowl", calories: 85, protein: 3, carbs: 10, fat: 2.5, category: "veg", emoji: "🫛" },
  { id: "tindora-sabzi", name: "Tindora Sabzi", serving: "1 bowl", calories: 75, protein: 2, carbs: 9, fat: 2.5, category: "veg", emoji: "🥒" },
  { id: "parwal-sabzi", name: "Parwal Sabzi", serving: "1 bowl", calories: 80, protein: 2, carbs: 10, fat: 2.5, category: "veg", emoji: "🥒" },
  { id: "beetroot-sabzi", name: "Beetroot Sabzi", serving: "1 bowl", calories: 90, protein: 2, carbs: 15, fat: 2, category: "veg", emoji: "🥗" },
  { id: "carrot-peas-sabzi", name: "Carrot-Peas Sabzi", serving: "1 bowl", calories: 110, protein: 4, carbs: 16, fat: 3, category: "veg", emoji: "🥕" },
  { id: "mixed-veg-sabzi", name: "Mixed Vegetable Sabzi", serving: "1 bowl", calories: 120, protein: 4, carbs: 15, fat: 4, category: "veg", emoji: "🥗" },
  { id: "drumstick-sabzi", name: "Drumstick Sabzi", serving: "1 bowl", calories: 85, protein: 3, carbs: 12, fat: 2.5, category: "veg", emoji: "🌱" },

  // Dals & legumes
  { id: "toor-dal", name: "Toor Dal", serving: "1 bowl", calories: 180, protein: 9, carbs: 28, fat: 3, category: "veg", emoji: "🍲" },
  { id: "moong-dal", name: "Moong Dal", serving: "1 bowl", calories: 170, protein: 10, carbs: 24, fat: 2, category: "veg", tag: "Rich in Iron", emoji: "🍛" },
  { id: "masoor-dal", name: "Masoor Dal", serving: "1 bowl", calories: 180, protein: 11, carbs: 25, fat: 2, category: "veg", emoji: "🍲" },
  { id: "chana-dal", name: "Chana Dal", serving: "1 bowl", calories: 210, protein: 11, carbs: 30, fat: 4, category: "veg", emoji: "🍲" },
  { id: "urad-dal", name: "Urad Dal", serving: "1 bowl", calories: 190, protein: 12, carbs: 26, fat: 3, category: "veg", emoji: "🍲" },
  { id: "whole-green-moong", name: "Whole Green Moong", serving: "1 bowl", calories: 200, protein: 13, carbs: 30, fat: 2, category: "veg", emoji: "🫘" },
  { id: "whole-masoor", name: "Whole Masoor", serving: "1 bowl", calories: 210, protein: 13, carbs: 31, fat: 2, category: "veg", emoji: "🫘" },
  { id: "rajma", name: "Rajma", serving: "1 bowl", calories: 220, protein: 13, carbs: 35, fat: 1, category: "veg", emoji: "🫘" },
  { id: "kala-chana", name: "Kala Chana", serving: "1 bowl", calories: 220, protein: 12, carbs: 34, fat: 2, category: "veg", emoji: "🫘" },
  { id: "kabuli-chana", name: "Kabuli Chana", serving: "1 bowl", calories: 240, protein: 12, carbs: 38, fat: 4, category: "veg", emoji: "🫘" },
  { id: "white-peas", name: "White Peas (Safed Vatana)", serving: "1 bowl", calories: 210, protein: 11, carbs: 33, fat: 2, category: "veg", emoji: "🫛" },
  { id: "green-peas-curry", name: "Green Peas Curry", serving: "1 bowl", calories: 160, protein: 8, carbs: 24, fat: 3, category: "veg", emoji: "🫛" },
  { id: "soy-chunks-curry", name: "Soy Chunks Curry", serving: "1 bowl", calories: 220, protein: 24, carbs: 15, fat: 6, category: "veg", tag: "High Protein", emoji: "🥘" },
  { id: "sprouted-moong", name: "Sprouted Moong", serving: "1 bowl", calories: 120, protein: 8, carbs: 18, fat: 1, category: "veg", emoji: "🌱" },
  { id: "sprouted-chana", name: "Sprouted Chana", serving: "1 bowl", calories: 140, protein: 9, carbs: 22, fat: 1.5, category: "veg", emoji: "🌱" },
  { id: "mixed-dal", name: "Mixed Dal", serving: "1 bowl", calories: 190, protein: 11, carbs: 27, fat: 3, category: "veg", emoji: "🍲" },
  { id: "dal-makhani", name: "Dal Makhani", serving: "1 bowl", calories: 260, protein: 11, carbs: 28, fat: 11, category: "veg", emoji: "🍲" },
  { id: "pithla", name: "Pithla (Besan Curry)", serving: "1 bowl", calories: 180, protein: 8, carbs: 18, fat: 8, category: "veg", emoji: "🥣" },
  { id: "besan-chilla", name: "Besan Chilla", serving: "2 small", calories: 220, protein: 10, carbs: 22, fat: 9, category: "veg", emoji: "🥞" },
  { id: "sattu-drink", name: "Sattu Drink", serving: "1 glass", calories: 160, protein: 8, carbs: 22, fat: 3, category: "veg", emoji: "🥤" },

  // Dairy
  { id: "milk-toned", name: "Milk (Toned)", serving: "1 glass (250ml)", calories: 150, protein: 8, carbs: 12, fat: 8, category: "veg", emoji: "🥛" },
  { id: "milk-full", name: "Full Cream Milk", serving: "1 glass (250ml)", calories: 220, protein: 8, carbs: 12, fat: 15, category: "veg", emoji: "🥛" },
  { id: "curd", name: "Curd (Dahi)", serving: "1 bowl (150g)", calories: 90, protein: 5, carbs: 6, fat: 4, category: "veg", tag: "Good for Gut", emoji: "🥛" },
  { id: "greek-yogurt", name: "Greek Yogurt", serving: "1 bowl (150g)", calories: 120, protein: 12, carbs: 6, fat: 4, category: "veg", tag: "High Protein", emoji: "🥣" },
  { id: "buttermilk", name: "Buttermilk (Chaas)", serving: "1 glass (250ml)", calories: 60, protein: 3, carbs: 5, fat: 2, category: "veg", emoji: "🥛" },
  { id: "lassi-sweet", name: "Lassi (Sweet)", serving: "1 glass (250ml)", calories: 180, protein: 6, carbs: 25, fat: 5, category: "veg", emoji: "🥤" },
  { id: "paneer", name: "Paneer", serving: "100g", calories: 265, protein: 18, carbs: 3, fat: 20, category: "veg", tag: "High Protein", emoji: "🧀" },
  { id: "paneer-bhurji", name: "Paneer Bhurji", serving: "1 bowl", calories: 220, protein: 15, carbs: 8, fat: 14, category: "veg", tag: "High Protein", emoji: "🧀" },
  { id: "palak-paneer", name: "Palak Paneer", serving: "1 bowl", calories: 230, protein: 12, carbs: 10, fat: 15, category: "veg", emoji: "🧀" },
  { id: "shahi-paneer", name: "Shahi Paneer", serving: "1 bowl", calories: 320, protein: 11, carbs: 12, fat: 25, category: "veg", emoji: "🧀" },
  { id: "kadai-paneer", name: "Kadai Paneer", serving: "1 bowl", calories: 260, protein: 13, carbs: 12, fat: 17, category: "veg", emoji: "🧀" },
  { id: "matar-paneer", name: "Matar Paneer", serving: "1 bowl", calories: 270, protein: 12, carbs: 18, fat: 16, category: "veg", emoji: "🧀" },
  { id: "paneer-butter-masala", name: "Paneer Butter Masala", serving: "1 bowl", calories: 340, protein: 11, carbs: 14, fat: 27, category: "veg", emoji: "🧀" },
  { id: "cheese", name: "Cheese (Processed)", serving: "2 slices (40g)", calories: 160, protein: 10, carbs: 2, fat: 13, category: "veg", emoji: "🧀" },
  { id: "butter", name: "Butter", serving: "1 tbsp (14g)", calories: 100, protein: 0.1, carbs: 0, fat: 11, category: "veg", emoji: "🧈" },
  { id: "ghee", name: "Ghee", serving: "1 tbsp (14g)", calories: 125, protein: 0, carbs: 0, fat: 14, category: "veg", emoji: "🫙" },

  // Curries
  { id: "shev-bhaji", name: "Shev Bhaji", serving: "1 bowl", calories: 280, protein: 8, carbs: 22, fat: 18, category: "veg", emoji: "🥘" },
  { id: "aloo-matar", name: "Aloo Matar", serving: "1 bowl", calories: 180, protein: 5, carbs: 28, fat: 5, category: "veg", emoji: "🥔" },
  { id: "aloo-gobi", name: "Aloo Gobi", serving: "1 bowl", calories: 160, protein: 4, carbs: 22, fat: 6, category: "veg", emoji: "🥔" },
  { id: "dum-aloo", name: "Dum Aloo", serving: "1 bowl", calories: 240, protein: 4, carbs: 28, fat: 12, category: "veg", emoji: "🥔" },
  { id: "chole-masala", name: "Chole Masala", serving: "1 bowl", calories: 240, protein: 12, carbs: 38, fat: 4, category: "veg", emoji: "🫘" },
  { id: "rajma-masala", name: "Rajma Masala", serving: "1 bowl", calories: 220, protein: 13, carbs: 35, fat: 1, category: "veg", emoji: "🫘" },
  { id: "mix-veg-curry", name: "Mix Veg Curry", serving: "1 bowl", calories: 180, protein: 5, carbs: 18, fat: 8, category: "veg", emoji: "🥘" },
  { id: "navratan-korma", name: "Navratan Korma", serving: "1 bowl", calories: 280, protein: 7, carbs: 24, fat: 16, category: "veg", emoji: "🥘" },
  { id: "malai-kofta", name: "Malai Kofta", serving: "1 bowl", calories: 350, protein: 8, carbs: 22, fat: 24, category: "veg", emoji: "🥘" },
  { id: "veg-kolhapuri", name: "Veg Kolhapuri", serving: "1 bowl", calories: 220, protein: 6, carbs: 18, fat: 12, category: "veg", emoji: "🥘" },
  { id: "veg-handi", name: "Veg Handi", serving: "1 bowl", calories: 210, protein: 6, carbs: 17, fat: 11, category: "veg", emoji: "🥘" },
  { id: "mushroom-masala", name: "Mushroom Masala", serving: "1 bowl", calories: 170, protein: 7, carbs: 10, fat: 9, category: "veg", emoji: "🍄" },
  { id: "corn-palak", name: "Corn Palak", serving: "1 bowl", calories: 190, protein: 6, carbs: 18, fat: 8, category: "veg", emoji: "🌽" },
  { id: "mutter-mushroom", name: "Mutter Mushroom", serving: "1 bowl", calories: 180, protein: 8, carbs: 16, fat: 8, category: "veg", emoji: "🍄" },

  // Snacks / street food
  { id: "samosa", name: "Samosa", serving: "1 piece", calories: 260, protein: 4, carbs: 30, fat: 14, category: "veg", emoji: "🥟" },
  { id: "kachori", name: "Kachori", serving: "1 piece", calories: 280, protein: 5, carbs: 28, fat: 16, category: "veg", emoji: "🥟" },
  { id: "vada-pav", name: "Vada Pav", serving: "1 piece", calories: 290, protein: 7, carbs: 38, fat: 12, category: "veg", emoji: "🍔" },
  { id: "pav-bhaji", name: "Pav Bhaji", serving: "1 plate", calories: 400, protein: 9, carbs: 45, fat: 18, category: "veg", emoji: "🍛" },
  { id: "misal-pav", name: "Misal Pav", serving: "1 plate", calories: 350, protein: 12, carbs: 42, fat: 14, category: "veg", emoji: "🥣" },
  { id: "pani-puri", name: "Pani Puri", serving: "6 puris", calories: 220, protein: 4, carbs: 40, fat: 5, category: "veg", emoji: "🥟" },
  { id: "bhel-puri", name: "Bhel Puri", serving: "1 plate", calories: 180, protein: 4, carbs: 32, fat: 4, category: "veg", emoji: "🥗" },
  { id: "sev-puri", name: "Sev Puri", serving: "1 plate", calories: 280, protein: 5, carbs: 35, fat: 12, category: "veg", emoji: "🥗" },
  { id: "dahi-puri", name: "Dahi Puri", serving: "1 plate", calories: 250, protein: 6, carbs: 30, fat: 10, category: "veg", emoji: "🥗" },
  { id: "ragda-pattice", name: "Ragda Pattice", serving: "1 plate", calories: 320, protein: 8, carbs: 45, fat: 10, category: "veg", emoji: "🥘" },
  { id: "aloo-tikki", name: "Aloo Tikki", serving: "2 pieces", calories: 280, protein: 5, carbs: 35, fat: 12, category: "veg", emoji: "🥔" },
  { id: "bread-pakora", name: "Bread Pakora", serving: "1 piece", calories: 300, protein: 6, carbs: 32, fat: 16, category: "veg", emoji: "🍞" },
  { id: "mirchi-bhaji", name: "Mirchi Bhaji", serving: "2 pieces", calories: 250, protein: 4, carbs: 24, fat: 14, category: "veg", emoji: "🌶️" },
  { id: "onion-bhaji", name: "Onion Bhaji", serving: "1 plate", calories: 320, protein: 6, carbs: 28, fat: 20, category: "veg", emoji: "🧅" },
  { id: "batata-vada", name: "Batata Vada", serving: "1 piece", calories: 180, protein: 3, carbs: 20, fat: 9, category: "veg", emoji: "🥔" },
  { id: "dabeli", name: "Dabeli", serving: "1 piece", calories: 320, protein: 6, carbs: 42, fat: 14, category: "veg", emoji: "🍔" },
  { id: "frankie-veg", name: "Frankie (Veg)", serving: "1 roll", calories: 350, protein: 8, carbs: 45, fat: 14, category: "veg", emoji: "🌯" },
  { id: "veg-momos", name: "Veg Momos", serving: "6 pieces", calories: 220, protein: 8, carbs: 32, fat: 6, category: "veg", emoji: "🥟" },
  { id: "fried-momos", name: "Fried Momos", serving: "6 pieces", calories: 320, protein: 8, carbs: 34, fat: 16, category: "veg", emoji: "🥟" },
  { id: "chow-mein-veg", name: "Chow Mein (Veg)", serving: "1 plate", calories: 380, protein: 10, carbs: 55, fat: 12, category: "veg", emoji: "🍜" },
  { id: "veg-burger", name: "Veg Burger", serving: "1 burger", calories: 320, protein: 8, carbs: 38, fat: 14, category: "veg", emoji: "🍔" },
  { id: "pizza-slice", name: "Pizza Slice", serving: "1 slice", calories: 285, protein: 12, carbs: 33, fat: 10, category: "veg", emoji: "🍕" },
  { id: "french-fries", name: "French Fries", serving: "1 medium pack", calories: 365, protein: 4, carbs: 48, fat: 17, category: "veg", emoji: "🍟" },
  { id: "potato-chips", name: "Potato Chips", serving: "1 packet (50g)", calories: 270, protein: 3, carbs: 27, fat: 17, category: "veg", emoji: "🍟" },
  { id: "nachos", name: "Nachos", serving: "1 serving", calories: 300, protein: 5, carbs: 32, fat: 18, category: "veg", emoji: "🌮" },
  { id: "instant-noodles", name: "Instant Noodles", serving: "1 packet", calories: 380, protein: 8, carbs: 55, fat: 14, category: "veg", emoji: "🍜" },
  { id: "cheese-maggi", name: "Cheese Maggi", serving: "1 bowl", calories: 480, protein: 12, carbs: 58, fat: 22, category: "veg", emoji: "🍜" },

  // Rice & breakfast
  { id: "rice", name: "Plain Rice", serving: "1 bowl", calories: 200, protein: 4, carbs: 45, fat: 0.5, category: "veg", emoji: "🍚" },
  { id: "jeera-rice", name: "Jeera Rice", serving: "1 bowl", calories: 240, protein: 4, carbs: 45, fat: 5, category: "veg", emoji: "🍚" },
  { id: "veg-pulao", name: "Veg Pulao", serving: "1 bowl", calories: 280, protein: 6, carbs: 45, fat: 8, category: "veg", emoji: "🍚" },
  { id: "veg-biryani", name: "Veg Biryani", serving: "1 bowl", calories: 350, protein: 8, carbs: 50, fat: 12, category: "veg", emoji: "🍛" },
  { id: "khichdi", name: "Khichdi", serving: "1 bowl", calories: 220, protein: 8, carbs: 35, fat: 5, category: "veg", emoji: "🍚" },
  { id: "poha", name: "Poha", serving: "1 plate", calories: 250, protein: 5, carbs: 42, fat: 6, category: "veg", emoji: "🍛" },
  { id: "upma", name: "Upma", serving: "1 plate", calories: 260, protein: 6, carbs: 40, fat: 8, category: "veg", emoji: "🍚" },
  { id: "idli", name: "Idli", serving: "2 pieces", calories: 140, protein: 4, carbs: 28, fat: 1, category: "veg", emoji: "⚪" },
  { id: "plain-dosa", name: "Plain Dosa", serving: "1 dosa", calories: 170, protein: 4, carbs: 30, fat: 4, category: "veg", emoji: "🥞" },
  { id: "masala-dosa", name: "Masala Dosa", serving: "1 dosa", calories: 320, protein: 7, carbs: 45, fat: 12, category: "veg", emoji: "🥞" },
  { id: "uttapam", name: "Uttapam", serving: "1 piece", calories: 220, protein: 6, carbs: 35, fat: 6, category: "veg", emoji: "🥞" },
  { id: "coconut-chutney", name: "Coconut Chutney", serving: "2 tbsp", calories: 90, protein: 1, carbs: 3, fat: 8, category: "veg", emoji: "🥥" },
  { id: "peanut-chutney", name: "Peanut Chutney", serving: "2 tbsp", calories: 120, protein: 4, carbs: 5, fat: 10, category: "veg", emoji: "🥜" },
  { id: "sambar", name: "Sambar", serving: "1 bowl", calories: 120, protein: 5, carbs: 15, fat: 3, category: "veg", emoji: "🍲" },
  { id: "oats", name: "Oats Porridge", serving: "1 bowl", calories: 180, protein: 6, carbs: 30, fat: 4, category: "veg", emoji: "🥣" },
  { id: "makhana-roasted", name: "Makhana Roasted", serving: "1 cup", calories: 130, protein: 5, carbs: 20, fat: 2, category: "veg", emoji: "🌰" },
  { id: "almonds", name: "Almonds", serving: "15 almonds", calories: 105, protein: 4, carbs: 4, fat: 9, category: "veg", emoji: "🌰" },
  { id: "peanuts-roasted", name: "Peanuts Roasted", serving: "30g", calories: 170, protein: 7, carbs: 6, fat: 14, category: "veg", emoji: "🥜" },
  { id: "walnuts", name: "Walnuts", serving: "7 halves", calories: 130, protein: 3, carbs: 3, fat: 13, category: "veg", emoji: "🌰" },
  { id: "coconut-water", name: "Coconut Water", serving: "1 glass", calories: 45, protein: 1, carbs: 9, fat: 0, category: "veg", emoji: "🥥" },

  // Rotis
  { id: "chapati-half", name: "Chapati (Half)", serving: "½ medium", calories: 60, protein: 1.75, carbs: 11, fat: 1, category: "veg", emoji: "🫓" },
  { id: "chapati", name: "Chapati (Whole Wheat)", serving: "1 medium", calories: 120, protein: 3.5, carbs: 22, fat: 2, category: "veg", emoji: "🫓" },
  { id: "chapati-2", name: "Chapati (2 pieces)", serving: "2 medium", calories: 240, protein: 7, carbs: 44, fat: 4, category: "veg", emoji: "🫓" },
  { id: "chapati-3", name: "Chapati (3 pieces)", serving: "3 medium", calories: 360, protein: 10.5, carbs: 66, fat: 6, category: "veg", emoji: "🫓" },
  { id: "phulka", name: "Phulka", serving: "1 medium", calories: 100, protein: 3, carbs: 20, fat: 1, category: "veg", emoji: "🫓" },
  { id: "tandoori-roti", name: "Tandoori Roti", serving: "1 medium", calories: 140, protein: 4, carbs: 28, fat: 1, category: "veg", emoji: "🫓" },
  { id: "bajra-bhakri", name: "Bajra Bhakri", serving: "1 medium", calories: 170, protein: 5, carbs: 32, fat: 2, category: "veg", emoji: "🫓" },
  { id: "jowar-bhakri", name: "Jowar Bhakri", serving: "1 medium", calories: 160, protein: 4.5, carbs: 30, fat: 2, category: "veg", emoji: "🫓" },
  { id: "ragi-bhakri", name: "Nachni (Ragi) Bhakri", serving: "1 medium", calories: 150, protein: 4, carbs: 28, fat: 2, category: "veg", emoji: "🫓" },
  { id: "makki-roti", name: "Makki di Roti", serving: "1 medium", calories: 180, protein: 4, carbs: 34, fat: 3, category: "veg", emoji: "🫓" },
  { id: "naan", name: "Naan", serving: "1 medium", calories: 260, protein: 8, carbs: 45, fat: 6, category: "veg", emoji: "🫓" },
  { id: "butter-naan", name: "Butter Naan", serving: "1 medium", calories: 320, protein: 8, carbs: 46, fat: 11, category: "veg", emoji: "🫓" },
  { id: "garlic-naan", name: "Garlic Naan", serving: "1 medium", calories: 300, protein: 8, carbs: 45, fat: 9, category: "veg", emoji: "🫓" },
  { id: "laccha-paratha", name: "Laccha Paratha", serving: "1 medium", calories: 280, protein: 6, carbs: 36, fat: 12, category: "veg", emoji: "🫓" },
  { id: "aloo-paratha", name: "Aloo Paratha", serving: "1 medium", calories: 300, protein: 8, carbs: 40, fat: 12, category: "veg", emoji: "🫓" },
  { id: "methi-paratha", name: "Methi Paratha", serving: "1 medium", calories: 220, protein: 6, carbs: 30, fat: 8, category: "veg", emoji: "🫓" },
  { id: "thepla", name: "Thepla", serving: "1 medium", calories: 180, protein: 5, carbs: 25, fat: 6, category: "veg", emoji: "🫓" },
  { id: "puri", name: "Puri", serving: "2 pieces", calories: 220, protein: 4, carbs: 24, fat: 12, category: "veg", emoji: "🫓" },

  // Fruits
  { id: "banana", name: "Banana", serving: "1 medium", calories: 105, protein: 1.3, carbs: 27, fat: 0.3, category: "veg", emoji: "🍌" },
  { id: "apple", name: "Apple", serving: "1 medium", calories: 95, protein: 0.5, carbs: 25, fat: 0.3, category: "veg", emoji: "🍎" },
  { id: "orange", name: "Orange", serving: "1 medium", calories: 62, protein: 1.2, carbs: 15, fat: 0.2, category: "veg", emoji: "🍊" },
  { id: "mango", name: "Mango", serving: "1 medium", calories: 135, protein: 1, carbs: 35, fat: 0.6, category: "veg", emoji: "🥭" },
  { id: "guava", name: "Guava", serving: "1 medium", calories: 68, protein: 2.6, carbs: 14, fat: 1, category: "veg", tag: "High Vitamin C", emoji: "🍈" },
  { id: "papaya", name: "Papaya", serving: "1 cup cubes", calories: 55, protein: 0.9, carbs: 14, fat: 0.2, category: "veg", emoji: "🥭" },
  { id: "watermelon", name: "Watermelon", serving: "1 cup cubes", calories: 46, protein: 0.9, carbs: 11, fat: 0.2, category: "veg", emoji: "🍉" },
  { id: "muskmelon", name: "Muskmelon", serving: "1 cup cubes", calories: 54, protein: 1.3, carbs: 13, fat: 0.3, category: "veg", emoji: "🍈" },
  { id: "grapes", name: "Grapes", serving: "1 cup", calories: 104, protein: 1.1, carbs: 27, fat: 0.2, category: "veg", emoji: "🍇" },
  { id: "pomegranate", name: "Pomegranate", serving: "1 cup seeds", calories: 144, protein: 3, carbs: 33, fat: 2, category: "veg", emoji: "🍎" },
  { id: "pineapple", name: "Pineapple", serving: "1 cup pieces", calories: 82, protein: 0.9, carbs: 22, fat: 0.2, category: "veg", emoji: "🍍" },
  { id: "pear", name: "Pear", serving: "1 medium", calories: 101, protein: 0.6, carbs: 27, fat: 0.2, category: "veg", emoji: "🍐" },
  { id: "mosambi", name: "Sweet Lime (Mosambi)", serving: "1 medium", calories: 55, protein: 0.8, carbs: 14, fat: 0.2, category: "veg", emoji: "🍋" },
  { id: "chikoo", name: "Sapota (Chikoo)", serving: "1 medium", calories: 83, protein: 0.4, carbs: 20, fat: 1.1, category: "veg", emoji: "🥝" },
  { id: "sitaphal", name: "Custard Apple (Sitaphal)", serving: "1 medium", calories: 120, protein: 2.5, carbs: 30, fat: 0.8, category: "veg", emoji: "🍏" },
  { id: "strawberry", name: "Strawberry", serving: "1 cup", calories: 53, protein: 1.1, carbs: 13, fat: 0.5, category: "veg", emoji: "🍓" },
  { id: "kiwi", name: "Kiwi", serving: "1 medium", calories: 42, protein: 0.8, carbs: 10, fat: 0.4, category: "veg", emoji: "🥝" },
  { id: "lychee", name: "Lychee", serving: "10 pieces", calories: 66, protein: 0.8, carbs: 17, fat: 0.4, category: "veg", emoji: "🍒" },
  { id: "jamun", name: "Jamun", serving: "1 cup", calories: 60, protein: 0.7, carbs: 15, fat: 0.2, category: "veg", emoji: "🫐" },
  { id: "dragon-fruit", name: "Dragon Fruit", serving: "1 cup", calories: 60, protein: 1.2, carbs: 13, fat: 0.1, category: "veg", emoji: "🐉" },

  // Upwas / phalahar foods (allowed during fasting)
  { id: "sabudana-khichdi", name: "Sabudana Khichdi", serving: "1 bowl (200g)", calories: 350, protein: 4, carbs: 55, fat: 13, category: "veg", tag: "Upwas", emoji: "🍚" },
  { id: "sabudana-vada", name: "Sabudana Vada", serving: "2 pieces", calories: 290, protein: 4, carbs: 36, fat: 14, category: "veg", tag: "Upwas", emoji: "🥔" },
  { id: "singhara-boiled", name: "Singhara (Water Chestnut, Boiled)", serving: "100g", calories: 100, protein: 2, carbs: 23, fat: 0.1, category: "veg", tag: "Upwas", emoji: "🌰" },
  { id: "rajgira-puffed", name: "Rajgira Puffed (Amaranth)", serving: "1 cup", calories: 60, protein: 2, carbs: 13, fat: 1, category: "veg", tag: "Upwas", emoji: "🌾" },
  { id: "sweet-potato-boiled", name: "Sweet Potato (Boiled)", serving: "100g", calories: 86, protein: 1.6, carbs: 20, fat: 0.1, category: "veg", tag: "Upwas", emoji: "🍠" },
  { id: "fruit-chaat-upwas", name: "Fruit Chaat (Upwas)", serving: "1 bowl", calories: 120, protein: 1, carbs: 30, fat: 0.5, category: "veg", tag: "Upwas", emoji: "🍉" },
  { id: "dates", name: "Dates (Khajur)", serving: "3 pieces", calories: 140, protein: 1, carbs: 38, fat: 0, category: "veg", emoji: "🌰" },
  { id: "raisins", name: "Raisins (Kishmish)", serving: "30g", calories: 90, protein: 1, carbs: 24, fat: 0, category: "veg", emoji: "🍇" },
  { id: "walnuts", name: "Walnuts", serving: "5 halves", calories: 98, protein: 2, carbs: 2, fat: 10, category: "veg", emoji: "🌰" },
  { id: "cashews", name: "Cashews (Kaju)", serving: "10 pieces", calories: 105, protein: 3, carbs: 6, fat: 8, category: "veg", emoji: "🌰" },



  // Sweets
  { id: "kheer", name: "Kheer", serving: "1 bowl", calories: 220, protein: 6, carbs: 35, fat: 6, category: "veg", emoji: "🍮" },
  { id: "rabri", name: "Rabri", serving: "1 bowl", calories: 300, protein: 8, carbs: 30, fat: 16, category: "veg", emoji: "🍮" },
  { id: "gulab-jamun", name: "Gulab Jamun", serving: "2 pieces", calories: 300, protein: 4, carbs: 45, fat: 10, category: "veg", emoji: "🍡" },
  { id: "rasgulla", name: "Rasgulla", serving: "2 pieces", calories: 220, protein: 6, carbs: 35, fat: 5, category: "veg", emoji: "🍡" },
  { id: "jalebi", name: "Jalebi", serving: "100g", calories: 450, protein: 3, carbs: 75, fat: 15, category: "veg", emoji: "🍥" },
  { id: "gajar-halwa", name: "Gajar Halwa", serving: "1 bowl", calories: 280, protein: 5, carbs: 35, fat: 12, category: "veg", emoji: "🥕" },
  { id: "moong-dal-halwa", name: "Moong Dal Halwa", serving: "1 bowl", calories: 420, protein: 10, carbs: 40, fat: 25, category: "veg", emoji: "🍮" },
  { id: "besan-ladoo", name: "Besan Ladoo", serving: "2 pieces", calories: 320, protein: 6, carbs: 30, fat: 18, category: "veg", emoji: "🍡" },
  { id: "motichoor-ladoo", name: "Motichoor Ladoo", serving: "2 pieces", calories: 340, protein: 4, carbs: 45, fat: 16, category: "veg", emoji: "🍡" },
  { id: "peda", name: "Peda", serving: "2 pieces", calories: 250, protein: 6, carbs: 25, fat: 14, category: "veg", emoji: "🍬" },
  { id: "barfi", name: "Barfi (Kaju/Milk)", serving: "2 pieces", calories: 280, protein: 5, carbs: 28, fat: 16, category: "veg", emoji: "🍬" },
  { id: "soan-papdi", name: "Soan Papdi", serving: "50g", calories: 250, protein: 3, carbs: 30, fat: 12, category: "veg", emoji: "🍬" },
  { id: "shrikhand", name: "Shrikhand", serving: "1 bowl", calories: 290, protein: 8, carbs: 35, fat: 12, category: "veg", emoji: "🍮" },
  { id: "basundi", name: "Basundi", serving: "1 bowl", calories: 320, protein: 9, carbs: 32, fat: 16, category: "veg", emoji: "🍮" },
  { id: "malpua", name: "Malpua", serving: "2 pieces", calories: 380, protein: 5, carbs: 45, fat: 18, category: "veg", emoji: "🥞" },
  { id: "chocolate-bar", name: "Chocolate Bar", serving: "1 bar", calories: 230, protein: 3, carbs: 25, fat: 13, category: "veg", emoji: "🍫" },
  { id: "cream-biscuit", name: "Cream Biscuit", serving: "5 biscuits", calories: 260, protein: 3, carbs: 35, fat: 12, category: "veg", emoji: "🍪" },
  { id: "doughnut", name: "Doughnut", serving: "1 piece", calories: 260, protein: 3, carbs: 31, fat: 13, category: "veg", emoji: "🍩" },
  { id: "pastry", name: "Pastry", serving: "1 piece", calories: 320, protein: 4, carbs: 38, fat: 16, category: "veg", emoji: "🧁" },
  { id: "cake-slice", name: "Cake Slice", serving: "1 slice", calories: 280, protein: 4, carbs: 35, fat: 12, category: "veg", emoji: "🍰" },
  { id: "ice-cream", name: "Ice Cream", serving: "1 cup", calories: 270, protein: 5, carbs: 32, fat: 14, category: "veg", emoji: "🍨" },
  { id: "soft-drink", name: "Soft Drink", serving: "300ml", calories: 135, protein: 0, carbs: 34, fat: 0, category: "veg", emoji: "🥤" },
  { id: "milkshake", name: "Milkshake", serving: "1 glass", calories: 350, protein: 8, carbs: 45, fat: 14, category: "veg", emoji: "🥤" },
  { id: "falooda", name: "Falooda", serving: "1 glass", calories: 400, protein: 7, carbs: 55, fat: 15, category: "veg", emoji: "🥤" },
  { id: "chikki", name: "Chikki", serving: "50g", calories: 250, protein: 7, carbs: 20, fat: 15, category: "veg", emoji: "🍬" },

  // Beverages — tea & coffee (USDA / IFCT-referenced values)
  { id: "masala-chai", name: "Masala Chai (with milk & sugar)", serving: "1 cup (180ml)", calories: 60, protein: 2, carbs: 8, fat: 2, category: "veg", emoji: "☕" },
  { id: "milk-tea-nosugar", name: "Milk Tea (no sugar)", serving: "1 cup (180ml)", calories: 35, protein: 2, carbs: 3, fat: 1.5, category: "veg", emoji: "🍵" },
  { id: "black-tea", name: "Black Tea (plain)", serving: "1 cup (240ml)", calories: 2, protein: 0, carbs: 0.5, fat: 0, category: "veg", emoji: "🍵" },
  { id: "green-tea", name: "Green Tea", serving: "1 cup (240ml)", calories: 2, protein: 0, carbs: 0.5, fat: 0, category: "veg", tag: "Antioxidants", emoji: "🍵" },
  { id: "lemon-tea", name: "Lemon Tea", serving: "1 cup (240ml)", calories: 25, protein: 0, carbs: 6, fat: 0, category: "veg", emoji: "🍋" },
  { id: "ginger-tea", name: "Ginger Tea", serving: "1 cup (180ml)", calories: 50, protein: 1.5, carbs: 8, fat: 1.5, category: "veg", emoji: "🫚" },
  { id: "filter-coffee", name: "South Indian Filter Coffee", serving: "1 cup (150ml)", calories: 90, protein: 3, carbs: 12, fat: 3, category: "veg", emoji: "☕" },
  { id: "coffee-milk-sugar", name: "Coffee (milk + sugar)", serving: "1 cup (180ml)", calories: 80, protein: 2, carbs: 11, fat: 2.5, category: "veg", emoji: "☕" },
  { id: "black-coffee", name: "Black Coffee (no sugar)", serving: "1 cup (240ml)", calories: 5, protein: 0.3, carbs: 0, fat: 0, category: "veg", emoji: "☕" },
  { id: "cold-coffee", name: "Cold Coffee", serving: "1 glass (300ml)", calories: 220, protein: 6, carbs: 32, fat: 8, category: "veg", emoji: "🥤" },
  { id: "cappuccino", name: "Cappuccino", serving: "1 cup (180ml)", calories: 110, protein: 6, carbs: 10, fat: 5, category: "veg", emoji: "☕" },

  // Indian snacks (chivda, bhutta, dhokla, etc.)
  { id: "bhutta", name: "Bhutta (Roasted Corn)", serving: "1 medium cob", calories: 130, protein: 4, carbs: 28, fat: 1.5, category: "veg", tag: "Fiber Rich", emoji: "🌽" },
  { id: "boiled-corn", name: "Boiled Corn", serving: "1 cup", calories: 155, protein: 5, carbs: 34, fat: 2, category: "veg", emoji: "🌽" },
  { id: "poha-chivda", name: "Poha Chivda", serving: "30g", calories: 140, protein: 3, carbs: 18, fat: 6, category: "veg", emoji: "🥣" },
  { id: "corn-chivda", name: "Corn Chivda", serving: "30g", calories: 150, protein: 3, carbs: 17, fat: 8, category: "veg", emoji: "🌽" },
  { id: "sev", name: "Sev", serving: "30g", calories: 165, protein: 5, carbs: 12, fat: 12, category: "veg", emoji: "🍜" },
  { id: "chakli", name: "Chakli", serving: "2 pieces", calories: 180, protein: 3, carbs: 18, fat: 11, category: "veg", emoji: "🥨" },
  { id: "mathri", name: "Mathri", serving: "2 pieces", calories: 160, protein: 3, carbs: 18, fat: 9, category: "veg", emoji: "🥠" },
  { id: "khakhra", name: "Khakhra", serving: "1 piece", calories: 90, protein: 3, carbs: 15, fat: 2, category: "veg", tag: "Baked", emoji: "🫓" },
  { id: "dhokla", name: "Dhokla", serving: "2 pieces", calories: 150, protein: 5, carbs: 22, fat: 4, category: "veg", tag: "Steamed", emoji: "🟨" },
  { id: "khandvi", name: "Khandvi", serving: "4 rolls", calories: 140, protein: 5, carbs: 15, fat: 6, category: "veg", emoji: "🌀" },
  { id: "fafda", name: "Fafda", serving: "30g", calories: 180, protein: 5, carbs: 15, fat: 11, category: "veg", emoji: "🍟" },
  { id: "handvo", name: "Handvo", serving: "1 slice", calories: 190, protein: 6, carbs: 25, fat: 7, category: "veg", emoji: "🍞" },
  { id: "murmura", name: "Murmura (Puffed Rice)", serving: "1 cup", calories: 55, protein: 1, carbs: 12, fat: 0.1, category: "veg", emoji: "🍚" },
  { id: "bhadang", name: "Bhadang", serving: "30g", calories: 130, protein: 3, carbs: 20, fat: 5, category: "veg", emoji: "🥣" },
  { id: "roasted-chana", name: "Roasted Chana", serving: "30g", calories: 120, protein: 6, carbs: 18, fat: 2, category: "veg", tag: "High Protein", emoji: "🫘" },
  { id: "moong-chivda", name: "Moong Dal Chivda", serving: "30g", calories: 145, protein: 6, carbs: 15, fat: 7, category: "veg", emoji: "🌱" },
  { id: "banana-chips", name: "Banana Chips", serving: "30g", calories: 165, protein: 0.5, carbs: 18, fat: 10, category: "veg", emoji: "🍌" },
];

// ---- Egg dishes (eggetarian) ----
const EGG: FoodItem[] = [
  { id: "boiled-egg", name: "Boiled Egg", serving: "1 large", calories: 78, protein: 6, carbs: 0.6, fat: 5, category: "egg", tag: "High Protein", emoji: "🥚" },
  { id: "scrambled-eggs", name: "Scrambled Eggs", serving: "2 eggs", calories: 200, protein: 14, carbs: 2, fat: 15, category: "egg", emoji: "🍳" },
  { id: "egg-bhurji", name: "Egg Bhurji", serving: "2 eggs", calories: 250, protein: 14, carbs: 4, fat: 19, category: "egg", emoji: "🍳" },
  { id: "egg-omelette", name: "Plain Omelette", serving: "2 eggs", calories: 220, protein: 13, carbs: 2, fat: 17, category: "egg", emoji: "🍳" },
  { id: "masala-omelette", name: "Masala Omelette", serving: "2 eggs", calories: 260, protein: 14, carbs: 5, fat: 20, category: "egg", emoji: "🍳" },
  { id: "egg-curry", name: "Egg Curry", serving: "2 eggs", calories: 320, protein: 16, carbs: 8, fat: 24, category: "egg", emoji: "🍛" },
  { id: "egg-fried-rice", name: "Egg Fried Rice", serving: "1 bowl", calories: 380, protein: 12, carbs: 50, fat: 14, category: "egg", emoji: "🍚" },
  { id: "egg-biryani", name: "Egg Biryani", serving: "1 bowl", calories: 420, protein: 16, carbs: 55, fat: 15, category: "egg", emoji: "🍛" },
  { id: "egg-sandwich", name: "Egg Sandwich", serving: "2 slices", calories: 320, protein: 14, carbs: 30, fat: 16, category: "egg", emoji: "🥪" },
  { id: "egg-paratha", name: "Egg Paratha", serving: "1 medium", calories: 320, protein: 12, carbs: 35, fat: 14, category: "egg", emoji: "🫓" },
  { id: "egg-roll", name: "Egg Roll", serving: "1 roll", calories: 360, protein: 14, carbs: 38, fat: 17, category: "egg", emoji: "🌯" },
  { id: "anda-bhurji-pav", name: "Anda Bhurji Pav", serving: "1 plate", calories: 420, protein: 17, carbs: 40, fat: 22, category: "egg", emoji: "🍳" },
  { id: "egg-white", name: "Egg White", serving: "2 whites", calories: 34, protein: 7, carbs: 0.5, fat: 0.1, category: "egg", tag: "Lean Protein", emoji: "🥚" },
  { id: "deviled-eggs", name: "Deviled Eggs", serving: "2 halves", calories: 140, protein: 7, carbs: 1, fat: 12, category: "egg", emoji: "🥚" },
  { id: "egg-salad", name: "Egg Salad", serving: "1 bowl", calories: 220, protein: 12, carbs: 4, fat: 18, category: "egg", emoji: "🥗" },
];

// ---- Non-vegetarian foods (50 items) ----
const NONVEG: FoodItem[] = [
  { id: "chicken-breast", name: "Grilled Chicken Breast", serving: "100g", calories: 165, protein: 31, carbs: 0, fat: 3.6, category: "nonveg", tag: "High Protein", emoji: "🍗" },
  { id: "chicken-tikka", name: "Chicken Tikka", serving: "6 pieces", calories: 280, protein: 32, carbs: 6, fat: 14, category: "nonveg", tag: "High Protein", emoji: "🍢" },
  { id: "tandoori-chicken", name: "Tandoori Chicken", serving: "2 pieces", calories: 320, protein: 35, carbs: 4, fat: 18, category: "nonveg", emoji: "🍗" },
  { id: "butter-chicken", name: "Butter Chicken", serving: "1 bowl", calories: 490, protein: 28, carbs: 12, fat: 36, category: "nonveg", emoji: "🍛" },
  { id: "chicken-curry", name: "Chicken Curry", serving: "1 bowl", calories: 320, protein: 27, carbs: 10, fat: 20, category: "nonveg", emoji: "🍛" },
  { id: "chicken-biryani", name: "Chicken Biryani", serving: "1 bowl", calories: 490, protein: 25, carbs: 55, fat: 18, category: "nonveg", emoji: "🍛" },
  { id: "chicken-65", name: "Chicken 65", serving: "1 plate", calories: 380, protein: 28, carbs: 14, fat: 24, category: "nonveg", emoji: "🍗" },
  { id: "chicken-lollipop", name: "Chicken Lollipop", serving: "4 pieces", calories: 360, protein: 26, carbs: 12, fat: 22, category: "nonveg", emoji: "🍗" },
  { id: "chicken-kebab", name: "Chicken Seekh Kebab", serving: "2 skewers", calories: 280, protein: 24, carbs: 4, fat: 18, category: "nonveg", emoji: "🍢" },
  { id: "chicken-korma", name: "Chicken Korma", serving: "1 bowl", calories: 420, protein: 26, carbs: 12, fat: 30, category: "nonveg", emoji: "🍛" },
  { id: "chicken-vindaloo", name: "Chicken Vindaloo", serving: "1 bowl", calories: 380, protein: 28, carbs: 10, fat: 24, category: "nonveg", emoji: "🌶️" },
  { id: "chicken-do-pyaza", name: "Chicken Do Pyaza", serving: "1 bowl", calories: 340, protein: 28, carbs: 14, fat: 20, category: "nonveg", emoji: "🍛" },
  { id: "chicken-keema", name: "Chicken Keema", serving: "1 bowl", calories: 310, protein: 26, carbs: 6, fat: 20, category: "nonveg", emoji: "🥘" },
  { id: "chicken-soup", name: "Chicken Soup", serving: "1 bowl", calories: 130, protein: 12, carbs: 8, fat: 5, category: "nonveg", emoji: "🍜" },
  { id: "chicken-shawarma", name: "Chicken Shawarma", serving: "1 roll", calories: 470, protein: 28, carbs: 42, fat: 20, category: "nonveg", emoji: "🌯" },
  { id: "chicken-burger", name: "Chicken Burger", serving: "1 burger", calories: 450, protein: 24, carbs: 40, fat: 22, category: "nonveg", emoji: "🍔" },
  { id: "chicken-momos", name: "Chicken Momos", serving: "6 pieces", calories: 280, protein: 14, carbs: 32, fat: 10, category: "nonveg", emoji: "🥟" },
  { id: "chicken-noodles", name: "Chicken Hakka Noodles", serving: "1 plate", calories: 420, protein: 18, carbs: 55, fat: 14, category: "nonveg", emoji: "🍜" },
  { id: "chicken-manchurian", name: "Chicken Manchurian", serving: "1 plate", calories: 380, protein: 24, carbs: 22, fat: 22, category: "nonveg", emoji: "🥘" },
  { id: "chilli-chicken", name: "Chilli Chicken", serving: "1 plate", calories: 360, protein: 26, carbs: 16, fat: 22, category: "nonveg", emoji: "🌶️" },
  { id: "mutton-curry", name: "Mutton Curry", serving: "1 bowl", calories: 420, protein: 28, carbs: 8, fat: 30, category: "nonveg", emoji: "🍛" },
  { id: "mutton-biryani", name: "Mutton Biryani", serving: "1 bowl", calories: 540, protein: 28, carbs: 56, fat: 22, category: "nonveg", emoji: "🍛" },
  { id: "mutton-rogan-josh", name: "Mutton Rogan Josh", serving: "1 bowl", calories: 460, protein: 30, carbs: 10, fat: 32, category: "nonveg", emoji: "🍛" },
  { id: "mutton-korma", name: "Mutton Korma", serving: "1 bowl", calories: 500, protein: 28, carbs: 12, fat: 36, category: "nonveg", emoji: "🍛" },
  { id: "mutton-keema", name: "Mutton Keema", serving: "1 bowl", calories: 380, protein: 26, carbs: 6, fat: 28, category: "nonveg", emoji: "🥘" },
  { id: "mutton-seekh-kebab", name: "Mutton Seekh Kebab", serving: "2 skewers", calories: 340, protein: 24, carbs: 4, fat: 24, category: "nonveg", emoji: "🍢" },
  { id: "mutton-nihari", name: "Mutton Nihari", serving: "1 bowl", calories: 480, protein: 30, carbs: 12, fat: 32, category: "nonveg", emoji: "🍛" },
  { id: "mutton-haleem", name: "Haleem", serving: "1 bowl", calories: 420, protein: 24, carbs: 30, fat: 22, category: "nonveg", emoji: "🥣" },
  { id: "mutton-chops", name: "Mutton Chops", serving: "2 pieces", calories: 380, protein: 28, carbs: 2, fat: 28, category: "nonveg", emoji: "🍖" },
  { id: "lamb-kofta", name: "Lamb Kofta", serving: "4 pieces", calories: 360, protein: 24, carbs: 6, fat: 26, category: "nonveg", emoji: "🍖" },
  { id: "beef-steak", name: "Beef Steak", serving: "100g", calories: 271, protein: 25, carbs: 0, fat: 19, category: "nonveg", emoji: "🥩" },
  { id: "beef-curry", name: "Beef Curry", serving: "1 bowl", calories: 410, protein: 30, carbs: 8, fat: 28, category: "nonveg", emoji: "🍛" },
  { id: "pork-chop", name: "Pork Chop", serving: "100g", calories: 231, protein: 26, carbs: 0, fat: 14, category: "nonveg", emoji: "🥩" },
  { id: "bacon", name: "Bacon", serving: "2 strips", calories: 90, protein: 6, carbs: 0, fat: 7, category: "nonveg", emoji: "🥓" },
  { id: "sausage", name: "Pork Sausage", serving: "2 links", calories: 230, protein: 12, carbs: 2, fat: 19, category: "nonveg", emoji: "🌭" },
  { id: "ham", name: "Ham", serving: "2 slices (50g)", calories: 70, protein: 11, carbs: 1, fat: 3, category: "nonveg", emoji: "🥓" },
  { id: "fish-curry", name: "Fish Curry", serving: "1 bowl", calories: 280, protein: 26, carbs: 8, fat: 16, category: "nonveg", emoji: "🐟" },
  { id: "fish-fry", name: "Fish Fry", serving: "2 pieces", calories: 320, protein: 28, carbs: 10, fat: 18, category: "nonveg", emoji: "🐟" },
  { id: "grilled-salmon", name: "Grilled Salmon", serving: "100g", calories: 208, protein: 22, carbs: 0, fat: 13, category: "nonveg", tag: "Omega-3", emoji: "🐟" },
  { id: "tuna", name: "Tuna (Canned)", serving: "100g", calories: 132, protein: 28, carbs: 0, fat: 1, category: "nonveg", tag: "Lean Protein", emoji: "🐟" },
  { id: "pomfret-fry", name: "Pomfret Fry", serving: "1 medium", calories: 300, protein: 26, carbs: 6, fat: 18, category: "nonveg", emoji: "🐟" },
  { id: "rohu-curry", name: "Rohu Fish Curry", serving: "1 bowl", calories: 260, protein: 24, carbs: 6, fat: 14, category: "nonveg", emoji: "🐟" },
  { id: "tandoori-fish", name: "Tandoori Fish", serving: "1 piece", calories: 240, protein: 28, carbs: 4, fat: 12, category: "nonveg", emoji: "🐟" },
  { id: "prawn-curry", name: "Prawn Curry", serving: "1 bowl", calories: 250, protein: 24, carbs: 8, fat: 12, category: "nonveg", emoji: "🦐" },
  { id: "prawn-fry", name: "Prawn Fry", serving: "1 plate", calories: 280, protein: 26, carbs: 6, fat: 16, category: "nonveg", emoji: "🦐" },
  { id: "grilled-prawns", name: "Grilled Prawns", serving: "6 pieces", calories: 180, protein: 24, carbs: 2, fat: 8, category: "nonveg", emoji: "🦐" },
  { id: "crab-masala", name: "Crab Masala", serving: "1 bowl", calories: 240, protein: 22, carbs: 8, fat: 14, category: "nonveg", emoji: "🦀" },
  { id: "lobster", name: "Lobster", serving: "100g", calories: 89, protein: 19, carbs: 0, fat: 1, category: "nonveg", emoji: "🦞" },
  { id: "squid-fry", name: "Squid Fry (Calamari)", serving: "1 plate", calories: 260, protein: 22, carbs: 12, fat: 14, category: "nonveg", emoji: "🦑" },
  { id: "duck-roast", name: "Roast Duck", serving: "100g", calories: 337, protein: 19, carbs: 0, fat: 28, category: "nonveg", emoji: "🦆" },
];

export const FOODS: FoodItem[] = [...VEG, ...EGG, ...NONVEG];

// Static fallback (used before diet-aware recommendations kick in).
export const RECOMMENDED_IDS = ["paneer-bhurji", "moong-dal", "curd", "palak-sabzi", "guava"];

type Diet = "Vegetarian" | "Non Vegetarian" | "Vegan" | "Eggetarian";
type Totals = { calories: number; protein: number; carbs: number; fat: number };
type Targets = { protein: number; carbs: number; fat: number; calories: number };

/**
 * Heuristic: should this food appear as a "healthy recommendation"?
 * Excludes deep-fried snacks, sweets, sugary drinks, ultra-processed items
 * and anything with absurd fat density. Recommendations should only fill
 * real deficiencies — never push jalebi, cheese maggi, ice-cream, etc.
 */
const JUNK_NAME_RE = /maggi|noodle|chow\s*mein|hakka|manchur|schezwan|momo|spring roll|jalebi|halwa|laddu|ladoo|barfi|peda|biscuit|cookie|cake|pastry|chocolate|ice cream|burger|pizza|chips|fries|nachos|samosa|kachori|pakora|bhaji|fried|doughnut|donut|shake|falooda|soft drink|gulab|rasgulla|kheer|rabri|chikki|soan|malpua|shrikhand|basundi|sausage|bacon|ham|vada|tikki|frankie|shawarma|biryani|korma|vindaloo|butter chicken|paneer butter|malai kofta|navratan|dabeli|misal|pav bhaji|sev puri|dahi puri|ragda|naan|kulcha|paratha|puri/i;

export function isHealthyPick(f: FoodItem): boolean {
  if (JUNK_NAME_RE.test(f.name)) return false;
  // Fat shouldn't dominate the food's energy (>45% kcal from fat = too rich for a "pick").
  const fatKcalShare = (f.fat * 9) / Math.max(f.calories, 1);
  if (fatKcalShare > 0.45) return false;
  return true;
}

// Deterministic daily rotation seed so picks vary day-to-day but stay stable within a day.
export function todaySeed(): number {
  const d = new Date();
  return d.getFullYear() * 372 + (d.getMonth() + 1) * 31 + d.getDate();
}

function rotate<T>(arr: T[], seed: number): T[] {
  if (arr.length <= 1) return arr;
  const start = seed % arr.length;
  return [...arr.slice(start), ...arr.slice(0, start)];
}

export function getRecommendations(diet: Diet, totals: Totals, targets: Targets): string[] {
  const pool = foodsForDiet(diet).filter(isHealthyPick);
  const seed = todaySeed();

  const proteinGap = targets.protein - totals.protein;
  const carbsGap = targets.carbs - totals.carbs;
  const fatGap = targets.fat - totals.fat;
  const calorieGap = targets.calories - totals.calories;

  const proteinShort = proteinGap > targets.protein * 0.2;
  const carbsShort = carbsGap > targets.carbs * 0.3;
  const calorieShort = calorieGap > targets.calories * 0.4;
  const fatShort = fatGap > targets.fat * 0.4;

  const picks: FoodItem[] = [];
  const seen = new Set<string>();
  const add = (items: FoodItem[], n: number) => {
    let taken = 0;
    for (const f of rotate(items, seed)) {
      if (picks.length >= 5 || taken >= n) break;
      if (seen.has(f.id)) continue;
      picks.push(f); seen.add(f.id); taken++;
    }
  };

  // Only recommend to fix an actual deficiency. If nothing is short, return nothing —
  // we don't push food the user doesn't need.
  if (proteinShort) {
    const byProteinDensity = [...pool]
      .filter((f) => f.protein >= 8)
      .sort((a, b) => (b.protein / Math.max(b.calories, 1)) - (a.protein / Math.max(a.calories, 1)));
    add(byProteinDensity, 3);
  }
  if (calorieShort) {
    const calorieDense = [...pool]
      .filter((f) => f.calories >= 180 && f.protein >= 5)
      .sort((a, b) => b.calories - a.calories);
    add(calorieDense, 2);
  }
  if (carbsShort) {
    const carbRich = [...pool]
      .filter((f) => f.carbs >= 25 && f.protein >= 3)
      .sort((a, b) => b.carbs - a.carbs);
    add(carbRich, 2);
  }
  if (fatShort) {
    const healthyFats = [...pool]
      .filter((f) => /almond|walnut|peanut|salmon|egg|curd|yogurt|paneer|tuna|ghee/i.test(f.name))
      .sort((a, b) => b.fat - a.fat);
    add(healthyFats, 1);
  }

  return picks.slice(0, 5).map((f) => f.id);
}


// Vegetarian dishes that contain dairy/ghee/butter (not vegan).
const NON_VEGAN_VEG_IDS = new Set<string>([
  "milk-toned", "milk-full", "curd", "greek-yogurt", "buttermilk", "lassi-sweet",
  "paneer", "paneer-bhurji", "palak-paneer", "shahi-paneer", "kadai-paneer",
  "matar-paneer", "paneer-butter-masala", "cheese", "butter", "ghee",
  "dal-makhani", "malai-kofta", "navratan-korma", "shev-bhaji", "dum-aloo",
  "corn-palak", "mushroom-masala", "pav-bhaji", "naan", "butter-naan",
  "garlic-naan", "cheese-maggi", "pizza-slice", "dahi-puri",
  "kheer", "rabri", "gulab-jamun", "rasgulla", "gajar-halwa", "moong-dal-halwa",
  "besan-ladoo", "motichoor-ladoo", "peda", "barfi", "shrikhand", "basundi",
  "malpua", "jalebi", "ice-cream", "milkshake", "falooda", "chocolate-bar",
  "cream-biscuit", "pastry", "cake-slice", "doughnut",
]);

// Filter helper based on diet preference
export function foodsForDiet(diet: "Vegetarian" | "Non Vegetarian" | "Vegan" | "Eggetarian"): FoodItem[] {
  switch (diet) {
    case "Non Vegetarian":
      return FOODS;
    case "Eggetarian":
      return FOODS.filter((f) => f.category === "veg" || f.category === "egg");
    case "Vegan":
      return FOODS.filter((f) => f.category === "veg" && !NON_VEGAN_VEG_IDS.has(f.id));
    case "Vegetarian":
    default:
      return FOODS.filter((f) => f.category === "veg");
  }
}

