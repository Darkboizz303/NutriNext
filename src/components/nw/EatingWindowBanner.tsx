import { useEffect, useState } from "react";
import { useApp } from "@/state/AppState";
import { windowStatus } from "@/lib/eating-window";

/** Small strip showing whether the eating window is open (only when intermittent fasting is on). */
export function EatingWindowBanner() {
  const { eatingWindow, fastToday } = useApp();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);
  if (!eatingWindow || fastToday) return null;
  const st = windowStatus(now, eatingWindow);
  return (
    <div
      className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${
        st.open ? "border-leaf/30 bg-leaf-soft/50 text-leaf" : "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300"
      }`}
    >
      <span>⏳</span>
      <span>{st.text}</span>
    </div>
  );
}
