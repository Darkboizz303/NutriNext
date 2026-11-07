import {
  createContext,
  createElement,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/use-session";
import { useApp } from "@/state/AppState";

/**
 * Cloud sync for signed-in users.
 *
 * - After login (Google or email) on ANY device, the account's saved data is restored.
 * - Changes are pushed to the cloud a moment after they happen.
 * - Coming back to the tab pulls changes made on another device.
 * - Data from one account is never mixed into another account on a shared device.
 */

const OWNER_KEY = "nutrinext:cloud-owner"; // which account this device's data belongs to
const DIRTY_KEY = "nutrinext:cloud-dirty"; // "1" while there are changes not yet uploaded
const SYNCED_KEY = "nutrinext:cloud-synced"; // fingerprint of the data known to match the cloud

const SYNC_KEYS = [
  "user", "logs", "water", "waterDate", "diet", "calorieGoalOverride", "darkMode", "notifications",
  "units", "avatar", "background", "cheatDates", "fasts", "customFoods", "language", "pantry",
] as const;

const BASE: Record<string, unknown> = {
  user: null,
  logs: [],
  water: 0,
  waterDate: "",
  diet: "Vegetarian",
  calorieGoalOverride: null,
  darkMode: false,
  notifications: true,
  units: "Metric",
  avatar: null,
  background: null,
  cheatDates: [],
  fasts: [],
  customFoods: [],
  language: "English",
  pantry: [],
};

const store = {
  get(k: string) {
    try { return localStorage.getItem(k); } catch { return null; }
  },
  set(k: string, v: string) {
    try { localStorage.setItem(k, v); } catch { /* ignore */ }
  },
  del(k: string) {
    try { localStorage.removeItem(k); } catch { /* ignore */ }
  },
};

/** Empty local state (used when logging out). */
export function localResetState(keep: Record<string, unknown> = {}) {
  return { ...BASE, ...keep };
}

/** Forget which account this device belonged to (used when logging out). */
export function clearCloudMarkers() {
  store.del(OWNER_KEY);
  store.del(DIRTY_KEY);
  store.del(SYNCED_KEY);
}

function pick(src: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  for (const k of SYNC_KEYS) out[k] = src[k] ?? BASE[k];
  return out;
}

/** JSON with sorted keys, so the same data always gives the same text. */
function stable(v: unknown): string {
  if (Array.isArray(v)) return "[" + v.map(stable).join(",") + "]";
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    return "{" + Object.keys(o).sort().map((k) => JSON.stringify(k) + ":" + stable(o[k])).join(",") + "}";
  }
  return JSON.stringify(v) ?? "null";
}

function hash(s: string) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36) + ":" + s.length;
}

const fingerprint = (src: Record<string, unknown>) => hash(stable(pick(src)));

type SyncCtx = { restoring: boolean };
const SyncContext = createContext<SyncCtx>({ restoring: false });

/** Read whether the cloud restore is still running (used by the home page). */
export function useCloudProfile() {
  return useContext(SyncContext);
}

