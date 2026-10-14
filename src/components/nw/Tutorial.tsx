import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouterState } from "@tanstack/react-router";
import { Sparkles, X } from "lucide-react";
import { useApp } from "@/state/AppState";
import { useCloudProfile } from "@/hooks/use-cloud-profile";
import { playNotify, playSuccess } from "@/lib/sounds";

/**
 * Guided tutorial.
 * Each step: the screen dims, the instruction "types" itself at the top, then the screen goes back to
 * normal so the user can do the thing. The tutorial moves on by itself when they've done it.
 * It starts automatically ONCE, for brand-new users at onboarding (the moment it starts it is marked as seen,
 * so it never pops up again on its own, even if they leave halfway). It can be replayed from Settings.
 */

const KEY = "nutrinext:tutorial"; // "done" = already shown, never start automatically again

const runningRef = { current: false };
/** True while the tutorial is on screen (the What's New popup waits for it). */
export const isTutorialRunning = () => runningRef.current;

const store = {
  get(): string | null {
    try { return localStorage.getItem(KEY); } catch { return null; }
  },
  set(v: string) {
    try { localStorage.setItem(KEY, v); } catch { /* ignore */ }
  },
};

type Bi = { en: string; hi: string };
type Ctx = { path: string; user: boolean; logs: number; baseline: number };

type Step = {
  id: string;
  kind: "action" | "info";
  route?: string; // only shown on this page
  target?: string; // data-tour element highlighted while the text types
  actionTarget?: string; // data-tour element that pulses while the user does the action
  text: Bi;
  hint?: Bi; // short reminder shown in the top pill while the user acts
  done?: (c: Ctx) => boolean; // action finished?
};

const STEPS: Step[] = [
  {
    id: "details",
    kind: "action",
    target: "onboarding-form",
    actionTarget: "onboarding-submit",
    text: {
      en: "Welcome to NutriNext! 👋 Let's start with you. Fill in your name, age, height, weight and goal, then tap “Get Started”.",
      hi: "NutriNext में आपका स्वागत है! 👋 सबसे पहले अपनी जानकारी भरें — नाम, उम्र, कद, वज़न [...]",
    },
    hint: { en: "Fill in your details, then tap “Get Started”", hi: "जानकारी भरें, फिर “Get Started” दबाएँ" },
    done: (c) => c.user,
  },
  {
    id: "go-meals",
    kind: "action",
    target: "nav-/meals",
    text: {
      en: "Awesome! Now let's log your first meal. Tap “Daily Meal” in the bottom bar.",
      hi: "बहुत बढ़िया! अब अपना पहला मील लॉग करते हैं। नीचे के बार में चमकते हुए “Daily Meal” बटन पर टैप करें।",
    },
    hint: { en: "Tap “Daily Meal” below", hi: "नीचे “Daily Meal” पर टैप करें" },
    done: (c) => c.path === "/meals",
  },
  {
    id: "add-meal",
    kind: "action",
    route: "/meals",
    target: "add-meal",
    text: {
      en: "Tap “Add a Meal”, search for something you ate (try “Dal”) and tap the + to add it.",
      hi: "“Add a Meal” पर टैप करें, जो खाया है उसे खोजें (जैसे “Dal”) और + दबाकर जोड़ें।",
    },
    hint: { en: "Tap “Add a Meal”, then + on a food you ate today", hi: "“Add a Meal” फिर आज आपने जो खाना खाया है, उस पर + लगाएँ[...]" },
    done: (c) => c.logs > c.baseline,
  },
  {
    id: "go-home",
    kind: "action",
    target: "nav-/",
    text: {
      en: "Your meal is saved! Tap “Home” to see how it counts toward today's nutrition.",
      hi: "आपका मील सेव हो गया! आज के पोषण में यह कैसे गिना गया, देखने के लिए नीचे “Home” पर टैप करें।",
    },
    hint: { en: "Tap “Home” below", hi: "नीचे “Home” पर टैप करें" },
    done: (c) => c.path === "/",
  },
  {
    id: "overview",
    kind: "info",
    route: "/",
    target: "home-overview",
    text: {
      en: "This is your Daily Overview: calories, protein, carbs, fat and water. Scroll down to see your Daily Nutrition Score too.",
      hi: "यह है आपका Daily Overview — कैलोरी, प्रोटीन, कार्ब्स, फैट और पानी। नीचे स्क्रॉल क[...]",
    },
  },
  {
    id: "go-status",
    kind: "action",
    target: "nav-/insights",
    text: {
      en: "Want the bigger picture? Tap “Status” to see your weekly stats.",
      hi: "पूरी तस्वीर देखनी है? साप्ताहिक आँकड़े देखने के लिए नीचे “Status” पर टैप करें।",
    },
    hint: { en: "Tap “Status” below", hi: "नीचे “Status” पर टैप करें" },
    done: (c) => c.path === "/insights",
  },
  {
    id: "status",
    kind: "info",
    route: "/insights",
    target: "insights-chart",
    text: {
      en: "Here are your calories for the last 7 days and today's macro split. Check in daily to build your streak! 🔥",
      hi: "यहाँ पिछले 7 दिनों की कैलोरी और आज का मैक्रो ब्रेकडाउन है। रोज़ चेक करे�[...]",
    },
  },
  {
    id: "go-settings",
    kind: "action",
    target: "nav-/settings",
    text: {
      en: "Last stop! Tap “Profile” to open your settings.",
      hi: "आख़िरी पड़ाव! सेटिंग्स खोलने के लिए नीचे “Profile” पर टैप करें।",
    },
    hint: { en: "Tap “Profile” below", hi: "नीचे “Profile” पर टैप करें" },
    done: (c) => c.path === "/settings",
  },
  {
    id: "settings",
    kind: "info",
    route: "/settings",
    target: "settings-replay",
    text: {
      en: "Change your diet, calorie goal, theme and language here, and replay this tutorial any time from this button. You're all set, enjoy! 🎉",
      hi: "यहाँ आप डाइट, कैलोरी लक्ष्य, थीम और भाषा बदल सकते हैं — और इसी बटन से यह ट[...]",
    },
  },
];

