export const APP_VERSION = "1.2.0";

type Bilingual = { en: string; hi: string };

export type ReleaseNote = {
  icon: string;
  title: Bilingual;
  body: Bilingual;
};

export const RELEASE_TITLE: Bilingual = {
  en: "What's new",
  hi: "क्या नया है",
};

export const RELEASE_NOTES: ReleaseNote[] = [
  {
    icon: "🍽️",
    title: { en: "Smarter meal plans", hi: "स्मार्ट मील प्लान" },
    body: {
      en: "Your pantry now becomes a full day of meals — Breakfast, Lunch, Evening and Dinner — with exact portions, timings and nutrition.",
      hi: "अब आपकी सामग्री से पूरे दिन का भोजन बनता है — नाश्ता, दोपहर, शाम और रात — सटीक मात्रा, समय और पोषण के साथ।",
    },
  },
  {
    icon: "📊",
    title: { en: "Day total vs target", hi: "आज का कुल बनाम लक्ष्य" },
    body: {
      en: "See how your plan adds up against your calorie, protein, carb and fat goals, with honest tips when your items fall short.",
      hi: "देखें कि आपका प्लान कैलोरी, प्रोटीन, कार्ब्स और फैट के लक्ष्य से कितना मेल खाता है, और कमी होने पर सुझाव पाएं।",
    },
  },
  {
    icon: "🥗",
    title: { en: "Diet-safe plans", hi: "डाइट के अनुसार प्लान" },
    body: {
      en: "Vegetarian, Vegan and Eggetarian diets are strictly respected. Unsuitable items are skipped and you're told why.",
      hi: "शाकाहारी, वीगन और एगेटेरियन डाइट का पूरा ध्यान रखा जाता है। अनुपयुक्त सामग्री छोड़ दी जाती है और कारण बताया जाता है।",
    },
  },
  {
    icon: "👩‍🍳",
    title: { en: "Tap to cook", hi: "टैप करें और बनाएं" },
    body: {
      en: "Tap any dish in your plan to see step-by-step recipe instructions.",
      hi: "अपने प्लान की किसी भी डिश पर टैप करें और रेसिपी के स्टेप देखें।",
    },
  },
  {
    icon: "✅",
    title: { en: "Item check", hi: "सामग्री की जाँच" },
    body: {
      en: "Items you add are verified as real foods, so your plans stay accurate.",
      hi: "आप जो सामग्री जोड़ते हैं उसकी जाँच होती है कि वह असली खाद्य पदार्थ है, ताकि प्लान सही रहें।",
    },
  },
  {
    icon: "⚡",
    title: { en: "Faster and more reliable", hi: "तेज़ और भरोसेमंद" },
    body: {
      en: "Quicker AI responses and fixes for the Meal Plan page.",
      hi: "AI के जवाब अब तेज़ हैं और मील प्लान पेज की समस्याएँ ठीक की गई हैं।",
    },
  },
];
