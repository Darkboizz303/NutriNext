// English / Hindi text for the recipe feature. English text is the key, like the rest of the app (see i18n.ts).
import type { Lang } from "./i18n";
import { RECIPE_REASONS } from "./recipe-food.ts";

const R = RECIPE_REASONS;

export const RECIPE_HINDI: Record<string, string> = {
  "See the recipe": "रेसिपी देखें",
  "Recipe": "रेसिपी",
  "Writing your recipe…": "आपकी रेसिपी लिखी जा रही है…",
  "Prep {n} min": "तैयारी {n} मिनट",
  "Cook {n} min": "पकाना {n} मिनट",
  "Serves {n}": "{n} लोगों के लिए",
  "Easy": "आसान",
  "Medium": "मध्यम",
  "Hard": "कठिन",
  "Ingredients": "सामग्री",
  "Method": "विधि",
  "Tips": "सुझाव",
  "Good for you": "आपके लिए फ़ायदेमंद",
  "AI-written recipe. Check the ingredients against any allergies or health advice you follow.":
    "यह रेसिपी AI ने लिखी है। अपनी एलर्जी या स्वास्थ्य सलाह के अनुसार सामग्री जाँच लें।",
  "Try again": "फिर कोशिश करें",
  "+ Log this meal": "+ यह भोजन जोड़ें",
  "Couldn't load the recipe": "रेसिपी लोड नहीं हो सकी",
  [R.noKey]: "रेसिपी अभी सेट नहीं है (GEMINI_API_KEY मौजूद नहीं)।",
  [R.providerLimit]: "अभी बहुत ज़्यादा अनुरोध हैं — कृपया एक मिनट बाद फिर कोशिश करें।",
  [R.keyRejected]: "रेसिपी अभी उपलब्ध नहीं है (API कुंजी अस्वीकार हुई)।",
  [R.badRequest]: "हम इस भोजन की रेसिपी नहीं बना सके। कृपया फिर कोशिश करें।",
  [R.blocked]: "हम इस भोजन की रेसिपी नहीं बना सके।",
  [R.badAnswer]: "AI की लिखी रेसिपी पढ़ी नहीं जा सकी। कृपया फिर कोशिश करें।",
  [R.network]: "रेसिपी लोड नहीं हो सकी। कनेक्शन जाँचें और फिर कोशिश करें।",
  [R.noModel]: "इस API कुंजी के लिए अभी कोई AI मॉडल उपलब्ध नहीं है। GEMINI_MODEL में ऐसा मॉडल सेट करें जिसे आपकी कुंजी चला सके।",
  [R.busy]: "AI सेवा अभी व्यस्त है। कृपया थोड़ी देर बाद फिर कोशिश करें।",
  [R.burst]: "थोड़े समय में बहुत ज़्यादा रेसिपी अनुरोध हुए — कृपया कुछ मिनट रुककर फिर कोशिश करें।",
  [R.daily]: "आज की रेसिपी सीमा पूरी हो गई। कृपया कल फिर कोशिश करें।",
};

/** Translates recipe-feature text. `vars` fills placeholders like {n}. English is returned as is. */
export function rt(lang: Lang, key: string, vars?: Record<string, string | number>): string {
  let text = lang === "Hindi" ? (RECIPE_HINDI[key] ?? key) : key;
  if (vars) for (const [k, v] of Object.entries(vars)) text = text.split(`{${k}}`).join(String(v));
  return text;
}