/* ------------------------------------------------------------------ */

type TutorialApi = { startTutorial: () => void };
const TutorialContext = createContext<TutorialApi>({ startTutorial: () => {} });

/** Used by Settings to replay the tutorial. */
export const useTutorial = () => useContext(TutorialContext);

function graphemes(text: string): string[] {
  try {
    const Seg = (Intl as unknown as { Segmenter?: new (l?: string, o?: { granularity: string }) => { segment(s: string): Iterable<{ segment: string }> } }).Segmenter;
    if (Seg) return Array.from(new Seg(undefined, { granularity: "grapheme" }).segment(text), (s) => s.segment);
  } catch { /* fall through */ }
  return Array.from(text);
}

/** Types the text out one letter at a time. */
function useTypewriter(text: string, active: boolean, speed = 28) {
  const chars = useMemo(() => graphemes(text), [text]);
  const [n, setN] = useState(0);
  useEffect(() => {
    setN(0);
    if (!active) return;
    const id = setInterval(() => {
      setN((c) => {
        if (c >= chars.length) { clearInterval(id); return c; }
        return c + 1;
      });
    }, speed);
    return () => clearInterval(id);
  }, [chars, active, speed]);
  return {
    shown: chars.slice(0, n).join(""),
    done: n >= chars.length,
    finish: () => setN(chars.length),
  };
}

