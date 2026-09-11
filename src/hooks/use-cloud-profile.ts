import { useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/use-session";
import { useApp } from "@/state/AppState";

/**
 * Keeps a signed-in user's profile + logs mirrored in the cloud so that
 * logging in on any device restores their info (and skips onboarding).
 * Sets app.cloudRestoring so routes can wait instead of flashing onboarding.
 */
export function useCloudProfile() {
  const app = useApp();
  const { user, loading } = useSession();
  const restoredFor = useRef<string | null>(null);
  const lastPushed = useRef<string>("");

  // ---- pull ----
  useEffect(() => {
    if (loading) {
      app.setCloudRestoring(true);
      return;
    }
    if (!user) {
      app.setCloudRestoring(false);
      return;
    }
    if (restoredFor.current === user.id) {
      app.setCloudRestoring(false);
      return;
    }
    let cancelled = false;
    app.setCloudRestoring(true);
    (async () => {
      try {
        const { data } = await supabase
          .from("profiles")
          .select("data")
          .eq("user_id", user.id)
          .maybeSingle();
        if (cancelled) return;
        const remote = (data?.data ?? null) as Record<string, unknown> | null;
        if (remote && remote["user"]) {
          // Cloud is the source of truth for a returning account — restore it
          // over any stale local state so onboarding never re-appears.
          app.importState(remote as never);
          lastPushed.current = JSON.stringify(app.exportState());
        }
      } catch {
        /* offline / first login — keep local state */
      } finally {
        if (!cancelled) {
          restoredFor.current = user.id;
          app.setCloudRestoring(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, loading]);

  // ---- push ----
  useEffect(() => {
    if (loading || !user || app.cloudRestoring || restoredFor.current !== user.id) return;
    const snapshot = app.exportState();
    if (!snapshot.user) return;
    const payload = JSON.stringify(snapshot);
    if (payload === lastPushed.current) return;
    lastPushed.current = payload;
    const id = setTimeout(() => {
      void supabase
        .from("profiles")
        .upsert(
          { user_id: user.id, email: user.email ?? null, data: JSON.parse(payload), updated_at: new Date().toISOString() },
          { onConflict: "user_id" },
        );
    }, 800);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    user?.id,
    loading,
    app.cloudRestoring,
    app.user,
    app.logs,
    app.water,
    app.diet,
    app.avatar,
    app.background,
    app.cheatDates,
    app.customFoods,
    app.language,
    app.darkMode,
    app.calorieGoalOverride,
    app.pantry,
    app.notifications,
    app.units,
  ]);
}
