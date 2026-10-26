/**
 * Optional health conditions a user can pick in onboarding.
 * They change (1) which foods are recommended, (2) the meal planner and (3) the recipes + AI wording.
 * This is general food guidance based on common Indian dietary advice (ICMR-NIN: less salt, sugar and
 * saturated fat, more fibre) — it is NOT medical advice, and a doctor's or dietitian's plan always wins.
 */

export const CONDITION_IDS = [
  "diabetes", "obesity", "hypertension", "cholesterol", "heart", "pcos", "thyroid",
  "anemia", "fattyliver", "kidney", "gout", "acidity", "lactose", "gluten",
] as const;

export type ConditionId = (typeof CONDITION_IDS)[number];

type Condition = {
  id: ConditionId;
  emoji: string;
  en: string;
  hi: string;
  /** Instructions given to the AI (meal planner, recipes, reasons). */
  ai: string;
};

export const CONDITIONS: Condition[] = [
  {
    id: "diabetes", emoji: "🩸", en: "Diabetes / Prediabetes", hi: "डायबिटीज़ (मधुमेह)",
    ai: "Diabetes/prediabetes: NO added sugar, sweets, jaggery, honey, fruit juice or refined flour (maida). Prefer whole grains and millets, dals, vegetables, nuts, curd and eggs. Keep carbohydrates moderate and spread across meals, pair carbs with protein and fibre, and keep portions of white rice and potato small.",
  },
  {
    id: "obesity", emoji: "⚖️", en: "Obesity / Overweight", hi: "मोटापा",
    ai: "Obesity/overweight: calorie-controlled, high-fibre, high-protein, vegetable-heavy plates. Little or no fried food, added sugar or sugary drinks, and no more than 1 tsp oil per dish.",
  },
  {
    id: "hypertension", emoji: "💓", en: "High blood pressure", hi: "हाई ब्लड प्रेशर",
    ai: "High blood pressure: LOW SALT. No pickles, papad, namkeen, chips, instant noodles or processed/canned foods, and use very little salt in cooking. Include potassium-rich foods such as banana, leafy greens, beetroot and curd.",
  },
  {
    id: "cholesterol", emoji: "🧈", en: "High cholesterol", hi: "हाई कोलेस्ट्रॉल",
    ai: "High cholesterol/triglycerides: limit saturated fat (ghee, butter, cream, coconut/palm oil, red meat) and avoid deep-fried and bakery foods. Prefer oats, legumes, nuts, vegetables and fruit, and fish if non-vegetarian. Use very little oil.",
  },
  {
    id: "heart", emoji: "❤️", en: "Heart disease", hi: "हृदय रोग",
    ai: "Heart disease: low salt, low saturated and trans fat, no fried or processed foods, high fibre. Plenty of vegetables, legumes, whole grains and nuts, and fish if non-vegetarian.",
  },
  {
    id: "pcos", emoji: "🌸", en: "PCOS / PCOD", hi: "PCOS / PCOD",
    ai: "PCOS/PCOD: low added sugar and refined carbs, high fibre and protein. Prefer whole grains and millets, vegetables and legumes. Avoid sweets, sugary drinks and bakery items.",
  },
  {
    id: "thyroid", emoji: "🦋", en: "Thyroid", hi: "थायरॉइड",
    ai: "Thyroid: balanced, regular meals with steady protein and fibre. No crash diets or extreme restrictions. Use iodised salt in normal amounts. Do not make claims about curing or treating the thyroid.",
  },
  {
    id: "anemia", emoji: "🩸", en: "Anaemia (low iron)", hi: "एनीमिया (खून की कमी)",
    ai: "Anaemia (low iron): include iron-rich foods (leafy greens, legumes, millets like ragi/bajra, beetroot, sesame, eggs/meat if allowed) together with vitamin C foods (lemon, amla, guava, orange). Avoid tea and coffee with meals.",
  },
  {
    id: "fattyliver", emoji: "🫀", en: "Fatty liver", hi: "फैटी लिवर",
    ai: "Fatty liver: no added sugar, sweets, juices or fried food, low saturated fat, high fibre. Plenty of vegetables, whole grains and legumes, and no alcohol.",
  },
  {
    id: "kidney", emoji: "🫘", en: "Kidney disease", hi: "किडनी रोग",
    ai: "Kidney disease: keep protein MODERATE (do NOT push high protein or try to reach a protein target), low salt, no processed foods, and keep potassium- and phosphorus-heavy foods (banana, potato, tomato, spinach, nuts, excess dairy) small. Always remind that the doctor's or dietitian's plan comes first.",
  },
  {
    id: "gout", emoji: "🦶", en: "Gout / High uric acid", hi: "गाउट / यूरिक एसिड",
    ai: "Gout/high uric acid: avoid red meat, organ meat, shellfish, sardines/anchovies, alcohol and sugary drinks. Prefer vegetables, fruit, low-fat dairy and whole grains, and plenty of water.",
  },
  {
    id: "acidity", emoji: "🔥", en: "Acidity / GERD", hi: "एसिडिटी / GERD",
    ai: "Acidity/GERD: avoid very spicy, oily and fried food, excess tea/coffee, and citrus- or tomato-heavy dishes. Prefer light home-style food, oats, banana and curd, in smaller regular meals.",
  },
  {
    id: "lactose", emoji: "🥛", en: "Lactose intolerance", hi: "लैक्टोज़ इनटॉलरेंस",
    ai: "Lactose intolerance: NO milk, cream, ice cream, milkshakes or milk sweets. Curd/yogurt, buttermilk and paneer are usually tolerated. Use non-dairy options for calcium (ragi, sesame, leafy greens).",
  },
  {
    id: "gluten", emoji: "🌾", en: "Gluten intolerance / Celiac", hi: "ग्लूटेन इनटॉलरेंस / सीलिएक",
    ai: "Gluten intolerance/celiac: STRICTLY no wheat, maida, semolina (sooji/rava), barley, atta rotis, bread, pasta, noodles or bakery items. Use rice, millets (jowar, bajra, ragi), besan, poha, idli and dosa.",
  },
];

