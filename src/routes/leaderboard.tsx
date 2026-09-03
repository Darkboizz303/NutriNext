import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/use-session";
import { useApp } from "@/state/AppState";
import { dailyScoreTotal } from "@/lib/daily-score";
import { PhoneFrame } from "@/components/nw/Shell";
import { Button } from "@/components/ui/button";
import { Trophy, Flame, Medal, LogOut, RefreshCw } from "lucide-react";

export const Route = createFileRoute("/leaderboard")({
  head: () => ({
    meta: [
      { title: "Leaderboard — NutriNext" },
      {
        name: "description",
        content: "See who has the highest daily nutrition score and the longest healthy-eating streak on NutriNext.",
      },
      { property: "og:title", content: "NutriNext Leaderboard" },
      {
        property: "og:description",
        content: "Top daily nutrition scores and longest streaks on NutriNext.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LeaderboardPage,
});

type Row = {
  user_id: string;
  display_name: string;
  best_score: number;
  best_streak: number;
};

// App creators — shown above everyone with an unlimited score.
const ADMIN_NAMES = ["Athang", "Arham"];

function isAdmin(name: string) {
  const n = (name ?? "").toLowerCase();
  return ADMIN_NAMES.some((a) => n.includes(a.toLowerCase()));
}

function LeaderboardPage() {
  const app = useApp();
  const { user, loading } = useSession();
  const nav = useNavigate();
  const qc = useQueryClient();
  const [syncing, setSyncing] = useState(false);

  const todayScore = useMemo(() => dailyScoreTotal(app), [app]);

  const { data, isLoading } = useQuery({
    queryKey: ["leaderboard"],
    queryFn: async (): Promise<Row[]> => {
      const { data, error } = await supabase
        .from("leaderboard")
        .select("user_id, display_name, best_score, best_streak")
        .order("best_score", { ascending: false })
        .order("best_streak", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data ?? [];
    },
  });

  const allRows = data ?? [];
  // Admin entries always sit above the board with an unlimited score and rank 0.
  const admins = useMemo(
    () =>
      ADMIN_NAMES.map((name) => {
        const row = allRows.find((r) => r.display_name.toLowerCase().includes(name.toLowerCase()));
        return row ?? { user_id: `admin-${name}`, display_name: name, best_score: 0, best_streak: 0 };
      }),
    [allRows],
  );
  const rows = useMemo(() => allRows.filter((r) => !isAdmin(r.display_name)), [allRows]);
  const byStreak = useMemo(
    () => [...rows].sort((a, b) => b.best_streak - a.best_streak || b.best_score - a.best_score).slice(0, 10),
    [rows],
  );
  const byScore = useMemo(() => rows.slice(0, 10), [rows]);
  const mine = allRows.find((r) => r.user_id === user?.id);

  async function sync(silent = false) {
    if (!user) return;
    setSyncing(true);
    const name = app.user?.name?.trim() || user.email?.split("@")[0] || "Player";
    const { error } = await supabase.from("leaderboard").upsert(
      {
        user_id: user.id,
        display_name: name,
        best_score: Math.max(todayScore, mine?.best_score ?? 0),
        best_streak: Math.max(app.streak, mine?.best_streak ?? 0),
      },
      { onConflict: "user_id" },
    );
    setSyncing(false);
    if (error) {
      if (!silent) toast.error("Could not update your entry");
      return;
    }
    await qc.invalidateQueries({ queryKey: ["leaderboard"] });
    if (!silent) toast.success("Your best score and streak are up to date");
  }

  // Keep the signed-in player's entry fresh whenever they open the board.
  useEffect(() => {
    if (!user || isLoading) return;
    void sync(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, isLoading, todayScore, app.streak]);

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    nav({ to: "/leaderboard", replace: true });
  }

  return (
    <PhoneFrame>
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">Leaderboard</h1>
          <p className="text-sm text-muted-foreground">Highest daily score & longest streak</p>
        </div>
        <div className="h-12 w-12 rounded-full bg-leaf-soft flex items-center justify-center">
          <Trophy className="h-6 w-6 text-leaf" />
        </div>
      </div>

      {!loading && !user && (
        <section className="rounded-2xl border border-leaf/20 bg-leaf-soft/50 p-4">
          <div className="text-sm font-semibold text-leaf">Sign in to compete</div>
          <p className="text-xs text-foreground/70 mt-0.5">
            Your best daily nutrition score and longest streak get published here.
          </p>
          <Link to="/auth">
            <Button className="mt-3 h-10 rounded-xl bg-leaf hover:bg-leaf/90 text-primary-foreground">
              Sign in to join
            </Button>
          </Link>
        </section>
      )}

      {user && (
        <section className="rounded-2xl border bg-card p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-sm font-semibold text-leaf truncate">
                {mine?.display_name ?? app.user?.name ?? "You"}
              </div>
              <div className="text-xs text-muted-foreground">
                Best score {mine?.best_score ?? todayScore} · Best streak {mine?.best_streak ?? app.streak} days
              </div>
              <div className="text-[11px] text-muted-foreground mt-0.5">
                Today: score {todayScore} · streak {app.streak}
              </div>
            </div>
            <div className="flex flex-col gap-1.5 shrink-0">
              <button
                onClick={() => sync()}
                disabled={syncing}
                className="flex items-center gap-1 text-xs text-leaf font-semibold"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} /> Update
              </button>
              <button onClick={signOut} className="flex items-center gap-1 text-xs text-destructive">
                <LogOut className="h-3.5 w-3.5" /> Sign out
              </button>
            </div>
          </div>
        </section>
      )}

      <Board
        title="Top Daily Scores"
        icon={<Medal className="h-4 w-4 text-leaf" />}
        rows={byScore}
        admins={admins}
        meIsMe={(r) => r.user_id === user?.id}
        value={(r) => `${r.best_score}/100`}
        loading={isLoading}
      />

      <Board
        title="Longest Streaks"
        icon={<Flame className="h-4 w-4 text-orange-500" />}
        rows={byStreak}
        admins={admins}
        meIsMe={(r) => r.user_id === user?.id}
        value={(r) => `${r.best_streak} days`}
        loading={isLoading}
      />
    </PhoneFrame>
  );
}

function Board({
  title,
  icon,
  rows,
  admins = [],
  value,
  meIsMe,
  loading,
}: {
  title: string;
  icon: React.ReactNode;
  rows: Row[];
  admins?: Row[];
  value: (r: Row) => string;
  meIsMe: (r: Row) => boolean;
  loading: boolean;
}) {
  return (
    <section className="rounded-2xl border bg-card overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 border-b">
        {icon}
        <h2 className="text-sm font-semibold text-leaf">{title}</h2>
      </div>
      {!loading && admins.length > 0 && (
        <ul className="divide-y border-b bg-leaf-soft/30">
          {admins.map((a) => (
            <li key={a.user_id} className="flex items-center gap-3 px-4 py-2.5">
              <span className="h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold bg-leaf text-primary-foreground">
                0
              </span>
              <span className="flex-1 min-w-0 truncate text-sm font-medium">
                {a.display_name}
                <span className="ml-1.5 text-[10px] font-semibold uppercase tracking-wide text-leaf bg-leaf/15 rounded-full px-1.5 py-0.5">
                  admin
                </span>
              </span>
              <span className="text-base font-semibold text-leaf leading-none">♾️</span>
            </li>
          ))}
        </ul>
      )}
      {loading ? (
        <div className="p-4 text-sm text-muted-foreground">Loading…</div>
      ) : rows.length === 0 ? (
        <div className="p-4 text-sm text-muted-foreground">No entries yet — be the first!</div>
      ) : (
        <ol className="divide-y">
          {rows.map((r, i) => (
            <li
              key={r.user_id}
              className={`flex items-center gap-3 px-4 py-2.5 ${meIsMe(r) ? "bg-leaf-soft/40" : ""}`}
            >
              <span
                className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold ${
                  i === 0
                    ? "bg-amber-100 text-amber-700"
                    : i === 1
                      ? "bg-slate-200 text-slate-700"
                      : i === 2
                        ? "bg-orange-100 text-orange-700"
                        : "bg-muted text-muted-foreground"
                }`}
              >
                {i + 1}
              </span>
              <span className="flex-1 min-w-0 truncate text-sm font-medium">
                {r.display_name}
                {meIsMe(r) && <span className="ml-1 text-[10px] text-leaf">(you)</span>}
              </span>
              <span className="text-sm font-semibold text-leaf">{value(r)}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
