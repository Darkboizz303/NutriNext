import winnersAsset from "@/assets/winners.mp3.asset.json";
import waterAsset from "@/assets/water-drink.mp3.asset.json";
import popAsset from "@/assets/pop.mp3.asset.json";

const cache = new Map<string, HTMLAudioElement>();

function play(url: string) {
  try {
    let audio = cache.get(url);
    if (!audio) {
      audio = new Audio(url);
      audio.preload = "auto";
      cache.set(url, audio);
    }
    audio.currentTime = 0;
    void audio.play().catch(() => {
      // Ignore playback errors (e.g. no user gesture yet, autoplay blocked).
    });
  } catch {
    // Audio unsupported — stay silent.
  }
}

export const playPop = () => play(popAsset.url);
export const playWater = () => play(waterAsset.url);
export const playWinners = () => play(winnersAsset.url);

/* ---------- Lightweight synthesized UI sounds (no asset downloads) ---------- */

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    const Ctor = window.AudioContext || (window as any).webkitAudioContext;
    if (!Ctor) return null;
    if (!ctx) ctx = new Ctor();
    if (ctx.state === "suspended") void ctx.resume().catch(() => {});
    return ctx;
  } catch {
    return null;
  }
}

type Note = { freq: number; start: number; dur: number; gain?: number; type?: OscillatorType };

function tones(notes: Note[]) {
  const ac = audio();
  if (!ac) return;
  const now = ac.currentTime;
  for (const n of notes) {
    try {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = n.type ?? "sine";
      osc.frequency.value = n.freq;
      const peak = n.gain ?? 0.08;
      const t0 = now + n.start;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(peak, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + n.dur);
      osc.connect(g).connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + n.dur + 0.02);
    } catch {
      // ignore
    }
  }
}

/** Soft tick for taps on buttons/chips. */
export const playTap = () => tones([{ freq: 880, start: 0, dur: 0.06, gain: 0.05, type: "triangle" }]);

/** Rising two-note confirm — saving, plan ready. */
export const playSuccess = () =>
  tones([
    { freq: 660, start: 0, dur: 0.12, gain: 0.07 },
    { freq: 990, start: 0.09, dur: 0.18, gain: 0.07 },
  ]);

/** Low double blip for errors / nothing found. */
export const playError = () =>
  tones([
    { freq: 300, start: 0, dur: 0.12, gain: 0.06, type: "sawtooth" },
    { freq: 200, start: 0.11, dur: 0.16, gain: 0.05, type: "sawtooth" },
  ]);

/** Short downward swipe for removing an item. */
export const playRemove = () =>
  tones([
    { freq: 520, start: 0, dur: 0.09, gain: 0.05, type: "triangle" },
    { freq: 300, start: 0.06, dur: 0.12, gain: 0.045, type: "triangle" },
  ]);

/** Playful arpeggio for the cheat day. */
export const playCheat = () =>
  tones([
    { freq: 523, start: 0, dur: 0.12, gain: 0.06 },
    { freq: 659, start: 0.1, dur: 0.12, gain: 0.06 },
    { freq: 784, start: 0.2, dur: 0.14, gain: 0.06 },
    { freq: 1046, start: 0.32, dur: 0.22, gain: 0.06 },
  ]);

/** Gentle single chime for small saves — name change, settings toggles. */
export const playSaved = () =>
  tones([
    { freq: 740, start: 0, dur: 0.1, gain: 0.06 },
    { freq: 1180, start: 0.07, dur: 0.14, gain: 0.05 },
  ]);

/** Subtle click for selecting options (diet, units, language). */
export const playSelect = () => tones([{ freq: 620, start: 0, dur: 0.07, gain: 0.05, type: "triangle" }]);

/** Quick shutter-like blip for photo/background updates. */
export const playCamera = () =>
  tones([
    { freq: 1320, start: 0, dur: 0.05, gain: 0.06, type: "square" },
    { freq: 880, start: 0.06, dur: 0.09, gain: 0.05, type: "triangle" },
  ]);
