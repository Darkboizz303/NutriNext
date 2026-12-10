// English / Hindi text for the photo meal feature. English text is the key, like the rest of the app (see i18n.ts).
import type { Lang } from "./i18n";
import { PHOTO_REASONS, type PhotoUnit } from "./photo-food.ts";

const R = PHOTO_REASONS;

export const PHOTO_HINDI: Record<string, string> = {
  // Dialog
  "Add a meal with a photo": "फ़ोटो से भोजन जोड़ें",
  "Take or choose a photo of your food. AI will spot what's on the plate and estimate its calories and nutrition. You can review everything before it's added.":
    "अपने खाने की फ़ोटो लें या चुनें। AI पहचानेगा कि थाली में क्या है और उसकी कैलोरी व पोषण का अनुमान लगाएगा। जोड़ने से पहले आप सब कुछ जाँच सकते हैं।",
  "Take photo": "फ़ोटो लें",
  "Choose from gallery": "गैलरी से चुनें",
  "Analysing your meal…": "आपके भोजन का विश्लेषण हो रहा है…",
  "Preparing photo…": "फ़ोटो तैयार हो रही है…",
  "Couldn't scan that photo": "फ़ोटो स्कैन नहीं हो सकी",
  "We found {n} item": "हमें {n} आइटम मिला",
  "We found {n} items": "हमें {n} आइटम मिले",
  "Add to": "इसमें जोड़ें",
  "Portion": "मात्रा",
  "Food name": "खाने का नाम",
  "Remove {name}": "{name} हटाएँ",
  "Estimate may be off — please check the portion.": "अनुमान गलत हो सकता है — कृपया मात्रा जाँच लें।",
  "AI estimates can be off — check the portion above before adding.": "AI के अनुमान थोड़े अलग हो सकते हैं — जोड़ने से पहले ऊपर मात्रा जाँच लें।",
  "Add {n} item · {kcal} kcal": "{n} आइटम जोड़ें · {kcal} kcal",
  "Add {n} items · {kcal} kcal": "{n} आइटम जोड़ें · {kcal} kcal",
  "Try another photo": "दूसरी फ़ोटो आज़माएँ",
  "No items left. Try another photo to start again.": "कोई आइटम नहीं बचा। दोबारा शुरू करने के लिए दूसरी फ़ोटो आज़माएँ।",
  "Not quite right? Tell us what it is": "सही नहीं लगा? बताइए यह क्या है",
  "e.g. paneer butter masala, homemade": "उदा. पनीर बटर मसाला, घर का बना",
  "Re-scan": "दोबारा स्कैन करें",
  "{n} item ({kcal} kcal) added to {meal}": "{n} आइटम ({kcal} kcal) {meal} में जोड़ा गया",
  "{n} items ({kcal} kcal) added to {meal}": "{n} आइटम ({kcal} kcal) {meal} में जोड़े गए",
  // Fast mode / eating window
  "Photo meal logging is unavailable during Fast Mode. Undo the fast before adding food.": "फ़ास्ट मोड में फ़ोटो से भोजन जोड़ना उपलब्ध नहीं है। भोजन जोड़ने से पहले फ़ास्ट पूर्ववत करें।",
  "You're fasting today — meals can't be logged.": "आज आपका व्रत है — भोजन लॉग नहीं हो सकता।",
  "Fast Mode is active. Undo the fast before adding these foods.": "फ़ास्ट मोड चालू है। ये खाद्य पदार्थ जोड़ने से पहले फ़ास्ट पूर्ववत करें।",
  "You're in your fasting window. Eating opens at {time}.": "आप अपनी फ़ास्टिंग विंडो में हैं। खाने का समय {time} पर शुरू होगा।",
  "You can add these foods once it opens.": "समय शुरू होने पर आप इन्हें जोड़ सकते हैं।",
  // Picking / preparing errors
  "Please choose a photo (JPG, PNG or WebP).": "कृपया एक फ़ोटो चुनें (JPG, PNG या WebP)।",
  "That photo is too large to prepare. Choose an image under 20 MB.": "यह फ़ोटो तैयार करने के लिए बहुत बड़ी है। 20 MB से छोटी इमेज चुनें।",
  "We couldn't prepare that image. Try a clear JPG, PNG, or WebP photo.": "हम यह इमेज तैयार नहीं कर सके। साफ़ JPG, PNG या WebP फ़ोटो आज़माएँ।",
  "We couldn't scan this photo right now. Check your connection and try again.": "अभी यह फ़ोटो स्कैन नहीं हो सकी। कनेक्शन जाँचें और फिर कोशिश करें।",
  // Meals screen button
  "Add with a Photo": "फ़ोटो से जोड़ें",
  "Snap your food — AI finds the calories & nutrition": "खाने की फ़ोटो लें — AI कैलोरी और पोषण बताएगा",
  // Units
  "unit:piece": "पीस",
  "unit:slice": "स्लाइस",
  "unit:bowl": "कटोरा",
  "unit:katori": "कटोरी",
  "unit:plate": "प्लेट",
  "unit:cup": "कप",
  "unit:glass": "गिलास",
  "unit:spoon": "चम्मच",
  "unit:serving": "सर्विंग",
  // Server messages
  [R.noKey]: "फ़ोटो स्कैनिंग अभी सेट नहीं है (GEMINI_API_KEY मौजूद नहीं)।",
  [R.providerLimit]: "अभी बहुत ज़्यादा अनुरोध हैं — कृपया एक मिनट बाद फिर कोशिश करें।",
  [R.keyRejected]: "फ़ोटो स्कैनिंग अभी उपलब्ध नहीं है (API कुंजी अस्वीकार हुई)।",
  [R.badPhoto]: "यह फ़ोटो प्रोसेस नहीं हो सकी। कोई दूसरी फ़ोटो आज़माएँ।",
  [R.blocked]: "यह फ़ोटो जाँची नहीं जा सकी। कोई दूसरी फ़ोटो आज़माएँ।",
  [R.unreadable]: "हम यह फ़ोटो पढ़ नहीं सके। ज़्यादा साफ़ फ़ोटो आज़माएँ।",
  [R.tooComplex]: "इस फ़ोटो में एक साथ पढ़ने के लिए बहुत कुछ है। कम चीज़ों की नज़दीक से ली गई फ़ोटो आज़माएँ।",
  [R.badAnswer]: "AI का जवाब पढ़ा नहीं जा सका। कृपया दूसरी फ़ोटो आज़माएँ।",
  [R.noFood]: "इस फ़ोटो में हमें कोई खाना नहीं दिखा। ज़्यादा साफ़ और नज़दीक की फ़ोटो आज़माएँ।",
  [R.network]: "फ़ोटो स्कैनिंग विफल रही। कनेक्शन जाँचें और फिर कोशिश करें।",
  [R.noModel]: "इस API कुंजी के लिए अभी कोई AI मॉडल उपलब्ध नहीं है। GEMINI_MODEL में ऐसा मॉडल सेट करें जिसे आपकी कुंजी चला सके।",
  [R.busy]: "AI सेवा अभी व्यस्त है। कृपया थोड़ी देर बाद फिर कोशिश करें।",
  [R.burst]: "थोड़े समय में बहुत ज़्यादा स्कैन हुए — कृपया कुछ मिनट रुककर फिर कोशिश करें।",
  [R.dailyAnon]: "आज के मुफ़्त फ़ोटो स्कैन पूरे हो गए। और स्कैन के लिए साइन इन करें, या कल फिर कोशिश करें।",
  [R.dailyUser]: "आज की फ़ोटो स्कैन सीमा पूरी हो गई। कृपया कल फिर कोशिश करें।",
  [R.dailyGlobal]: "आज फ़ोटो स्कैनिंग पर बहुत भीड़ है। कृपया कल फिर कोशिश करें।",
};

/** Translates photo-feature text. `vars` fills placeholders like {n}. English is returned as is. */
export function pt(lang: Lang, key: string, vars?: Record<string, string | number>): string {
  let text = lang === "Hindi" ? (PHOTO_HINDI[key] ?? key) : key;
  if (vars) for (const [k, v] of Object.entries(vars)) text = text.split(`{${k}}`).join(String(v));
  return text;
}

/** Name of a portion unit. English uses the AI's own word (e.g. "burger"); Hindi uses the common unit name. */
export function unitLabel(lang: Lang, unit: PhotoUnit, unitName: string): string {
  return lang === "Hindi" ? PHOTO_HINDI[`unit:${unit}`] ?? unitName : unitName;
}
