import winnersAsset from "@/assets/winners.mp3.asset.json";
import waterAsset from "@/assets/water-drink.mp3.asset.json";
import popAsset from "@/assets/pop.mp3.asset.json";

/* ------------------------------------------------------------------ */
/* Sound on/off (saved on this device)                                 */
/* ------------------------------------------------------------------ */

const KEY = "nutrinext:sound";

export function isSoundEnabled(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

export function setSoundEnabled(on: boolean) {
  try {
    window.localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    // ignore
  }
}

function buzz(ms: number | number[]) {
  try {
    if (isSoundEnabled() && typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(ms);
    }
  } catch {
    // ignore
  }
}

/* ------------------------------------------------------------------ */
/* Recorded sounds (your mp3 files)                                    */
/* ------------------------------------------------------------------ */

const cache = new Map<string, HTMLAudioElement>();

function play(url: string, volume = 0.7) {
  if (!isSoundEnabled()) return;
  try {
    let audio = cache.get(url);
    if (!audio) {
      audio = new Audio(url);
      audio.preload = "auto";
      cache.set(url, audio);
    }
    audio.volume = volume;
    audio.currentTime = 0;
    void audio.play().catch(() => {
      // autoplay blocked / no user gesture yet
    });
  } catch {
    // audio unsupported — stay silent
  }
}

export const playPop = () => {
  play(popAsset.url, 0.6);
  buzz(8);
};
export const playWater = () => play(waterAsset.url, 0.7);
export const playWinners = () => {
  play(winnersAsset.url, 0.7);
  buzz([20, 40, 30]);
};

/* ------------------------------------------------------------------ */
/* Synthesized UI sounds — soft, filtered, with a touch of room        */
/* ------------------------------------------------------------------ */

type Engine = { ac: AudioContext; out: GainNode; wet: GainNode };
let engine: Engine | null = null;

function getEngine(): Engine | null {
  if (typeof window === "undefined" || !isSoundEnabled()) return null;
  try {
    if (!engine) {
      const Ctor = window.AudioContext || (window as any).webkitAudioContext;
      if (!Ctor) return null;
      const ac: AudioContext = new Ctor();

      // master -> gentle compressor -> speakers (stops clipping, evens out loudness)
      const comp = ac.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.ratio.value = 4;
      const out = ac.createGain();
      out.gain.value = 0.9;
      out.connect(comp).connect(ac.destination);

      // tiny feedback-delay "room" so notes don't sound dry
      const wet = ac.createGain();
      wet.gain.value = 0.22;
      const delay = ac.createDelay(0.5);
      delay.delayTime.value = 0.075;
      const fb = ac.createGain();
      fb.gain.value = 0.3;
      const lp = ac.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 2600;
      wet.connect(delay);
      delay.connect(lp);
      lp.connect(fb);
      fb.connect(delay);
      lp.connect(out);

      engine = { ac, out, wet };
    }
    if (engine.ac.state === "suspended") void engine.ac.resume().catch(() => {});
    return engine;
  } catch {
    return null;
  }
}

type Voice = {
  freq: number;
  start?: number; // seconds from now
  dur?: number;
  gain?: number;
  type?: OscillatorType;
  glideTo?: number; // slide pitch to this freq
  shine?: number; // 0..1 amount of upper harmonics (bell-like sparkle)
  cutoff?: number; // lowpass Hz
  room?: number; // 0..1 reverb send
};

function voices(list: Voice[]) {
  const e = getEngine();
  if (!e) return;
  const { ac, out, wet } = e;
  const now = ac.currentTime;

  for (const v of list) {
    try {
      const t0 = now + (v.start ?? 0);
      const dur = v.dur ?? 0.18;
      const peak = v.gain ?? 0.08;

      const env = ac.createGain();
      env.gain.setValueAtTime(0.0001, t0);
      env.gain.exponentialRampToValueAtTime(peak, t0 + 0.008); // soft attack, no click
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      const filter = ac.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = v.cutoff ?? 5000;

      filter.connect(env);
      env.connect(out);
      const send = ac.createGain();
      send.gain.value = v.room ?? 0.5;
      env.connect(send).connect(wet);

      const partials: [number, number][] = [[1, 1]];
      if (v.shine) partials.push([2, 0.28 * v.shine], [3, 0.1 * v.shine]);

      for (const [mult, amp] of partials) {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        g.gain.value = amp;
        osc.type = v.type ?? "sine";
        osc.frequency.setValueAtTime(v.freq * mult, t0);
        if (v.glideTo) {
          osc.frequency.exponentialRampToValueAtTime(v.glideTo * mult, t0 + dur * 0.9);
        }
        osc.connect(g).connect(filter);
        osc.start(t0);
        osc.stop(t0 + dur + 0.05);
      }
    } catch {
      // ignore
    }
  }
}

/** Short filtered-noise "swish" for movement / navigation. */
function swish(opts: { dur?: number; from?: number; to?: number; gain?: number } = {}) {
  const e = getEngine();
  if (!e) return;
  const { ac, out } = e;
  try {
    const dur = opts.dur ?? 0.12;
    const t0 = ac.currentTime;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    const src = ac.createBufferSource();
    src.buffer = buf;
    const bp = ac.createBiquadFilter();
    bp.type = "bandpass";
    bp.Q.value = 0.9;
    bp.frequency.setValueAtTime(opts.from ?? 500, t0);
    bp.frequency.exponentialRampToValueAtTime(opts.to ?? 2400, t0 + dur);

    const env = ac.createGain();
    const peak = opts.gain ?? 0.05;
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.exponentialRampToValueAtTime(peak, t0 + dur * 0.35);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    src.connect(bp).connect(env).connect(out);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  } catch {
    // ignore
  }
}

/* Notes (Hz) */
const C5 = 523.25;
const E5 = 659.25;
const G5 = 783.99;
const B5 = 987.77;
const C6 = 1046.5;

/** Soft tick — buttons, chips. */
export const playTap = () => {
  voices([{ freq: 1250, dur: 0.045, gain: 0.04, cutoff: 3500, room: 0.15 }]);
  buzz(6);
};

/** Picking an option (meal chip, select, tab inside a page). */
export const playSelect = () =>
  voices([
    { freq: 740, dur: 0.07, gain: 0.04, cutoff: 3500, room: 0.2 },
    { freq: 988, start: 0.05, dur: 0.09, gain: 0.04, cutoff: 3500, room: 0.2 },
  ]);

/** Switching between main pages. */
export const playNav = () => {
  swish({ dur: 0.11, from: 600, to: 2200, gain: 0.035 });
  voices([{ freq: 900, dur: 0.05, gain: 0.025, cutoff: 3000, room: 0.1 }]);
};

/** Switch toggled. */
export const playToggle = (on = true) =>
  voices(
    on
      ? [
          { freq: 700, dur: 0.07, gain: 0.05, cutoff: 3500 },
          { freq: 1050, start: 0.06, dur: 0.11, gain: 0.05, shine: 0.4, cutoff: 4000 },
        ]
      : [
          { freq: 1050, dur: 0.07, gain: 0.045, cutoff: 3500 },
          { freq: 700, start: 0.06, dur: 0.11, gain: 0.04, cutoff: 3500 },
        ],
  );

/** Dialog / sheet opens. */
export const playOpen = () => {
  swish({ dur: 0.14, from: 400, to: 1800, gain: 0.03 });
  voices([{ freq: 520, glideTo: 780, dur: 0.14, gain: 0.04, cutoff: 3000, room: 0.3 }]);
};

/** Dialog / sheet closes. */
export const playClose = () => {
  swish({ dur: 0.12, from: 1800, to: 400, gain: 0.025 });
  voices([{ freq: 780, glideTo: 520, dur: 0.12, gain: 0.035, cutoff: 3000, room: 0.25 }]);
};

/** Saved / plan ready — bright two-note chime. */
export const playSuccess = () => {
  voices([
    { freq: E5, dur: 0.22, gain: 0.07, shine: 1, cutoff: 6000, room: 0.6 },
    { freq: B5, start: 0.1, dur: 0.38, gain: 0.07, shine: 1, cutoff: 6000, room: 0.7 },
  ]);
  buzz([15, 30, 15]);
};

/** Soft, low "nope" — no harsh buzzing. */
export const playError = () => {
  voices([
    { freq: 330, glideTo: 300, dur: 0.14, gain: 0.07, type: "triangle", cutoff: 1400, room: 0.2 },
    { freq: 247, start: 0.12, glideTo: 220, dur: 0.22, gain: 0.07, type: "triangle", cutoff: 1200, room: 0.25 },
  ]);
  buzz([40, 40, 40]);
};

/** Removing something. */
export const playRemove = () => {
  voices([{ freq: 640, glideTo: 290, dur: 0.14, gain: 0.05, cutoff: 2500, room: 0.15 }]);
  buzz(10);
};

/** AI starts working — gentle rising sparkle. */
export const playGenerate = () =>
  voices(
    [C5, E5, G5, C6].map((f, i) => ({
      freq: f,
      start: i * 0.07,
      dur: 0.16,
      gain: 0.04,
      shine: 0.8,
      cutoff: 6000,
      room: 0.6,
    })),
  );

/** Reminder / heads-up. */
export const playNotify = () =>
  voices([
    { freq: G5, dur: 0.18, gain: 0.06, shine: 1, room: 0.5 },
    { freq: C6, start: 0.14, dur: 0.3, gain: 0.06, shine: 1, room: 0.6 },
  ]);

/** Cheat day — playful, rising major arpeggio. */
export const playCheat = () => {
  voices(
    [C5, E5, G5, C6].map((f, i) => ({
      freq: f,
      start: i * 0.1,
      dur: i === 3 ? 0.45 : 0.18,
      gain: 0.06,
      shine: 1,
      room: 0.6,
    })),
  );
  buzz([15, 30, 15, 30]);
};
