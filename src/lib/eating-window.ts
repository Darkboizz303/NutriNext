// Intermittent fasting: an eating window each day. Pure functions (no React), so they can be tested.

export type EatingWindow = { start: string; end: string }; // "HH:MM", 24-hour

export const WINDOW_PRESETS: { label: string; start: string; end: string }[] = [
  { label: "16:8 · 12 pm to 8 pm", start: "12:00", end: "20:00" },
  { label: "16:8 · 10 am to 6 pm", start: "10:00", end: "18:00" },
  { label: "18:6 · 2 pm to 8 pm", start: "14:00", end: "20:00" },
  { label: "14:10 · 9 am to 7 pm", start: "09:00", end: "19:00" },
];

/** Foods this small (black coffee, green tea...) can be logged even while fasting. */
export const ZERO_CAL_LIMIT = 20;

export function toMinutes(hm: string): number | null {
  const m = /^(\d{2}):(\d{2})$/.exec(hm);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  return h < 24 && min < 60 ? h * 60 + min : null;
}

export function isValidWindow(w: unknown): w is EatingWindow {
  if (!w || typeof w !== "object") return false;
  const { start, end } = w as EatingWindow;
  const a = typeof start === "string" ? toMinutes(start) : null;
  const b = typeof end === "string" ? toMinutes(end) : null;
  return a !== null && b !== null && a !== b;
}

/** "12:00" -> "12:00 pm", "08:30" -> "8:30 am". */
export function formatHM(hm: string): string {
  const mins = toMinutes(hm);
  if (mins === null) return hm;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

/** Length of the eating window in hours (a window can run past midnight). */
export function windowHours(w: EatingWindow): number {
  const a = toMinutes(w.start) ?? 0;
  const b = toMinutes(w.end) ?? 0;
  return Math.round(((b - a + 1440) % 1440) / 6) / 10;
}

/** Is `now` inside the eating window? */
export function isInsideWindow(now: Date, w: EatingWindow): boolean {
  const a = toMinutes(w.start);
  const b = toMinutes(w.end);
  if (a === null || b === null || a === b) return true; // a broken window never blocks anything
  const n = now.getHours() * 60 + now.getMinutes();
  return a < b ? n >= a && n < b : n >= a || n < b; // a window like 6 pm to 2 am wraps past midnight
}

export function windowStatus(now: Date, w: EatingWindow): { open: boolean; text: string } {
  if (isInsideWindow(now, w)) return { open: true, text: `Eating window open until ${formatHM(w.end)}` };
  const a = toMinutes(w.start) ?? 0;
  const b = toMinutes(w.end) ?? 0;
  const n = now.getHours() * 60 + now.getMinutes();
  const tomorrow = a < b && n >= b; // the window already ended today
  return { open: false, text: `Fasting window · eating opens ${tomorrow ? "tomorrow " : ""}at ${formatHM(w.start)}` };
}