export function CloudSyncProvider({ children }: { children: ReactNode }) {
  const app = useApp();
  const appRef = useRef(app);
  appRef.current = app;

  const { user, loading } = useSession();
  const [restoring, setRestoring] = useState(true);
  const [tick, setTick] = useState(0);
  const restoredFor = useRef<string | null>(null);
  const lastPushed = useRef("");

  const snapshotOf = () => pick(appRef.current.exportState() as unknown as Record<string, unknown>);

  async function pushNow(u: { id: string; email?: string | null }, snapshot: Record<string, unknown>, sig: string) {
    const { error } = await supabase
      .from("profiles")
      .upsert(
        { user_id: u.id, email: u.email ?? null, data: snapshot as never, updated_at: new Date().toISOString() },
        { onConflict: "user_id" },
      );
    if (error) {
      console.warn("Cloud sync failed (will retry on next change):", error.message);
      return;
    }
    lastPushed.current = sig;
    store.set(SYNCED_KEY, sig);
    store.del(DIRTY_KEY);
  }

  /** Download the account's data. Returns true when we now know the cloud state. */
  async function pull(userId: string, focus: boolean): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("data")
        .eq("user_id", userId)
        .maybeSingle();
      if (error) throw error;

      const a = appRef.current;
      const remote = (data?.data ?? null) as Record<string, unknown> | null;
      const hasRemote = !!(remote && remote["user"]);
      const owner = store.get(OWNER_KEY);
      const sameAccount = owner === userId;
      const dirty = sameAccount && store.get(DIRTY_KEY) === "1";

      if (hasRemote) {
        const remoteSig = fingerprint(remote as Record<string, unknown>);
        if (dirty) {
          // This device has changes that haven't uploaded yet — keep them, they'll be pushed.
        } else if (sameAccount && a.user && store.get(SYNCED_KEY) === remoteSig) {
          lastPushed.current = remoteSig; // already identical to the cloud
        } else {
          // New device, a different account, or another device changed the data: the cloud wins.
          const next = { ...BASE, ...remote };
          lastPushed.current = remoteSig;
          a.importState(next as never);
          store.set(OWNER_KEY, userId);
          store.set(SYNCED_KEY, remoteSig);
          store.del(DIRTY_KEY);
          if (!focus || !sameAccount) toast.success("Welcome back — your data has been restored");
        }
      } else if (owner && owner !== userId) {
        // Another account's data is on this device and this account has none yet: start clean.
        lastPushed.current = "";
        a.importState(localResetState({ darkMode: a.darkMode, language: a.language }) as never);
      }
      // No cloud profile and no other owner: keep local data (e.g. guest data) and upload it.
      return true;
    } catch (e) {
      console.warn("Could not load cloud data:", e);
      return false; // never upload over the cloud if we couldn't read it
    }
  }

  const pullRef = useRef(pull);
  pullRef.current = pull;

  // ---- restore after login -------------------------------------------------
  useEffect(() => {
    if (loading) return;
    if (!user) {
      restoredFor.current = null;
      lastPushed.current = "";
      setRestoring(false);
      return;
    }
    if (restoredFor.current === user.id) {
      setRestoring(false);
      return;
    }
    let cancelled = false;
    setRestoring(true);
    pullRef.current(user.id, false).then((ok) => {
      if (cancelled) return;
      if (ok) restoredFor.current = user.id;
      setRestoring(false);
      setTick((t) => t + 1);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, loading]);

  // ---- upload changes ------------------------------------------------------
  useEffect(() => {
    if (!user || restoring || restoredFor.current !== user.id) return;
    const snapshot = snapshotOf();
    if (!snapshot.user) return;
    const sig = hash(stable(snapshot));
    if (sig === lastPushed.current) return;
    store.set(DIRTY_KEY, "1");
    store.set(OWNER_KEY, user.id);
    const id = setTimeout(() => void pushNow(user, snapshot, sig), 800);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    user?.id, restoring, tick, app.user, app.logs, app.water, app.waterDate, app.diet, app.avatar, app.background,
    app.cheatDates, app.fasts, app.customFoods, app.language, app.darkMode, app.calorieGoalOverride,
    app.units, app.notifications, app.pantry,
  ]);

  // ---- save when leaving the tab, refresh when coming back -----------------
  useEffect(() => {
    if (!user) return;

    const refresh = async () => {
      if (restoredFor.current === user.id) {
        await pullRef.current(user.id, true);
      } else {
        const ok = await pullRef.current(user.id, false);
        if (ok) {
          restoredFor.current = user.id;
          setTick((t) => t + 1);
        }
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        if (restoredFor.current !== user.id || store.get(DIRTY_KEY) !== "1") return;
        const snapshot = snapshotOf();
        if (snapshot.user) void pushNow(user, snapshot, hash(stable(snapshot)));
      } else {
        void refresh();
      }
    };
    const onOnline = () => void refresh();

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("online", onOnline);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("online", onOnline);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // While a signed-in user's data is being restored on a fresh device, don't flash onboarding.
  if (user && restoring && !app.user) {
    return createElement(
      "div",
      { className: "min-h-screen flex items-center justify-center bg-muted/40 text-sm text-muted-foreground" },
      "Restoring your data…",
    );
  }

  return createElement(SyncContext.Provider, { value: { restoring: loading || restoring } }, children);
}