export const isConditionId = (v: unknown): v is ConditionId =>
  typeof v === "string" && (CONDITION_IDS as readonly string[]).includes(v);

/** Keeps only valid, unique ids (profiles loaded from the cloud may contain anything). */
export function cleanConditions(v: unknown): ConditionId[] {
  return Array.isArray(v) ? Array.from(new Set(v.filter(isConditionId))) : [];
}

export function conditionLabel(id: ConditionId, hindi = false): string {
  const c = CONDITIONS.find((x) => x.id === id);
  return c ? (hindi ? c.hi : c.en) : id;
}

/** Text block added to AI prompts. Empty when nothing is selected. */
export function conditionPrompt(ids: ConditionId[]): string {
  const list = cleanConditions(ids);
  if (!list.length) return "";
  return `HEALTH CONDITIONS (very important — follow strictly; this is general meal guidance, never medical advice, never promise a cure):
${list.map((id) => `- ${CONDITIONS.find((c) => c.id === id)!.ai}`).join("\n")}`;
}

/* ------------------------------------------------------------------ */
/* Food rules (rough, name- and macro-based — our food data has no sugar/sodium columns) */
/* ------------------------------------------------------------------ */

const SWEET = /sweet(?! potato| lime| corn)|sugar|jalebi|gulab|halwa|kheer|ladoo|laddu|rasgulla|rasmalai|barfi|burfi|peda|sandesh|payasam|basundi|rabri|rabdi|shrikhand|cake|pastry|biscuit|cookie|chocolate|ice cream|candy|soda|cola|juice|shake|syrup|honey(?!dew)|jaggery|mithai|sheera|modak|chikki|kulfi|falooda|donut|brownie|kalakand/i;
const FRIED = /fried|pakora|pakoda|bhaji|bhajji|samosa|kachori|puri|poori|bhature|bhatura|vada|wada|fritter|cutlet|tikki|chips|fries|nuggets|crispy|pani puri|golgappa|namkeen|bhujia|mathri|farsan|fafda|papdi|bonda/i;
const SALTY = /pickle|achar|papad|namkeen|bhujia|chips|instant|maggi|noodles|ramen|pizza|burger|fries|sausage|salami|bacon|\bham\b|cheese|salted|canned|ketchup|sauce|wafers|dried fish|pani puri|processed/i;
const SATFAT = /ghee|butter|cream|malai|coconut|palm|mutton|lamb|beef|pork|bacon|sausage|cheese|makhani|korma|shahi|kofta/i;
const RED_MEAT = /mutton|lamb|beef|pork|keema|liver|goat|bacon|\bham\b|sausage|salami|kebab|nihari|haleem|kaleji|organ meat/i;
const SEAFOOD = /prawn|shrimp|crab|lobster|sardine|mackerel|anchov|tuna|squid|oyster|mussel|bombil|bombay duck|hilsa|roe/i;
const LACTOSE = /milk|ice cream|kheer|rabri|rabdi|basundi|malai|cream|cheese|milkshake|shake|rasmalai|khoa|mawa|kulfi|pudding|custard|latte|cappuccino|kalakand|rasgulla|gulab jamun|peda|barfi|burfi|sandesh|shrikhand/i;
const GLUTEN = /roti|chapati|phulka|paratha|parantha|naan|kulcha|puri|poori|bhature|bhatura|bread|toast|\bpav\b|\bbun\b|pasta|noodles|macaroni|maggi|sooji|suji|semolina|\brava\b|upma|dalia|daliya|seviyan|vermicelli|wheat|maida|biscuit|cake|pastry|cookie|burger|pizza|sandwich|samosa|kachori|momo|\broll\b|wrap|cutlet|thepla|barley|bhakri|khakhra|rusk/i;
const GLUTEN_FREE = /jowar|bajra|ragi|nachni|makki|makai|rice|besan|millet|buckwheat|kuttu|singhara|sabudana|amaranth|rajgira|gluten.?free/i;
const REFINED = /maida|naan|puri|poori|bhature|bhatura|bread|noodles|pasta|biryani|pulao|white rice|burger|pizza/i;
const HIGH_FIBRE_PROTEIN = /dal|moong|chana|rajma|chole|sprout|salad|sabzi|palak|methi|oats|ragi|jowar|bajra|nuts|almond|walnut|curd|egg|paneer|fish|chicken|soy|tofu|vegetable/i;
const IRON_FOODS = /palak|spinach|methi|beetroot|ragi|bajra|jowar|rajma|chana|chole|moong|masoor|soy|dates|egg|chicken|mutton|fish|pomegranate|sesame|\btil\b|sattu/i;
const POTASSIUM_FOODS = /banana|palak|spinach|beet|orange|guava|curd|coconut water|oats|sweet potato|tomato/i;
const KIDNEY_LIMIT = /banana|potato|tomato|spinach|palak|orange|nuts|almond|walnut|cashew|dry fruit|coconut water|rajma|beans/i;
const HEART_FRIENDLY = /oats|almond|walnut|flax|dal|rajma|chana|moong|fish|salmon|apple|guava|orange|sabzi|salad|vegetable|sprout/i;
const ACID_TRIGGER = /spicy|chilli|chili|schezwan|manchurian|vindaloo|pickle|coffee|\btea\b|chai|cola|soda|fried|pakora|samosa|tomato soup|lemon|orange/i;
const ACID_FRIENDLY = /banana|oats|curd|buttermilk|chaas|idli|khichdi|poha|dalia|papaya|watermelon|cucumber|apple/i;
const GOUT_FRIENDLY = /curd|buttermilk|chaas|fruit|apple|cherry|vegetable|salad/i;

