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
import { mergeSnapshots, toMillis } from "@/lib/sync-merge";

/**
 * Cloud sync for signed-in users.
 *
 * - After login (Google or email) on ANY device, the account's saved data is restored.
 * - Changes are pushed to the cloud a moment after they happen.
 * - Coming back to the tab (and every 20 seconds while it is open) pulls changes made on another device.
 * - If BOTH devices changed things, the two copies are merged so no meal is lost.
 * - Data from one account is never mixed into another account on a shared device.
 */

const OWNER_KEY = "nutrinext:cloud-owner"; // which account this device's data belongs to
const DIRTY_KEY = "nutrinext:cloud-dirty"; // "1" while there are changes not yet uploaded
const SYNCED_KEY = "nutrinext:cloud-synced"; // fingerprint of the data known to match the cloud
const SYNCED_AT_KEY = "nutrinext:cloud-synced-at"; // when the cloud copy we last synced with was saved (ms)
const POLL_MS = 20_000; // how often an open, visible tab checks for changes from another device

const SYNC_KEYS = [
  "user", "logs", "water", "waterDate", "diet", "calorieGoalOverride", "darkMode", "notifications",
  "units", "avatar", "background", "cheatDates", "fasts", "customFoods", "language", "pantry", "strictStreak", "weightLog", "eatingWindow",
] as const;

const BASE: Record<string, unknown> = {
  weightLog: [],
  eatingWindow: null,
  strictStreak: true,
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
  store.del(SYNCED_AT_KEY);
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
  const pushing = useRef(false); // a save is in flight
  const queued = useRef(false); // another save was asked for while one was running
  const lastFailToast = useRef(0);

  const snapshotOf = () => pick(appRef.current.exportState() as unknown as Record<string, unknown>);

  function reportFailure(message: string) {
    console.warn("Cloud sync failed (will retry on next change):", message);
    if (Date.now() - lastFailToast.current < 180_000) return; // at most once every 3 minutes
    lastFailToast.current = Date.now();
    toast.error("Couldn't sync with the cloud. Your data is safe on this device and will sync when the connection is back.");
  }

  async function pushNow(u: { id: string; email?: string | null }, snapshot: Record<string, unknown>, sig: string) {
    if (pushing.current) {
      queued.current = true; // run again as soon as the current save finishes
      return;
    }
    pushing.current = true;
    try {
      let toSend = snapshot;
      let finalSig = sig;

      // Never overwrite the cloud blindly: has another device saved since we last synced?
      const head = await supabase.from("profiles").select("updated_at").eq("user_id", u.id).maybeSingle();
      if (head.error) return reportFailure(head.error.message);
      if (head.data && toMillis(head.data.updated_at) > Number(store.get(SYNCED_AT_KEY) ?? 0)) {
        const full = await supabase.from("profiles").select("data").eq("user_id", u.id).maybeSingle();
        if (full.error) return reportFailure(full.error.message);
        const remote = (full.data?.data ?? null) as Record<string, unknown> | null;
        if (remote && remote["user"]) {
          toSend = pick(mergeSnapshots(snapshot, remote));
          finalSig = hash(stable(toSend));
          appRef.current.importState(toSend as never); // show the combined result on this device too
        }
      }

      const stamp = new Date().toISOString();
      const { error } = await supabase
        .from("profiles")
        .upsert(
          { user_id: u.id, email: u.email ?? null, data: toSend as never, updated_at: stamp },
          { onConflict: "user_id" },
        );
      if (error) return reportFailure(error.message);
      lastPushed.current = finalSig;
      store.set(SYNCED_KEY, finalSig);
      store.set(SYNCED_AT_KEY, String(toMillis(stamp)));
      store.del(DIRTY_KEY);
    } catch (e) {
      reportFailure(e instanceof Error ? e.message : String(e));
    } finally {
      pushing.current = false;
      if (queued.current) {
        queued.current = false;
        setTick((t) => t + 1); // re-run the upload check
      }
    }
  }

  /** Download the account's data. Returns true when we now know the cloud state. */
  async function pull(userId: string, focus: boolean): Promise<boolean> {
    if (focus && pushing.current) return true; // our own save is running; nothing to fetch yet
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("data, updated_at")
        .eq("user_id", userId)
        .maybeSingle();
      if (error) throw error;

      const a = appRef.current;
      const remote = (data?.data ?? null) as Record<string, unknown> | null;
      const hasRemote = !!(remote && remote["user"]);
      const remoteAt = toMillis(data?.updated_at);
      const owner = store.get(OWNER_KEY);
      const sameAccount = owner === userId;
      const dirty = sameAccount && store.get(DIRTY_KEY) === "1";

      if (hasRemote) {
        const remoteSig = fingerprint(remote as Record<string, unknown>);
        if (dirty) {
          if (remoteAt > Number(store.get(SYNCED_AT_KEY) ?? 0)) {
            // Both this device AND another device changed things: combine them so no meal is lost.
            const merged = pick(mergeSnapshots(snapshotOf(), remote as Record<string, unknown>));
            lastPushed.current = ""; // make sure the combined data gets uploaded
            a.importState(merged as never);
            store.set(OWNER_KEY, userId);
            store.set(SYNCED_AT_KEY, String(remoteAt)); // we have now seen that cloud copy
          }
          // Otherwise only this device changed — keep it, it will be pushed.
        } else if (sameAccount && a.user && store.get(SYNCED_KEY) === remoteSig) {
          lastPushed.current = remoteSig; // already identical to the cloud
          store.set(SYNCED_AT_KEY, String(remoteAt));
        } else {
          // New device, a different account, or another device changed the data: the cloud wins.
          const next = { ...BASE, ...remote };
          lastPushed.current = remoteSig;
          a.importState(next as never);
          store.set(OWNER_KEY, userId);
          store.set(SYNCED_KEY, remoteSig);
          store.set(SYNCED_AT_KEY, String(remoteAt));
          store.del(DIRTY_KEY);
          toast.success(focus && sameAccount ? "Updated from your other device" : "Welcome back — your data has been restored");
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
    app.units, app.notifications, app.pantry, app.strictStreak, app.weightLog, app.eatingWindow,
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

  // ---- while the app is open, notice changes made on another device ----------
  useEffect(() => {
    if (!user) return;
    const timer = setInterval(async () => {
      if (document.visibilityState !== "visible" || restoredFor.current !== user.id || pushing.current) return;
      try {
        // Cheap check first (just the save time); download everything only if it changed.
        const { data } = await supabase.from("profiles").select("updated_at").eq("user_id", user.id).maybeSingle();
        if (data && toMillis(data.updated_at) > Number(store.get(SYNCED_AT_KEY) ?? 0)) {
          await pullRef.current(user.id, true);
        }
      } catch {
        /* offline: try again next time */
      }
    }, POLL_MS);
    return () => clearInterval(timer);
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
