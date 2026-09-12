import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/use-session";
import { useApp } from "@/state/AppState";

/**
 * Keeps a signed-in user's profile + logs mirrored in the cloud so that
 * logging in on any device restores their info (and skips onboarding).
 */
export function useCloudProfile() {
  const app = useApp();
  const { user, loading } = useSession();
  const [restoring, setRestoring] = useState(true);
  const restoredFor = useRef<string | null>(null);
  const lastPushed = useRef<string>("");

  // ---- pull ----
  useEffect(() => {
    if (loading) return;
    if (!user) {
      setRestoring(false);
      return;
    }
    if (restoredFor.current === user.id) return;
    let cancelled = false;
    setRestoring(true);
    (async () => {
      try {
        const { data } = await supabase
          .from("profiles")
          .select("data")
          .eq("user_id", user.id)
          .maybeSingle();
        if (cancelled) return;
        const remote = (data?.data ?? null) as Record<string, unknown> | null;
        if (remote && remote["user"] && !app.user) {
          app.importState(remote as never);
        }
      } catch {
        /* offline / first login — keep local state */
      } finally {
        if (!cancelled) {
          restoredFor.current = user.id;
          setRestoring(false);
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
    if (!user || restoring || restoredFor.current !== user.id) return;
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
  }, [user?.id, restoring, app.user, app.logs, app.water, app.diet, app.avatar, app.background, app.cheatDates, app.customFoods, app.language, app.darkMode, app.calorieGoalOverride]);

  return { restoring: loading || restoring };
}
