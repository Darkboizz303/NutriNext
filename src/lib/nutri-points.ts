// Pure helpers and shop catalog for the Nutri Points system.

export type BadgeId = "silver-badge" | "gold-badge" | "platinum-badge" | "diamond-badge";
export type ShopItemId = BadgeId | "streak-saver";

export type ShopItem = {
  id: ShopItemId;
  name: string;
  nameHi: string;
  price: number;
  kind: "badge" | "consumable";
  description: string;
  descriptionHi: string;
};

export const BADGE_IDS: readonly BadgeId[] = [
  "silver-badge",
  "gold-badge",
  "platinum-badge",
  "diamond-badge",
];

export const SHOP_ITEMS: readonly ShopItem[] = [
  {
    id: "silver-badge",
    name: "Silver Badge",
    nameHi: "सिल्वर बैज",
    price: 500,
    kind: "badge",
    description: "Shining silver medal shown on Leaderboards & Settings.",
    descriptionHi: "लीडरबोर्ड और सेटिंग्स पर दिखने वाला चमकदार सिल्वर मेडल।",
  },
  {
    id: "gold-badge",
    name: "Golden Badge",
    nameHi: "गोल्डन बैज",
    price: 1000,
    kind: "badge",
    description: "Prestigious golden crest to show off your consistency.",
    descriptionHi: "आपकी नियमितता दिखाने वाला शानदार गोल्डन मेडल।",
  },
  {
    id: "platinum-badge",
    name: "Platinum Badge",
    nameHi: "प्लैटिनम बैज",
    price: 2000,
    kind: "badge",
    description: "Gleaming platinum emblem for dedicated trackers.",
    descriptionHi: "समर्पित उपयोगकर्ताओं के लिए चमकता प्लैटिनम बैज।",
  },
  {
    id: "diamond-badge",
    name: "Diamond Badge",
    nameHi: "डायमंड बैज",
    price: 5000,
    kind: "badge",
    description: "The ultimate crystalline diamond badge of mastery.",
    descriptionHi: "मास्टरी का सर्वोच्च क्रिस्टल डायमंड बैज।",
  },
  {
    id: "streak-saver",
    name: "Streak Saver",
    nameHi: "स्ट्रीक सेवर",
    price: 1000,
    kind: "consumable",
    description: "1 use · Protects your streak on a day when it breaks.",
    descriptionHi: "1 उपयोग · स्ट्रीक टूटने वाले दिन आपकी स्ट्रीक बचाता है।",
  },
];

export const isBadgeId = (v: unknown): v is BadgeId =>
  typeof v === "string" && (BADGE_IDS as readonly string[]).includes(v);

export function getShopItem(id: ShopItemId): ShopItem {
  return SHOP_ITEMS.find((i) => i.id === id) ?? SHOP_ITEMS[0];
}

/**
 * Daily streak Nutri Points:
 * - Days 1..7: 50, 60, 70, 80, 90, 100, 110 (+10/day)
 * - Week 2 (Days 8..14): +15/day
 * - Each new week after that: daily increment increases by +5 (+20/day for days 15..21, +25/day for 22..28, etc.)
 */
export function streakPointsForDay(day: number): number {
  if (!Number.isFinite(day) || day < 1) return 0;
  const d = Math.floor(day);
  if (d <= 7) return 50 + (d - 1) * 10;
  let pts = 110;
  for (let k = 8; k <= d; k++) {
    const weekAfterFirst = Math.floor((k - 8) / 7);
    pts += 15 + weekAfterFirst * 5;
  }
  return pts;
}

/**
 * Daily score Nutri Points:
 * - Logging at least one meal today: +5
 * - Reaching 70+ daily score: +10 (on top of +5)
 * - Reaching above 80 daily score (> 80): +15 (replaces the +10 tier)
 * - Reaching 90+ daily score (>= 90): +20 (replaces the +15 tier)
 */
export function dailyScorePointsBreakdown(hasLoggedMeal: boolean, dailyScore: number): {
  mealPoints: number;
  scoreBonus: number;
  total: number;
  tierLabel: string;
} {
  const mealPoints = hasLoggedMeal ? 5 : 0;
  let scoreBonus = 0;
  let tierLabel = "No meal logged";

  if (dailyScore >= 90) {
    scoreBonus = 20;
    tierLabel = "90+ Daily Score";
  } else if (dailyScore > 80) {
    scoreBonus = 15;
    tierLabel = "Above 80 Daily Score";
  } else if (dailyScore >= 70) {
    scoreBonus = 10;
    tierLabel = "70+ Daily Score";
  } else if (hasLoggedMeal) {
    tierLabel = "Meal logged";
  }

  return { mealPoints, scoreBonus, total: mealPoints + scoreBonus, tierLabel };
}

export type Rank1State = { score: boolean; streak: boolean };
export const LEADERBOARD_TOP1_POINTS = 100;

/**
 * Awards +100 once per leaderboard when the user reaches #1.
 * Staying at #1 awards nothing more; dropping below #1 and climbing back to #1 awards +100 again.
 */
export function evaluateRank1Change(
  claimed: Rank1State,
  current: Rank1State,
): {
  next: Rank1State;
  awarded: number;
  newlyWon: ("score" | "streak")[];
} {
  const newlyWon: ("score" | "streak")[] = [];
  if (current.score && !claimed.score) newlyWon.push("score");
  if (current.streak && !claimed.streak) newlyWon.push("streak");
  return {
    next: { score: current.score, streak: current.streak },
    awarded: newlyWon.length * LEADERBOARD_TOP1_POINTS,
    newlyWon,
  };
}
