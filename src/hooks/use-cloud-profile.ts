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

const OWNER_KEY = "nutrinext:cloud-owner";
const DIRTY_KEY = "nutrinext:cloud-dirty";
const SYNCED_KEY = "nutrinext:cloud-synced";
const SYNCED_AT_KEY = "nutrinext:cloud-synced-at";
const POLL_MS = 20_000;

const SYNC_KEYS = [
  "user", "logs", "water", "waterDate", "diet", "calorieGoalOverride", "darkMode", "notifications",
  "units", "avatar", "background", "cheatDates", "fasts", "customFoods", "language", "pantry", "strictStreak", "weightLog", "eatingWindow",
  "pointsBalance", "streakClaimDate", "dailyScoreClaimDate", "dailyScoreClaimedAmount", "rank1Claimed",
  "ownedBadges", "equippedBadge", "streakSavers", "streakSaverDates",
  "banned", "banReason", "adminPointsTotal", "adminPointsVersion", "adminGrants",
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
  pointsBalance: 0,
  streakClaimDate: "",
  dailyScoreClaimDate: "",
  dailyScoreClaimedAmount: 0,
  rank1Claimed: { score: false, streak: false },
  ownedBadges: [],
  equippedBadge: null,
  streakSavers: 0,
  streakSaverDates: [],
  banned: false,
  banReason: "",
  adminPointsTotal: 0,
  adminPointsVersion: 0,
  adminGrants: [],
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

export function localResetState(keep: Record<string, unknown> = {}) {
  return { ...BASE, ...keep };
}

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
  const pushing = useRef(false);
  const queued = useRef(false);
  const lastFailToast = useRef(0);

  const snapshotOf = () => pick(appRef.current.exportState() as unknown as Record<string, unknown>);

  function reportFailure(message: string) {
    console.warn("Cloud sync failed (will retry on next change):", message);
    if (Date.now() - lastFailToast.current < 180_000) return;
    lastFailToast.current = Date.now();
    toast.error("Couldn't sync with the cloud. Your data is safe on this device and will sync when the connection is back.");
  }

  async function enforceBan(reason?: string) {
    try {
      await supabase.auth.signOut();
    } catch {
      /* ignore */
    }
    clearCloudMarkers();
    const a = appRef.current;
    a.importState(localResetState({ darkMode: a.darkMode, language: a.language }) as never);
    toast.error(reason ? `Account suspended: ${reason}` : "Your account has been suspended by an admin.");
  }

  async function pushNow(u: { id: string; email?: string | null }, snapshot: Record<string, unknown>, sig: string) {
    if (pushing.current) {
      queued.current = true;
      return;
    }
    pushing.current = true;
    try {
      let toSend = snapshot;
      let finalSig = sig;

      const head = await supabase.from("profiles").select("updated_at").eq("user_id", u.id).maybeSingle();
      if (head.error) return reportFailure(head.error.message);
      if (head.data && toMillis(head.data.updated_at) > Number(store.get(SYNCED_AT_KEY) ?? 0)) {
        const full = await supabase.from("profiles").select("data").eq("user_id", u.id).maybeSingle();
        if (full.error) return reportFailure(full.error.message);
        const remote = (full.data?.data ?? null) as Record<string, unknown> | null;
        if (remote?.banned === true) {
          await enforceBan(typeof remote.banReason === "string" ? remote.banReason : "");
          return;
        }
        if (remote && remote["user"]) {
          toSend = pick(mergeSnapshots(snapshot, remote));
          finalSig = hash(stable(toSend));
          appRef.current.importState(toSend as never);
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
        setTick((t) => t + 1);
      }
    }
  }

  async function pull(userId: string, focus: boolean): Promise<boolean> {
    if (focus && pushing.current) return true;
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("data, updated_at")
        .eq("user_id", userId)
        .maybeSingle();
      if (error) throw error;

      const a = appRef.current;
      const remote = (data?.data ?? null) as Record<string, unknown> | null;
      if (remote?.banned === true) {
        await enforceBan(typeof remote.banReason === "string" ? remote.banReason : "");
        return false;
      }

      const hasRemote = !!(remote && remote["user"]);
      const remoteAt = toMillis(data?.updated_at);
      const owner = store.get(OWNER_KEY);
      const sameAccount = owner === userId;
      const dirty = sameAccount && store.get(DIRTY_KEY) === "1";

      if (hasRemote) {
        const remoteSig = fingerprint(remote as Record<string, unknown>);
        if (dirty) {
          if (remoteAt > Number(store.get(SYNCED_AT_KEY) ?? 0)) {
            const merged = pick(mergeSnapshots(snapshotOf(), remote as Record<string, unknown>));
            lastPushed.current = "";
            a.importState(merged as never);
            store.set(OWNER_KEY, userId);
            store.set(SYNCED_AT_KEY, String(remoteAt));
          }
        } else if (sameAccount && a.user && store.get(SYNCED_KEY) === remoteSig) {
          lastPushed.current = remoteSig;
          store.set(SYNCED_AT_KEY, String(remoteAt));
        } else {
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
        lastPushed.current = "";
        a.importState(localResetState({ darkMode: a.darkMode, language: a.language }) as never);
      }
      return true;
    } catch (e) {
      console.warn("Could not load cloud data:", e);
      return false;
    }
  }

  const pullRef = useRef(pull);
  pullRef.current = pull;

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

  useEffect(() => {
    if (!user || restoring || restoredFor.current !== user.id || app.banned) return;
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
    app.pointsBalance, app.streakClaimDate, app.dailyScoreClaimDate, app.dailyScoreClaimedAmount,
    app.rank1Claimed, app.ownedBadges, app.equippedBadge, app.streakSavers, app.streakSaverDates,
    app.banned,
  ]);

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

  useEffect(() => {
    if (!user) return;
    const timer = setInterval(async () => {
      if (document.visibilityState !== "visible" || restoredFor.current !== user.id || pushing.current) return;
      try {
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

  if (user && restoring && !app.user) {
    return createElement(
      "div",
      { className: "min-h-screen flex items-center justify-center bg-muted/40 text-sm text-muted-foreground" },
      "Restoring your data…",
    );
  }

  return createElement(SyncContext.Provider, { value: { restoring: loading || restoring } }, children);
}
