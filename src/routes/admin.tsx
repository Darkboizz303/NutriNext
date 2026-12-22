import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type ComponentType } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { fetchAdminOverview, adminBanUser } from "@/lib/admin.functions";
import type { AdminUserRecord, AdminOverviewResult } from "@/lib/admin.server";
import { useSession } from "@/hooks/use-session";
import { AdminReviewsPanel } from "@/components/nw/AdminReviewsPanel";
import { EquippedBadgeIcon } from "@/components/nw/ShopIcons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Shield,
  Users,
  Trophy,
  Coins,
  Ban,
  CheckCircle2,
  Clock,
  Search,
  RefreshCw,
  ArrowLeft,
  Flame,
  Loader2,
} from "lucide-react";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [{ title: "Admin Dashboard — NutriNext" }],
  }),
  component: AdminPage,
});

function fmtHour(h: number) {
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}${h < 12 ? "am" : "pm"}`;
}

function fmtDate(iso: string | number | null) {
  if (!iso) return "Never";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "Never" : d.toLocaleString();
}

type OverviewOk = Extract<AdminOverviewResult, { ok: true }>;

function AdminPage() {
  const { user, loading: authLoading } = useSession();
  const loadOverview = useServerFn(fetchAdminOverview);
  const runBan = useServerFn(adminBanUser);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [overview, setOverview] = useState<OverviewOk | null>(null);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "leaderboard" | "banned">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [banReason, setBanReason] = useState("");
  const [busyAction, setBusyAction] = useState(false);

  const refresh = async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const res = await loadOverview();
      if (!res.ok) {
        setError(res.reason);
        setOverview(null);
      } else {
        setOverview(res);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load admin dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && user) {
      void refresh();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user?.id]);

  const selected: AdminUserRecord | null = useMemo(
    () => overview?.users.find((u) => u.userId === selectedId) ?? null,
    [overview, selectedId],
  );

  useEffect(() => {
    if (!selected) return;
    setBanReason(selected.banReason || "");
  }, [selected?.userId]);

  const filteredUsers = useMemo(() => {
    const list = overview?.users ?? [];
    const q = search.trim().toLowerCase();
    return list.filter((u) => {
      if (filter === "leaderboard" && !u.onLeaderboard) return false;
      if (filter === "banned" && !u.banned) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.userId.toLowerCase().includes(q)
      );
    });
  }, [overview, search, filter]);

  const handleToggleBan = async () => {
    if (!selected || busyAction) return;
    const nextBan = !selected.banned;
    if (
      nextBan &&
      !window.confirm(
        `Ban ${selected.name} (${selected.email})? They will be signed out and blocked.`,
      )
    )
      return;
    setBusyAction(true);
    try {
      const res = await runBan({
        data: { targetUserId: selected.userId, banned: nextBan, reason: banReason },
      });
      if (!res.ok) return void toast.error(res.reason);
      toast.success(res.message);
      await refresh();
    } catch {
      toast.error("Could not update the ban status.");
    } finally {
      setBusyAction(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/40 text-sm text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin mr-2" /> Checking session…
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/40 p-4">
        <div className="max-w-sm w-full rounded-2xl border bg-card p-6 text-center space-y-3">
          <Shield className="h-10 w-10 text-leaf mx-auto" />
          <h1 className="font-display text-2xl font-bold">Admin Access</h1>
          <p className="text-sm text-muted-foreground">
            Sign in with your admin account to continue.
          </p>
          <Link to="/auth" className="block">
            <Button className="w-full rounded-xl bg-leaf text-primary-foreground">Sign in</Button>
          </Link>
        </div>
      </div>
    );
  }

  const maxGlobalHour = Math.max(1, ...(overview?.globalActiveHours ?? [1]));

  return (
    <div className="min-h-screen bg-muted/30">
      <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-5">
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-4">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-xl bg-leaf-soft flex items-center justify-center text-leaf">
              <Shield className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-leaf">NutriNext Admin</h1>
              <p className="text-xs text-muted-foreground">
                Signed in as {overview?.adminEmail ?? user.email}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => void refresh()}
              disabled={loading}
              className="rounded-xl"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh
            </Button>
            <Link to="/">
              <Button variant="ghost" size="sm" className="rounded-xl">
                <ArrowLeft className="h-4 w-4" /> App
              </Button>
            </Link>
          </div>
        </header>

        {error && (
          <div className="rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
            {error}
          </div>
        )}

        {overview && !overview.mainAdminConfigured && (
          <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-900 dark:text-amber-200">
            Main-admin protection is active, but no main admin is configured yet. Add the main
            admin&apos;s exact sign-in email as{" "}
            <code className="mx-1 rounded bg-background/70 px-1.5 py-0.5">MAIN_ADMIN_EMAIL</code> in
            Project Settings → Secrets. Until then, admins cannot ban or unban other admins.
          </div>
        )}

        {overview && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <StatCard icon={Users} label="Total Users" value={overview.totalUsers} />
              <StatCard icon={Clock} label="Active (24h)" value={overview.activeTodayUsers} />
              <StatCard icon={Trophy} label="On Leaderboard" value={overview.leaderboardUsers} />
              <StatCard icon={Ban} label="Banned Users" value={overview.bannedUsers} danger />
            </div>

            <AdminReviewsPanel />

            <section className="rounded-2xl border bg-card p-4 space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold tracking-wider text-leaf">
                  USER ACTIVE TIMES (24H MEAL LOGGING DISTRIBUTION)
                </h2>
                <span className="text-[11px] text-muted-foreground">
                  Based on local meal log times
                </span>
              </div>
              <div className="grid grid-cols-12 sm:grid-cols-[repeat(24,minmax(0,1fr))] gap-1 pt-2 items-end h-24">
                {overview.globalActiveHours.map((cnt, h) => {
                  const pct = Math.round((cnt / maxGlobalHour) * 100);
                  return (
                    <div
                      key={h}
                      className="flex flex-col items-center justify-end h-full"
                      title={`${fmtHour(h)}: ${cnt} logs`}
                    >
                      <div className="w-full flex-1 flex items-end bg-muted/40 rounded-t">
                        <div className="w-full rounded-t bg-leaf" style={{ height: `${pct}%` }} />
                      </div>
                      <span className="text-[9px] text-muted-foreground mt-1">
                        {h % 3 === 0 ? fmtHour(h) : ""}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name, email, or user id…"
                  className="pl-9 rounded-xl bg-card"
                />
              </div>
              <div className="flex gap-1.5">
                {(
                  [
                    ["all", "All"],
                    ["leaderboard", "Leaderboard"],
                    ["banned", "Banned"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => setFilter(key)}
                    className={`rounded-xl border px-3 py-2 text-xs font-medium ${
                      filter === key
                        ? "bg-leaf text-primary-foreground border-leaf"
                        : "bg-card text-muted-foreground"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              {filteredUsers.length === 0 ? (
                <div className="rounded-2xl border bg-card p-6 text-center text-sm text-muted-foreground">
                  No matching users found.
                </div>
              ) : (
                filteredUsers.map((u) => (
                  <button
                    key={u.userId}
                    onClick={() => setSelectedId(u.userId)}
                    className="w-full text-left rounded-2xl border bg-card p-4 hover:border-leaf/50 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold truncate">{u.name}</span>
                          {u.isMainAdmin && (
                            <span className="rounded-full bg-leaf-soft px-2 py-0.5 text-[10px] font-bold text-leaf">
                              MAIN ADMIN
                            </span>
                          )}
                          {u.isAdmin && !u.isMainAdmin && (
                            <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
                              ADMIN
                            </span>
                          )}
                          {u.banned && (
                            <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-[10px] font-bold text-destructive">
                              BANNED
                            </span>
                          )}
                          {u.onLeaderboard && (
                            <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                              #{u.scoreRank ?? "–"} score · #{u.streakRank ?? "–"} streak
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground truncate">
                          {u.email || u.userId}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0 text-right">
                        <div>
                          <p className="text-sm font-bold flex items-center gap-1 justify-end">
                            <Coins className="h-3.5 w-3.5 text-leaf" /> {u.pointsBalance}
                          </p>
                          <p className="text-[10px] text-muted-foreground">points</p>
                        </div>
                        <div>
                          <p className="text-sm font-bold flex items-center gap-1 justify-end">
                            <Flame className="h-3.5 w-3.5 text-orange-500" /> {u.bestStreak}
                          </p>
                          <p className="text-[10px] text-muted-foreground">best streak</p>
                        </div>
                        {u.equippedBadge && <EquippedBadgeIcon badge={u.equippedBadge} size={22} />}
                      </div>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                      <span>Meals: {u.totalMealsLogged}</span>
                      <span>Today: {u.todayMealsCount}</span>
                      <span>Water: {u.waterToday}</span>
                      <span>Last active: {fmtDate(u.lastProfileSyncAt ?? u.lastSignInAt)}</span>
                    </div>
                  </button>
                ))
              )}
            </div>
          </>
        )}

        {loading && !overview && (
          <div className="flex items-center justify-center py-10 text-sm text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading dashboard…
          </div>
        )}
      </div>

      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelectedId(null)}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  {selected.name}
                  {selected.banned && (
                    <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-[10px] font-bold text-destructive">
                      BANNED
                    </span>
                  )}
                </DialogTitle>
                <DialogDescription>{selected.email || selected.userId}</DialogDescription>
              </DialogHeader>

              <div className="space-y-4 text-sm">
                <div className="grid grid-cols-3 gap-2">
                  <MiniStat label="Points" value={selected.pointsBalance} />
                  <MiniStat label="Streak savers" value={selected.streakSavers} />
                  <MiniStat label="Best streak" value={selected.bestStreak} />
                </div>

                <div className="rounded-xl border p-3 space-y-1.5">
                  <p className="text-xs font-bold tracking-wider text-leaf">SHOP &amp; BADGES</p>
                  <p className="text-xs text-muted-foreground">
                    Owned: {selected.ownedBadges.length ? selected.ownedBadges.join(", ") : "None"}
                  </p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                    Equipped:{" "}
                    {selected.equippedBadge ? (
                      <EquippedBadgeIcon badge={selected.equippedBadge} size={18} showLabel />
                    ) : (
                      "None"
                    )}
                  </p>
                </div>

                <div className="rounded-xl border p-3 space-y-1.5">
                  <p className="text-xs font-bold tracking-wider text-leaf">PROFILE</p>
                  {selected.hasProfile ? (
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span>Age: {selected.age ?? "—"}</span>
                      <span>Gender: {selected.gender ?? "—"}</span>
                      <span>Goal: {selected.goal ?? "—"}</span>
                      <span>Diet: {selected.diet ?? "—"}</span>
                      <span>Weight: {selected.weight ?? "—"}</span>
                      <span>Height: {selected.height ?? "—"}</span>
                      <span className="col-span-2">
                        Conditions:{" "}
                        {selected.conditions.length ? selected.conditions.join(", ") : "None"}
                      </span>
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">No profile saved yet.</p>
                  )}
                </div>

                <div className="rounded-xl border p-3 space-y-2">
                  <p className="text-xs font-bold tracking-wider text-leaf">ACTIVITY</p>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span>Total meals: {selected.totalMealsLogged}</span>
                    <span>Today: {selected.todayMealsCount}</span>
                    <span>Water today: {selected.waterToday}</span>
                    <span>Fasts: {selected.fastDaysCount}</span>
                    <span>Cheat days: {selected.cheatDaysCount}</span>
                    <span>Last meal: {fmtDate(selected.lastMealAt)}</span>
                    <span>Joined: {fmtDate(selected.createdAt)}</span>
                    <span>Last sign-in: {fmtDate(selected.lastSignInAt)}</span>
                  </div>
                  {selected.peakHours.length > 0 && (
                    <p className="text-xs text-muted-foreground">
                      Peak logging hours: {selected.peakHours.map(fmtHour).join(", ")}
                    </p>
                  )}
                  {selected.recentMeals.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-[11px] font-semibold text-muted-foreground">
                        Recent meals
                      </p>
                      <ul className="space-y-0.5 text-[11px] text-muted-foreground">
                        {selected.recentMeals.map((m, i) => (
                          <li key={i}>
                            {m.date} {m.time} — {m.meal} · {m.foodId} ×{m.quantity}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {selected.onLeaderboard && (
                  <div className="rounded-xl border p-3 space-y-1.5">
                    <p className="text-xs font-bold tracking-wider text-leaf">LEADERBOARD</p>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span>Display name: {selected.displayName}</span>
                      <span>Best score: {selected.bestScore}</span>
                      <span>Score rank: #{selected.scoreRank ?? "—"}</span>
                      <span>Streak rank: #{selected.streakRank ?? "—"}</span>
                    </div>
                  </div>
                )}

                <div className="rounded-xl border border-destructive/30 p-3 space-y-2">
                  <p className="text-xs font-bold tracking-wider text-destructive">MODERATION</p>
                  {selected.banned ? (
                    <p className="text-xs text-muted-foreground">
                      Banned{selected.banReason ? ` — reason: ${selected.banReason}` : ""}
                    </p>
                  ) : (
                    <Input
                      value={banReason}
                      onChange={(e) => setBanReason(e.target.value)}
                      placeholder="Ban reason (optional)"
                      className="rounded-xl"
                    />
                  )}
                  <Button
                    onClick={() => void handleToggleBan()}
                    disabled={busyAction}
                    variant={selected.banned ? "outline" : "destructive"}
                    className="w-full rounded-xl"
                  >
                    {busyAction ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : selected.banned ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <Ban className="h-4 w-4" />
                    )}
                    {selected.banned ? "Unban user" : "Ban user"}
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  danger = false,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  value: number;
  danger?: boolean;
}) {
  return (
    <div className="rounded-2xl border bg-card p-4">
      <div className="flex items-center gap-2 text-muted-foreground">
        <Icon className={`h-4 w-4 ${danger ? "text-destructive" : "text-leaf"}`} />
        <span className="text-[11px] font-medium">{label}</span>
      </div>
      <p className={`mt-1 text-2xl font-bold ${danger ? "text-destructive" : ""}`}>{value}</p>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border p-2 text-center">
      <p className="text-lg font-bold">{value}</p>
      <p className="text-[10px] text-muted-foreground">{label}</p>
    </div>
  );
}