/** Follows a [data-tour] element on screen (handles scrolling and layout changes). */
function useTargetRect(name: string | undefined, enabled: boolean) {
  const [rect, setRect] = useState<DOMRect | null>(null);
  useEffect(() => {
    if (!name || !enabled) { setRect(null); return; }
    let raf = 0;
    let last = "";
    const tick = () => {
      const el = document.querySelector(`[data-tour="${name}"]`) as HTMLElement | null;
      if (el) {
        const r = el.getBoundingClientRect();
        const key = `${Math.round(r.x)}|${Math.round(r.y)}|${Math.round(r.width)}|${Math.round(r.height)}`;
        if (key !== last) { last = key; setRect(r); }
      } else if (last !== "") {
        last = "";
        setRect(null);
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [name, enabled]);
  return rect;
}

function Pill({ text, onSkip, hi }: { text: string; onSkip: () => void; hi: boolean }) {
  return (
    <div className="pointer-events-auto fixed left-1/2 top-3 z-[1001] flex w-[calc(100%-24px)] max-w-[456px] -translate-x-1/2 items-center gap-2 rounded-full border border-leaf/40 bg-card/95 px-3 py-2">
      <Sparkles className="h-3.5 w-3.5 shrink-0 text-leaf" />
      <span className="flex-1 leading-tight">{text}</span>
      <button onClick={onSkip} className="shrink-0 rounded-full p-1 text-muted-foreground hover:text-foreground" aria-label={hi ? "ट्यूटोरियल छोड़ें" : "Skip tutorial"}>
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function TutorialLayer(props: {
  step: Step;
  index: number;
  total: number;
  hi: boolean;
  onRoute: boolean;
  phase: "intro" | "play";
  setPhase: (p: "intro" | "play") => void;
  onNext: () => void;
  onSkip: () => void;
}) {
  const { step, index, total, hi, onRoute, phase, setPhase, onNext, onSkip } = props;
  const text = hi ? step.text.hi : step.text.en;
  const typing = useTypewriter(text, onRoute && phase === "intro");
  const targetName = phase === "intro" ? step.target : step.actionTarget ?? step.target;
  const rect = useTargetRect(targetName, onRoute);

  // bring the highlighted element into view
  useEffect(() => {
    if (!onRoute || !step.target) return;
    const t = setTimeout(() => {
      const el = document.querySelector(`[data-tour="${step.target}"]`) as HTMLElement | null;
      el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }, 150);
    return () => clearTimeout(t);
  }, [onRoute, step.target]);

  // soft chime when a step's text starts
  useEffect(() => {
    if (onRoute) playNotify();
  }, [onRoute]);

  // action steps: after the text has typed out, give the screen back to the user
  useEffect(() => {
    if (!onRoute || step.kind !== "action" || phase !== "intro" || !typing.done) return;
    const t = setTimeout(() => setPhase("play"), 1200);
    return () => clearTimeout(t);
  }, [onRoute, step.kind, phase, typing.done, setPhase]);

  if (!onRoute) {
    return <Pill hi={hi} onSkip={onSkip} text={hi ? "ट्यूटोरियल रुका है — जारी रखने के लिए वापस जाएँ" : "Tutorial paused — return to the step to continue"} />;
  }

  const pad = 8;
  const spot = rect
    ? { left: rect.left - pad, top: rect.top - pad, width: rect.width + pad * 2, height: rect.height + pad * 2 }
    : null;

  const onDim = () => {
    if (!typing.done) typing.finish();
    else if (step.kind === "action") setPhase("play");
  };

  return (
    <>
      {phase === "intro" && (
        <div className="pointer-events-auto fixed inset-0 z-[1000]" onClick={onDim}>
          {!spot && <div className="absolute inset-0 bg-black/60" />}
        </div>
      )}

      {spot && (
        <div
          className={`pointer-events-none fixed z-[1000] rounded-2xl border-2 transition-all duration-500 ease-out ${
            phase === "intro" ? "border-white/90" : "animate-pulse border-leaf"
          }`}
          style={{
            ...spot,
            boxShadow: phase === "intro" ? "0 0 0 100vmax rgba(0,0,0,0.6)" : "0 0 0 0 rgba(0,0,0,0)",
          }}
        />
      )}

      {phase === "intro" ? (
        <div className="pointer-events-auto fixed left-1/2 top-3 z-[1001] w-[calc(100%-24px)] max-w-[456px] -translate-x-1/2 rounded-2xl border-2 border-leaf bg-card p-4 shadow-[0_0_0_4px_rgba(46,134,82,0.06)]">
          <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-leaf">
            <Sparkles className="h-3.5 w-3.5" />
            {hi ? "ट्यूटोरियल" : "TUTORIAL"} · {index + 1}/{total}
          </div>
          <p className="relative text-[15px] leading-snug">
            {/* invisible copy reserves the final height so the card doesn't jump while typing */}
            <span className="invisible">{text}</span>
            <span className="absolute inset-0">
              {typing.shown}
              <span className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] animate-pulse bg-leaf" />
            </span>
          </p>
          <div className="mt-3 flex items-center justify-between gap-3">
            <button onClick={onSkip} className="text-xs text-muted-foreground underline-offset-2 hover:underline">
              {hi ? "छोड़ें" : "Skip tutorial"}
            </button>
            {!typing.done ? (
              <span className="text-[11px] text-muted-foreground">{hi ? "तेज़ करने के लिए टैप करें" : "Tap anywhere to speed up"}</span>
            ) : step.kind === "info" ? (
              <button onClick={onNext} className="rounded-xl bg-leaf px-4 py-1.5 text-sm font-semibold text-primary-foreground active:scale-95">
                {index === total - 1 ? (hi ? "समाप्त" : "Finish") : hi ? "आगे" : "Next"}
              </button>
            ) : (
              <span className="text-[11px] text-muted-foreground">{hi ? "अब आपकी बारी…" : "Your turn…"}</span>
            )}
          </div>
        </div>
      ) : (
        <Pill hi={hi} onSkip={onSkip} text={step.hint ? (hi ? step.hint.hi : step.hint.en) : text} />
      )}
    </>
  );
}

export function TutorialProvider({ children }: { children: ReactNode }) {
  const app = useApp();
  const appRef = useRef(app);
  appRef.current = app;
  const path = useRouterState({ select: (s) => s.location.pathname });
  const hi = app.language === "Hindi";
  const { restoring } = useCloudProfile();

  const [idx, setIdx] = useState<number | null>(null);
  const [phase, setPhase] = useState<"intro" | "play">("intro");
  const baseline = useRef(0);

  const idxRef = useRef<number | null>(null);
  useEffect(() => { idxRef.current = idx; runningRef.current = idx !== null; }, [idx]);

  const finish = useCallback((celebrate: boolean) => {
    store.set("done");
    setIdx(null);
    runningRef.current = false;
    if (celebrate) playSuccess();
  }, []);

  const go = useCallback(
    (n: number) => {
      // prevent starting a new run while one is active
      if (idxRef.current !== null) return;
      if (n >= STEPS.length) { finish(true); return; }
      runningRef.current = true;
      baseline.current = appRef.current.logs.length;
      setPhase("intro");
      setIdx(n);
    },
    [finish],
  );

  const startTutorial = useCallback(() => {
    // Someone who already has a profile skips the "fill in your details" step.
    go(appRef.current.user ? 1 : 0);
  }, [go]);

  // Automatic start: ONCE, for brand-new users, when the onboarding form has been on screen for a moment.
  // - Anyone with a profile (e.g. a returning user signing in on a new device) is never interrupted.
  // - We wait until the sign-in / cloud restore has finished, so a returning user never sees it flash.
  // - The "seen" mark is saved the instant it starts, so leaving halfway never brings it back.
  useEffect(() => {
    if (idx !== null || restoring) return;
    if (store.get()) return; // already shown (or skipped) on this device
    if (app.user) { store.set("done"); return; }
    let seenSince = 0;
    let intervalId: number | undefined;
    intervalId = window.setInterval(() => {
      const present = !!document.querySelector('[data-tour="onboarding-form"]');
      if (!present || appRef.current.user) { seenSince = 0; return; }
      seenSince = seenSince || Date.now();
      if (Date.now() - seenSince > 900) {
        if (intervalId) window.clearInterval(intervalId);
        store.set("done");
        go(0);
      }
    }, 300);
    return () => { if (intervalId) window.clearInterval(intervalId); };
  }, [idx, app.user, restoring, go]);

  const step = idx !== null ? STEPS[idx] : null;
  const onRoute = !!step && (!step.route || step.route === path);

  // Move on by itself when the user has done what the step asked for.
  useEffect(() => {
    if (idx === null || !step || step.kind !== "action" || !step.done) return;
    const ok = step.done({ path, user: !!app.user, logs: app.logs.length, baseline: baseline.current });
    if (!ok) return;
    const delay = step.id === "add-meal" ? 800 : 350;
    const id = window.setTimeout(() => {
      if (step.id === "add-meal") {
        // close the food window so the bottom bar is reachable again
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      }
      go(idx + 1);
    }, delay);
    return () => window.clearTimeout(id);
  }, [idx, step, path, app.user, app.logs.length, go]);

  const api = useMemo(() => ({ startTutorial }), [startTutorial]);

  return (
    <TutorialContext.Provider value={api}>
      {children}
      {step && idx !== null && (
        <TutorialLayer
          key={step.id}
          step={step}
          index={idx}
          total={STEPS.length}
          hi={hi}
          onRoute={onRoute}
          phase={phase}
          setPhase={setPhase}
          onNext={() => go(idx + 1)}
          onSkip={() => finish(false)}
        />
      )}
    </TutorialContext.Provider>
  );
}