type Foodish = { name: string; calories?: number; protein?: number; carbs?: number; fat?: number; tag?: string };

// Removes wording that would cause false alarms: buttermilk and plant milks are not "milk" for lactose rules;
// "no added sugar" / "unsalted" are not sugar / salt; lemon juice is not a sugary juice; stir-fried is not deep-fried;
// cottage cheese is paneer; custard apple and oyster mushroom are not custard / oysters.
const clean = (s: string) =>
  s
    .replace(/buttermilk/gi, "chaas")
    .replace(/\b(?:no|without|zero|less|low)(?: added)?[- ]sugar\b|sugar[- ]free|unsweetened/gi, "")
    .replace(/\b(?:unsalted|no[- ]salt|low[- ]salt|salt[- ]free)\b/gi, "")
    .replace(/cottage cheese/gi, "paneer")
    .replace(/\b(?:coconut|almond|soy|soya|oat|rice|cashew|plant|lactose[- ]free)\s+milk\b/gi, "plantdrink")
    .replace(/\b(?:lemon|lime|ginger|tomato|onion|garlic|amla|bottle gourd|lauki|karela|cucumber)\s+juice\b/gi, "")
    .replace(/\b(?:stir|air|pan|shallow)[- ]fr(?:ied|y)\b/gi, "sauteed")
    .replace(/oyster mushroom/gi, "mushroom")
    .replace(/custard apple/gi, "sitaphal");

