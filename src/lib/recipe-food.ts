// Shared (browser + server) types and messages for the "See the recipe" feature.

export const RECIPE_DIFFICULTY = ["Easy", "Medium", "Hard"] as const;
export type RecipeDifficulty = (typeof RECIPE_DIFFICULTY)[number];

export type RecipeIngredient = { name: string; amount: string };

export type RecipeData = {
  title: string;
  description: string;
  servings: number;
  prepMinutes: number;
  cookMinutes: number;
  difficulty: RecipeDifficulty;
  ingredients: RecipeIngredient[];
  steps: string[];
  tips: string[];
  healthNote: string;
};

export type RecipeResult = { ok: true; recipe: RecipeData } | { ok: false; reason: string };

// English messages. Hindi versions live in recipe-i18n.ts, keyed by these exact strings.
export const RECIPE_REASONS = {
  noKey: "Recipes aren't set up yet (missing GEMINI_API_KEY).",
  providerLimit: "Too many requests right now — please try again in a minute.",
  keyRejected: "Recipes aren't available right now (the API key was rejected).",
  badRequest: "We couldn't create a recipe for this food. Please try again.",
  blocked: "We couldn't create a recipe for this food.",
  badAnswer: "We couldn't read the recipe the AI wrote. Please try again.",
  network: "Couldn't load the recipe. Check your connection and try again.",
  noModel: "No AI model is available for this API key right now. Set GEMINI_MODEL to a model your key can use.",
  busy: "The AI service is busy right now. Please try again in a moment.",
  burst: "Too many recipe requests in a short time — please wait a few minutes and try again.",
  daily: "You've reached today's recipe limit. Please try again tomorrow.",
} as const;
