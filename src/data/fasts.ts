// Fasting modes — data + rules. Used by AppState, the add-meal dialog and the home banner.

export type FastMode = "water" | "phalahar" | "nirjala" | "intermittent";

export type FastEntry = { date: string; mode: FastMode };

/** Fasts cannot be done for more than this many consecutive days — a 3rd day breaks the streak. */
export const MAX_CONSECUTIVE_FASTS = 2;

export type FastModeInfo = {
  id: FastMode;
  name: string;
  nameHi: string;
  emoji: string;
  blurb: string;
  blurbHi: string;
  /** Whether water can be logged during this fast. */
  allowWater: boolean;
  /** Whether phalahar foods (fruits, milk, sabudana…) can be logged. */
  allowPhalahar: boolean;
  tips: string[];
  tipsHi: string[];
};

export const FAST_MODES: FastModeInfo[] = [
  {
    id: "water",
    name: "Water-Only Fast (Sajal Upwas)",
    nameHi: "सजल उपवास (सिर्फ पानी)",
    emoji: "💧",
    blurb: "Only water — no food at all today.",
    blurbHi: "आज सिर्फ पानी — कोई भोजन नहीं।",
    allowWater: true,
    allowPhalahar: false,
    tips: [
      "Sip a glass of water every hour so you don't get dehydrated.",
      "Feeling weak? Lemon water or warm water is fine on a sajal upwas.",
      "Break your fast gently tomorrow — start with fruit or milk, not a heavy meal.",
    ],
    tipsHi: [
      "हर घंटे एक गिलास पानी पीते रहें ताकि पानी की कमी न हो।",
      "कमज़ोरी लगे तो नींबू पानी या गुनगुना पानी ले सकते हैं।",
      "कल उपवास तोड़ते समय भारी भोजन की जगह फल या दूध से शुरू करें।",
    ],
  },
  {
    id: "phalahar",
    name: "Phalahar (Marathi/Maharashtrian Upwas)",
    nameHi: "फलाहार (उपवास)",
    emoji: "🍓",
    blurb: "Fruits, milk, sabudana, makhana and upwas foods are allowed — no grains or regular salt.",
    blurbHi: "फल, दूध, साबूदाना, मखाना और उपवास के पदार्थ चलेंगे — अनाज और सादा नमक नहीं।",
    allowWater: true,
    allowPhalahar: true,
    tips: [
      "Sabudana, makhana and fruits keep your energy up without breaking the fast.",
      "Use sendha namak (rock salt) instead of regular salt on upwas.",
      "Coconut water or milk helps replace electrolytes and keeps you full.",
    ],
    tipsHi: [
      "साबूदाना, मखाना और फल उपवास तोड़े बिना ऊर्जा बनाए रखते हैं।",
      "सादे नमक की जगह उपवास में सेंधा नमक इस्तेमाल करें।",
      "नारियल पानी या दूध इलेक्ट्रोलाइट्स बनाए रखता है और पेट भरा रखता है।",
    ],
  },
  {
    id: "nirjala",
    name: "Nirjala Dry Fast",
    nameHi: "निर्जला उपवास",
    emoji: "🔥",
    blurb: "The strictest fast — no food and no water, not even a drop.",
    blurbHi: "सबसे कठोर उपवास — न भोजन, न पानी।",
    allowWater: false,
    allowPhalahar: false,
    tips: [
      "Rest as much as you can — avoid heat, sun and hard work.",
      "Break the fast tomorrow with water first, then fruit — never a heavy meal.",
      "Skip this mode if you feel unwell; health comes before the fast.",
    ],
    tipsHi: [
      "जितना हो सके आराम करें — गर्मी, धूप और मेहनत से बचें।",
      "कल पानी पीकर उपवास तोड़ें, फिर फल खाएँ — भारी भोजन नहीं।",
      "तबीयत ठीक न लगे तो यह उपवास न करें; सेहत पहले आती है।",
    ],
  },
  {
    id: "intermittent",
    name: "Intermittent Fasting (16:8)",
    nameHi: "इंटरमिटेंट फास्टिंग (16:8)",
    emoji: "⏳",
    blurb: "No meals during the 16-hour fasting window; water and zero-calorie drinks are fine.",
    blurbHi: "16 घंटे के उपवास में भोजन नहीं; पानी और ज़ीरो-कैलोरी पेय चलेंगे।",
    allowWater: true,
    allowPhalahar: false,
    tips: [
      "Water, plain black tea or coffee (no sugar) are fine during the fasting window.",
      "Undo the fast once your eating window opens so you can log your meals again.",
      "Break the fast with a light, protein-rich meal — not fried or sugary food.",
    ],
    tipsHi: [
      "उपवास के समय पानी, सादी काली चाय या कॉफ़ी (बिना चीनी) चलेगी।",
      "खाने की खिड़की शुरू होते ही उपवास को वापस लें ताकि भोजन दर्ज कर सकें।",
      "उपवास तोड़ें हल्की, प्रोटीन से भरपूर थाली से — तली या मीठी चीज़ नहीं।",
    ],
  },
];

export function fastModeInfo(mode: FastMode): FastModeInfo {
  return FAST_MODES.find((m) => m.id === mode) ?? FAST_MODES[0];
}

/** Food ids that can be logged during a phalahar fast. */
export const PHALAHAR_IDS = new Set<string>([
  // fruits
  "banana", "apple", "orange", "mango", "guava", "papaya", "watermelon", "muskmelon", "grapes",
  "pomegranate", "pineapple", "pear", "mosambi", "chikoo", "sitaphal", "strawberry", "kiwi",
  "lychee", "jamun", "dragon-fruit",
  // dairy
  "milk-toned", "milk-full", "curd",
  // upwas staples
  "makhana-roasted", "almonds", "peanuts-roasted", "coconut-water", "cashews", "walnuts", "raisins",
  "dates", "sabudana-khichdi", "sabudana-vada", "singhara-boiled", "rajgira-puffed",
  "sweet-potato-boiled", "fruit-chaat-upwas",
]);

/** True when foodId may be logged under the given fast mode. */
export function canLogDuringFast(mode: FastMode, foodId: string): boolean {
  if (mode === "phalahar") {
    return PHALAHAR_IDS.has(foodId) || foodId.startsWith("custom-");
  }
  return false; // water / nirjala / intermittent: no food logging at all
}
