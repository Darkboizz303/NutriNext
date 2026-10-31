const pad = (n: number) => String(n).padStart(2, "0");

/** Today's date (or any date) as yyyy-mm-dd in the user's LOCAL time zone.
 *  (toISOString() uses UTC, which made the "day" change at 5:30 AM in India.) */
export function localDateKey(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Move a yyyy-mm-dd key forward or backward by whole days (local time, daylight-saving safe). */
export function shiftDateKey(key: string, days: number): string {
  const [y, m, d] = key.split("-").map(Number);
  return localDateKey(new Date(y, m - 1, d + days));
}
