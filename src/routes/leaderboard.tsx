import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/use-session";
import { useApp } from "@/state/AppState";
import { dailyScoreTotal } from "@/lib/daily-score";
import { PhoneFrame } from "@/components/nw/Shell";
import { EquippedBadgeIcon } from "@/components/nw/ShopIcons";
import { isBadgeId, type BadgeId } from "@/lib/nutri-points";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Trophy, Flame, Medal, LogOut, Pencil, Check, X, Loader2 } from "lucide-react";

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
  avatar?: string | null;
  equipped_badge?: BadgeId | null;
  created_at?: string;
};

/** Round profile picture, or the first letter of the name when there is none. */
function Avatar({ src, name }: { src?: string | null; name: string }) {
  if (src && src.startsWith("data:image/jpeg;base64,")) {
    return <img src={src} alt="" className="h-8 w-8 shrink-0 rounded-full object-cover" />;
  }
  return (
    <span className="h-8 w-8 shrink-0 rounded-full bg-leaf-soft text-leaf text-xs font-bold flex items-center justify-center">
      {(name.trim()[0] ?? "?").toUpperCase()}
    </span>
  );
}

function LeaderboardPage() {
  const app = useApp();
  const { user, loading } = useSession();
  const nav = useNavigate();
  const qc = useQueryClient();

  const [editingName, setEditingName] = useState(false);
  const [customName, setCustomName] = useState("");
  const [savingName, setSavingName] = useState(false);

  const todayScore = useMemo(() => dailyScoreTotal(app), [app]);

  const { data, isLoading } = useQuery({
    queryKey: ["leaderboard"],
    queryFn: async (): Promise<Row[]> => {
      const withBadge = await (supabase.from("leaderboard") as any)
        .select("user_id, display_name, best_score, best_streak, avatar, equipped_badge, created_at")
        .order("best_score", { ascending: false })
        .order("best_streak", { ascending: false })
        .order("created_at", { ascending: true })
        .limit(100);
      if (!withBadge.error) return (withBadge.data ?? []) as Row[];

      const withAvatar = await supabase
        .from("leaderboard")
        .select("user_id, display_name, best_score, best_streak, avatar, created_at")
        .order("best_score", { ascending: false })
        .order("best_streak", { ascending: false })
        .order("created_at", { ascending: true })
        .limit(100);
      if (!withAvatar.error) return (withAvatar.data ?? []) as Row[];

      const plain = await supabase
        .from("leaderboard")
        .select("user_id, display_name, best_score, best_streak, created_at")
        .order("best_score", { ascending: false })
        .order("best_streak", { ascending: false })
        .order("created_at", { ascending: true })
        .limit(100);
      if (plain.error) throw plain.error;
      return (plain.data ?? []) as Row[];
    },
  });

  // Trigger #1 check whenever leaderboard rows arrive
  useEffect(() => {
    if (data && user) {
      window.dispatchEvent(new Event("nutrinext:check-rank1"));
    }
  }, [data, user?.id]);

  const allRows = data ?? [];
  const rows = allRows;
  const byStreak = useMemo(
    () =>
      [...rows]
        .sort(
          (a, b) =>
            b.best_streak - a.best_streak ||
            b.best_score - a.best_score ||
            String(a.created_at ?? "").localeCompare(String(b.created_at ?? "")),
        )
        .slice(0, 10),
    [rows],
  );
  const byScore = useMemo(() => rows.slice(0, 10), [rows]);
  const mine = allRows.find((r) => r.user_id === user?.id);

  useEffect(() => {
    const refresh = () => void qc.invalidateQueries({ queryKey: ["leaderboard"] });
    window.addEventListener("nutrinext:leaderboard-updated", refresh);
    return () => window.removeEventListener("nutrinext:leaderboard-updated", refresh);
  }, [qc]);

  const startEdit = () => {
    setCustomName(mine?.display_name ?? app.user?.name ?? "");
    setEditingName(true);
  };

  const saveUsername = async () => {
    const trimmed = customName.trim();
    if (!trimmed) {
      toast.error("Username cannot be empty");
      return;
    }
    if (trimmed.length > 40) {
      toast.error("Username must be 40 characters or fewer");
      return;
    }
    if (!user) return;

    setSavingName(true);
    try {
      const { error } = await supabase
        .from("leaderboard")
        .update({ display_name: trimmed })
        .eq("user_id", user.id);

      if (error) throw error;

      app.updateUser({ name: trimmed });
      await qc.invalidateQueries({ queryKey: ["leaderboard"] });
      window.dispatchEvent(new Event("nutrinext:leaderboard-updated"));

      toast.success("Leaderboard username updated! 🏆");
      setEditingName(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to update username");
    } finally {
      setSavingName(false);
    }
  };

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    nav({ to: "/leaderboard", replace: true });
  }

  const badgeForRow = (r: Row): BadgeId | null => {
    if (r.user_id === user?.id) return app.equippedBadge;
    return isBadgeId(r.equipped_badge) ? r.equipped_badge : null;
  };

  return (
    <PhoneFrame>
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">Leaderboard</h1>
          <p className="text-sm text-muted-foreground">Highest daily score &amp; longest streak · #1 wins +100 pts!</p>
        </div>
        <div className="h-12 w-12 rounded-full bg-leaf-soft flex items-center justify-center">
          <Trophy className="h-6 w-6 text-leaf" />
        </div>
      </div>

      {!loading && !user && (
        <section className="rounded-2xl border border-leaf/20 bg-leaf-soft/50 p-4">
          <div className="text-sm font-semibold text-leaf">Sign in to compete</div>
          <p className="text-xs text-foreground/70 mt-0.5">
            Your best daily nutrition score and longest streak get published here. Reach #1 to earn +100 Nutri Points!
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
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex items-center gap-3 flex-1">
              {app.avatar ? (
                <img src={app.avatar} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover" />
              ) : (
                <span className="h-11 w-11 shrink-0 rounded-full bg-leaf-soft text-leaf font-bold flex items-center justify-center">
                  {((mine?.display_name ?? app.user?.name ?? "You").trim()[0] ?? "?").toUpperCase()}
                </span>
              )}

              <div className="min-w-0 flex-1">
                {editingName ? (
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <Input
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                      placeholder="New username"
                      maxLength={40}
                      className="h-8 text-xs rounded-lg max-w-[170px]"
                      autoFocus
                    />
                    <Button
                      size="sm"
                      onClick={saveUsername}
                      disabled={savingName}
                      className="h-8 w-8 p-0 rounded-lg bg-leaf hover:bg-leaf/90 text-primary-foreground"
                    >
                      {savingName ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setEditingName(false)}
                      disabled={savingName}
                      className="h-8 w-8 p-0 rounded-lg text-muted-foreground hover:bg-muted"
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-semibold text-leaf truncate">
                      {mine?.display_name ?? app.user?.name ?? "You"}
                    </span>
                    <EquippedBadgeIcon badge={app.equippedBadge} size={20} />
                    <button
                      onClick={startEdit}
                      className="text-muted-foreground hover:text-leaf transition-colors p-0.5 rounded"
                      title="Change leaderboard username"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                <div className="text-xs text-muted-foreground mt-0.5">
                  Best score {Math.max(mine?.best_score ?? 0, todayScore)} · Best streak {Math.max(mine?.best_streak ?? 0, app.streak)} days
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5">
                  Today: score {todayScore} · streak {app.streak}
                </div>
                <div className="text-[11px] text-leaf mt-1">Updates automatically · Reach #1 for +100 Nutri Points 🏆</div>
              </div>
            </div>

            <div className="flex flex-col gap-1.5 shrink-0">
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
        meIsMe={(r) => r.user_id === user?.id}
        badgeOf={badgeForRow}
        value={(r) => `${r.best_score}/100`}
        loading={isLoading}
      />

      <Board
        title="Longest Streaks"
        icon={<Flame className="h-4 w-4 text-orange-500" />}
        rows={byStreak}
        meIsMe={(r) => r.user_id === user?.id}
        badgeOf={badgeForRow}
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
  value,
  meIsMe,
  badgeOf,
  loading,
}: {
  title: string;
  icon: React.ReactNode;
  rows: Row[];
  value: (r: Row) => string;
  meIsMe: (r: Row) => boolean;
  badgeOf: (r: Row) => BadgeId | null;
  loading: boolean;
}) {
  return (
    <section className="rounded-2xl border bg-card overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 border-b">
        {icon}
        <h2 className="text-sm font-semibold text-leaf">{title}</h2>
      </div>
      {loading ? (
        <div className="p-4 text-sm text-muted-foreground">Loading…</div>
      ) : rows.length === 0 ? (
        <div className="p-4 text-sm text-muted-foreground">No entries yet — be the first!</div>
      ) : (
        <ol className="divide-y">
          {rows.map((r, i) => {
            const b = badgeOf(r);
            return (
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
                <Avatar src={r.avatar} name={r.display_name} />
                <span className="flex-1 min-w-0 flex items-center gap-1.5">
                  <span className="truncate text-sm font-medium">
                    {r.display_name}
                    {meIsMe(r) && <span className="ml-1 text-[10px] text-leaf">(you)</span>}
                  </span>
                  <EquippedBadgeIcon badge={b} size={20} />
                </span>
                <span className="text-sm font-semibold text-leaf">{value(r)}</span>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