/** First condition a piece of text (a food, dish or ingredient name) clearly breaks, or null. */
export function violatesConditions(text: string, ids: ConditionId[]): ConditionId | null {
  const t = clean(text);
  const has = (id: ConditionId) => ids.includes(id);
  if (has("gluten") && GLUTEN.test(t) && !GLUTEN_FREE.test(t)) return "gluten";
  if (has("lactose") && LACTOSE.test(t)) return "lactose";
  if (has("gout") && (RED_MEAT.test(t) || SEAFOOD.test(t))) return "gout";
  for (const id of ["diabetes", "pcos", "fattyliver"] as const) if (has(id) && SWEET.test(t)) return id;
  for (const id of ["hypertension", "heart", "kidney"] as const) if (has(id) && SALTY.test(t)) return id;
  for (const id of ["cholesterol", "heart", "fattyliver"] as const) if (has(id) && FRIED.test(t)) return id;
  return null;
}

/** For recommendations: is the food ruled out, and how much should its score move? */
export function judgeFood(food: Foodish, ids: ConditionId[]): { blocked: boolean; delta: number } {
  if (!ids.length) return { blocked: false, delta: 0 };
  if (violatesConditions(food.name, ids)) return { blocked: true, delta: 0 };

  const t = clean(food.name);
  const has = (id: ConditionId) => ids.includes(id);
  const cal = food.calories ?? 0;
  const carbs = food.carbs ?? 0;
  const fat = food.fat ?? 0;
  const protein = food.protein ?? 0;
  let d = 0;

  if (has("diabetes") || has("pcos")) {
    if (carbs > 45) d -= 3;
    if (REFINED.test(t)) d -= 2;
    if (/rice/i.test(t)) d -= 1;
    if (HIGH_FIBRE_PROTEIN.test(t)) d += 1.5;
  }
  if (has("obesity")) {
    if (cal > 300) d -= 2;
    if (FRIED.test(t)) d -= 4;
    if (SWEET.test(t)) d -= 4;
    if (fat > 15) d -= 2;
  }
  if (has("hypertension")) {
    if (POTASSIUM_FOODS.test(t)) d += 1.5;
    if (FRIED.test(t)) d -= 2;
  }
  if (has("cholesterol") || has("heart")) {
    if (SATFAT.test(t)) d -= 4;
    if (fat > 15) d -= 2;
    if (HEART_FRIENDLY.test(t)) d += 1.5;
  }
  if (has("fattyliver")) {
    if (SATFAT.test(t)) d -= 3;
    if (fat > 15) d -= 2;
    if (HIGH_FIBRE_PROTEIN.test(t)) d += 1;
  }
  if (has("anemia")) {
    if (IRON_FOODS.test(t)) d += 3;
    if (/iron/i.test(food.tag ?? "")) d += 3;
    if (/\btea\b|chai|coffee/i.test(t)) d -= 2;
  }
  if (has("kidney")) {
    if (protein > 20) d -= 2;
    if (KIDNEY_LIMIT.test(t)) d -= 2;
  }
  if (has("gout") && GOUT_FRIENDLY.test(t)) d += 1;
  if (has("acidity")) {
    if (ACID_TRIGGER.test(t)) d -= 2;
    if (ACID_FRIENDLY.test(t)) d += 1.5;
  }
  return { blocked: false, delta: d };
}
