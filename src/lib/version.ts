export const APP_VERSION = "1.32.0";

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
    icon: "🥗",
    title: { en: "Smarter food picks", hi: "स्मार्ट फ़ूड सुझाव" },
    body: {
      en: "Recommended foods are now computed by AI perfectly matching your goals and needs, the time of day and what you already ate, each with a short reason why.",
      hi: "अब AI आपके लक्ष्यों और ज़रूरतों, दिन के समय और आपके द्वारा पहले खाए गए भोजन के आधार पर सबसे उपयुक्त खाद्य पदार्थों की सिफारिश करता है। हर सुझाव के साथ एक छोटा-सा कारण भी दिया जाता है।",
    },
  },
  {
    icon: "☁️",
    title: { en: "Your data on every device", hi: "हर डिवाइस पर आपका डेटा" },
    body: {
      en: "Sign in with Google or email on any device and your profile, meals, streak and settings come right back. Changes sync automatically.",
      hi: "किसी भी डिवाइस पर Google या ईमेल से साइन इन करें और आपकी प्रोफ़ाइल, मील, स्ट्रीक और सेटिंग्स वापस आ जाएँगी। बदलाव अपने-आप सिंक होते हैं।",
    },
  },
  {
    icon: "🔒",
    title: { en: "Real log out", hi: "असली लॉग आउट" },
    body: {
      en: "Logging out now truly signs you out and clears the device, so your data stays private and never mixes with another account.",
      hi: "अब लॉग आउट करने पर आप सच में साइन आउट होते हैं और डिवाइस साफ़ हो जाता है, ताकि आपका डेटा निजी रहे और किसी दूसरे अकाउंट से न मिले।",
    },
  },
  {
    icon: "🔎",
    title: { en: "AI Recipe Finder", hi: "AI रेसिपी फ़ाइंडर" },
    body: {
      en: "Type any dish on the Plan page and get a complete recipe, even one that isn't in your meal plan.",
      hi: "प्लान पेज पर कोई भी डिश लिखें और पूरी रेसिपी पाएँ, चाहे वह आपके मील प्लान में न हो।",
    },
  },
  {
    icon: "🎬",
    title: { en: "Visual recipes with video", hi: "वीडियो के साथ विज़ुअल रेसिपी" },
    body: {
      en: "Photos, step-by-step pictures, a cooking video for each part of the meal, plus prep time, cook time, difficulty and calories.",
      hi: "फ़ोटो, स्टेप-बाय-स्टेप तस्वीरें, मील के हर हिस्से का कुकिंग वीडियो, साथ में तैयारी और पकाने का समय, कठिनाई और कैलोरी।",
    },
  },
  {
    icon: "➕",
    title: { en: "Add several foods at once", hi: "एक साथ कई खाने जोड़ें" },
    body: {
      en: "In Add a meal, pick typical foods for that meal, set quantities and log them all in one tap.",
      hi: "मील जोड़ते समय उस मील के आम खाने चुनें, मात्रा सेट करें और एक टैप में सब लॉग करें।",
    },
  },
  {
    icon: "🍽️",
    title: { en: "Real dish names in meal plans", hi: "मील प्लान में असली डिश के नाम" },
    body: {
      en: "Plans now suggest well-known dishes with their proper names, so recipes and videos are easy to find.",
      hi: "प्लान अब जानी-पहचानी डिश उनके सही नामों के साथ सुझाते हैं, ताकि रेसिपी और वीडियो आसानी से मिलें।",
    },
  },
];
