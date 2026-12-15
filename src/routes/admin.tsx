import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  fetchAdminOverview,
  adminBanUser,
  adminGrantPoints,
  adminEditLeaderboard,
} from "@/lib/admin.functions";
import { MAX_POINTS_PER_GRANT, MAX_POINTS_PER_USER_PER_DAY, type AdminUserRecord } from "@/lib/admin.server";
import { useSession } from "@/hooks/use-session";
import { AdminReviewsPanel } from "@/components/nw/AdminReviewsPanel";
import { EquippedBadgeIcon } from "@/components/nw/ShopIcons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

function AdminPage() {
  const { user, loading: authLoading } = useSession();
  const loadOverview = useServerFn(fetchAdminOverview);
  const runBan = useServerFn(adminBanUser);
  const runGrant = useServerFn(adminGrantPoints);
  const runEditBoard = useServerFn(adminEditLeaderboard);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [overview, setOverview] = useState<Extract<Awaited<ReturnType<typeof loadOverview>>, { ok: true }> | null>(null);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "leaderboard" | "banned">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Per-user modal forms
  const [grantAmt, setGrantAmt] = useState("50");
  const [grantReason, setGrantReason] = useState("Admin reward");
  const [scoreDraft, setScoreDraft] = useState("0");
  const [streakDraft, setStreakDraft] = useState("0");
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
    } catch (e: any) {
      setError(e?.message ?? "Could not load admin dashboard.");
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
    setScoreDraft(String(selected.bestScore));
    setStreakDraft(String(selected.bestStreak));
    setBanReason(selected.banReason || "");
    setGrantAmt("50");
    setGrantReason("Admin reward");
  }, [selected?.userId, selected?.bestScore, selected?.bestStreak]);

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

  const handleGrant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || busyAction) return;
    const amt = Number(grantAmt);
    if (!Number.isInteger(amt) || amt < 1 || amt > MAX_POINTS_PER_GRANT) {
      toast.error(`Enter a whole number between 1 and ${MAX_POINTS_PER_GRANT}.`);
      return;
    }
    setBusyAction(true);
    try {
      const res = await runGrant({ data: { targetUserId: selected.userId, amount: amt, reason: grantReason } });
      if (!res.ok) return void toast.error(res.reason);
      toast.success(res.message);
      await refresh();
    } finally {
      setBusyAction(false);
    }
  };

  const handleEditLeaderboard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || busyAction) return;
    const bestScore = Number(scoreDraft);
    const bestStreak = Number(streakDraft);
    if (!Number.isInteger(bestScore) || bestScore < 0 || bestScore > 100) {
      toast.error("Best score must be between 0 and 100.");
      return;
    }
    if (!Number.isInteger(bestStreak) || bestStreak < 0 || bestStreak > 5000) {
      toast.error("Best streak must be between 0 and 5000.");
      return;
    }
    setBusyAction(true);
    try {
      const res = await runEditBoard({
        data: { targetUserId: selected.userId, bestScore, bestStreak },
      });
      if (!res.ok) return void toast.error(res.reason);
      toast.success(res.message);
      await refresh();
    } finally {
      setBusyAction(false);
    }
  };

  const handleToggleBan = async () => {
    if (!selected || busyAction) return;
    const nextBan = !selected.banned;
    if (nextBan && !window.confirm(`Ban ${selected.name} (${selected.email})? They will be signed out and blocked.`)) return;
    setBusyAction(true);
    try {
      const res = await runBan({
        data: { targetUserId: selected.userId, banned: nextBan, reason: banReason },
      });
      if (!res.ok) return void toast.error(res.reason);
      toast.success(res.message);
      await refresh();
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
          <p className="text-sm text-muted-foreground">Sign in with your admin account to continue.</p>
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
        {/* Top bar */}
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
            <Button variant="outline" size="sm" onClick={() => void refresh()} disabled={loading} className="rounded-xl">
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
            Main-admin protection is active, but no main admin is configured yet. Add the main admin’s exact sign-in email as
            <code className="mx-1 rounded bg-background/70 px-1.5 py-0.5">MAIN_ADMIN_EMAIL</code>
            in Project Settings → Secrets. Until then, admins cannot ban or unban other admins.
          </div>
        )}

        {overview && (
          <>
            {/* Summary cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <StatCard icon={Users} label="Total Users" value={overview.totalUsers} />
              <StatCard icon={Clock} label="Active (24h)" value={overview.activeTodayUsers} />
              <StatCard icon={Trophy} label="On Leaderboard" value={overview.leaderboardUsers} />
              <StatCard icon={Ban} label="Banned Users" value={overview.bannedUsers} danger />
            </div>

            <AdminReviewsPanel />

            {/* Global active hours chart */}
            <section className="rounded-2xl border bg-card p-4 space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold tracking-wider text-leaf">USER ACTIVE TIMES (24H MEAL LOGGING DISTRIBUTION)</h2>
                <span className="text-[11px] text-muted-foreground">Based on local meal log times</span>
              </div>
              <div className="grid grid-cols-12 sm:grid-cols-24 gap-1 pt-2 items-end h-24">
                {overview.globalActiveHours.map((cnt, h) => {
                  const pct = Math.round((cnt / maxGlobalHour) * 100);
                  return (
                    <div key={h} className="flex flex-col items-center justify-end h-full" title={`${fmtHour(h)}: ${cnt} logs`}>
                      <div className="w-full flex-1 flex items-end bg-muted/40 rounded-t">
                        <div className="w-full rounded-t bg-leaf" style={{ height: `${pct}%` }} />
                      </div>
                      <span className="text-[9px] text-muted-foreground mt-1">{h % 3 === 0 ? fmtHour(h) : ""}</span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Search + Filters */}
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
                      filter === key ? "bg-leaf text-primary-foreground border-leaf" : "bg-card text-muted-foreground"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Users list */}
            <div className="space-y-2.5">
              {filteredUsers.length === 0 ? (
                <div className="rounded-2xl border bg-card p-6 text-center text-sm text-muted-foreground">
                  No matching users found.
                </div>
              ) : (
                filteredUsers.map((u) => (
                  <button
                    key={u.userId}
                    type="button"
                    onClick={() => setSelectedId(u.userId)}
                    className={`w-full text-left rounded-2xl border bg-card p-4 transition hover:border-leaf/50 ${
                      u.banned ? "border-destructive/40 bg-destructive/5" : ""
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-base">{u.name}</span>
                          <EquippedBadgeIcon badge={u.equippedBadge} size={18} />
                          {u.isMainAdmin && (
                            <span className="rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-200 px-2 py-0.5 text-[10px] font-bold">
                              MAIN ADMIN
                            </span>
                          )}
                          {u.isAdmin && !u.isMainAdmin && (
                            <span className="rounded-full bg-muted text-muted-foreground px-2 py-0.5 text-[10px] font-semibold">
                              ADMIN
                            </span>
                          )}
                          {u.banned && (
                            <span className="rounded-full bg-destructive text-destructive-foreground px-2 py-0.5 text-[10px] font-bold">
                              BANNED
                            </span>
                          )}
                          {u.onLeaderboard && (
                            <span className="rounded-full bg-leaf-soft text-leaf px-2 py-0.5 text-[10px] font-semibold">
                              Score #{u.scoreRank} · Streak #{u.streakRank}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground truncate">{u.email || u.userId}</div>
                      </div>

                      <div className="flex items-center gap-3 text-xs shrink-0">
                        <span className="inline-flex items-center gap-1 font-bold text-amber-600 dark:text-amber-300">
                          <Coins className="h-3.5 w-3.5" /> {u.pointsBalance.toLocaleString()} pts
                        </span>
                        <span className="font-semibold text-leaf">{u.bestScore}/100</span>
                        <span className="inline-flex items-center gap-0.5 font-semibold text-orange-600">
                          <Flame className="h-3.5 w-3.5" /> {u.bestStreak}d
                        </span>
                      </div>
                    </div>

                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                      <span>Meals logged: {u.totalMealsLogged} (today: {u.todayMealsCount})</span>
                      <span>
                        Peak active:{" "}
                        {u.peakHours.length ? u.peakHours.map(fmtHour).join(", ") : "No logs yet"}
                      </span>
                      <span>Last sync: {fmtDate(u.lastProfileSyncAt)}</span>
                      <span>Last sign-in: {fmtDate(u.lastSignInAt)}</span>
                    </div>
                  </button>
                ))
              )}
            </div>
          </>
        )}
      </div>

      {/* User Management Modal */}
      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelectedId(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 flex-wrap">
                  <span>{selected.name}</span>
                  <EquippedBadgeIcon badge={selected.equippedBadge} size={20} showLabel />
                  {selected.banned && (
                    <span className="rounded-full bg-destructive text-destructive-foreground px-2 py-0.5 text-[10px]">
                      BANNED
                    </span>
                  )}
                </DialogTitle>
                <DialogDescription className="text-xs break-all">
                  {selected.email} · ID: {selected.userId}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 text-xs">
                {/* Full details grid */}
                <div className="grid grid-cols-2 gap-2 rounded-xl border bg-muted/30 p-3">
                  <div><span className="text-muted-foreground">Nutri Points:</span> <b>{selected.pointsBalance.toLocaleString()}</b></div>
                  <div><span className="text-muted-foreground">Streak Savers:</span> <b>{selected.streakSavers}</b></div>
                  <div><span className="text-muted-foreground">Best Score:</span> <b>{selected.bestScore}/100</b> {selected.scoreRank ? `(#${selected.scoreRank})` : ""}</div>
                  <div><span className="text-muted-foreground">Best Streak:</span> <b>{selected.bestStreak} days</b> {selected.streakRank ? `(#${selected.streakRank})` : ""}</div>
                  <div><span className="text-muted-foreground">Goal / Diet:</span> <b>{selected.goal ?? "–"} / {selected.diet ?? "–"}</b></div>
                  <div><span className="text-muted-foreground">Body:</span> <b>{selected.age ?? "–"}y · {selected.height ?? "–"}cm · {selected.weight ?? "–"}kg</b></div>
                  <div><span className="text-muted-foreground">Badges Owned:</span> <b>{selected.ownedBadges.length}</b></div>
                  <div><span className="text-muted-foreground">Total Meals:</span> <b>{selected.totalMealsLogged}</b></div>
                  <div className="col-span-2"><span className="text-muted-foreground">Last Sign-In:</span> <b>{fmtDate(selected.lastSignInAt)}</b></div>
                  <div className="col-span-2"><span className="text-muted-foreground">Last Cloud Sync:</span> <b>{fmtDate(selected.lastProfileSyncAt)}</b></div>
                  <div className="col-span-2"><span className="text-muted-foreground">Last Meal Logged:</span> <b>{fmtDate(selected.lastMealAt)}</b></div>
                  {selected.conditions.length > 0 && (
                    <div className="col-span-2"><span className="text-muted-foreground">Conditions:</span> <b>{selected.conditions.join(", ")}</b></div>
                  )}
                </div>

                {/* User's 24h active times */}
                <div className="rounded-xl border p-3 space-y-1.5">
                  <div className="font-semibold text-leaf">Active Times (Local meal hours)</div>
                  <div className="flex items-end gap-0.5 h-12">
                    {selected.activeHours.map((cnt, h) => {
                      const mx = Math.max(1, ...selected.activeHours);
                      return (
                        <div
                          key={h}
                          title={`${fmtHour(h)}: ${cnt} logs`}
                          className="flex-1 bg-muted/50 rounded-t h-full flex items-end"
                        >
                          <div className="w-full bg-leaf rounded-t" style={{ height: `${Math.round((cnt / mx) * 100)}%` }} />
                        </div>
                      );
                    })}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    Peak hours: {selected.peakHours.length ? selected.peakHours.map(fmtHour).join(", ") : "None yet"}
                  </div>
                </div>

                {/* Recent meals */}
                {selected.recentMeals.length > 0 && (
                  <div className="rounded-xl border p-3 space-y-1">
                    <div className="font-semibold text-leaf">Recent Meals</div>
                    {selected.recentMeals.map((m, i) => (
                      <div key={i} className="flex justify-between text-[11px] text-muted-foreground">
                        <span>{m.foodId} ×{m.quantity} ({m.meal})</span>
                        <span>{m.date} {m.time}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Grant Nutri Points (strictly capped) */}
                <form onSubmit={handleGrant} className="rounded-xl border border-amber-200 dark:border-amber-800/50 bg-amber-50/50 dark:bg-amber-950/20 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-amber-800 dark:text-amber-300 flex items-center gap-1">
                      <Coins className="h-3.5 w-3.5" /> Give Nutri Points
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      Max {MAX_POINTS_PER_GRANT}/grant · {Math.max(0, MAX_POINTS_PER_USER_PER_DAY - selected.grantedLast24h)}/{MAX_POINTS_PER_USER_PER_DAY} left today
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <Input
                      type="number"
                      min={1}
                      max={MAX_POINTS_PER_GRANT}
                      value={grantAmt}
                      onChange={(e) => setGrantAmt(e.target.value)}
                      className="w-24 h-8 text-xs rounded-lg bg-card"
                    />
                    <Input
                      value={grantReason}
                      maxLength={120}
                      onChange={(e) => setGrantReason(e.target.value)}
                      placeholder="Reason"
                      className="flex-1 h-8 text-xs rounded-lg bg-card"
                    />
                    <Button type="submit" size="sm" disabled={busyAction} className="h-8 rounded-lg bg-leaf text-primary-foreground">
                      Give
                    </Button>
                  </div>
                </form>

                {/* Edit Leaderboard Highest Score & Streak */}
                <form onSubmit={handleEditLeaderboard} className="rounded-xl border p-3 space-y-2">
                  <div className="font-semibold text-leaf flex items-center gap-1">
                    <Trophy className="h-3.5 w-3.5" /> Edit Highest Score &amp; Streak
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label className="text-[11px]">Best Score (0–100)</Label>
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        value={scoreDraft}
                        onChange={(e) => setScoreDraft(e.target.value)}
                        className="h-8 text-xs rounded-lg"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px]">Best Streak (days)</Label>
                      <Input
                        type="number"
                        min={0}
                        max={5000}
                        value={streakDraft}
                        onChange={(e) => setStreakDraft(e.target.value)}
                        className="h-8 text-xs rounded-lg"
                      />
                    </div>
                  </div>
                  <Button type="submit" size="sm" disabled={busyAction} className="w-full h-8 rounded-lg bg-leaf text-primary-foreground">
                    Save Leaderboard Values
                  </Button>
                </form>

                {/* Ban / Unban */}
                <div className="rounded-xl border border-destructive/30 p-3 space-y-2">
                  <div className="font-semibold text-destructive flex items-center gap-1">
                    {selected.banned ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Ban className="h-3.5 w-3.5" />}
                    {selected.banned ? "Unban User" : "Ban User"}
                  </div>
                  {selected.userId === user.id ? (
                    <p className="text-xs text-muted-foreground">You cannot ban or unban your own account.</p>
                  ) : selected.isAdmin && !overview?.isMainAdmin ? (
                    <p className="text-xs text-muted-foreground">Only the main admin can ban or unban another admin.</p>
                  ) : (
                    <>
                      {!selected.banned && (
                        <Input
                          value={banReason}
                          maxLength={200}
                          onChange={(e) => setBanReason(e.target.value)}
                          placeholder="Reason for ban (optional)"
                          className="h-8 text-xs rounded-lg"
                        />
                      )}
                      <Button
                        type="button"
                        size="sm"
                        disabled={busyAction}
                        variant={selected.banned ? "outline" : "destructive"}
                        onClick={handleToggleBan}
                        className="w-full h-8 rounded-lg"
                      >
                        {selected.banned ? "Unban Account" : "Ban Account"}
                      </Button>
                    </>
                  )}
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
  danger,
}: {
  icon: any;
  label: string;
  value: number;
  danger?: boolean;
}) {
  return (
    <div className="rounded-2xl border bg-card p-3.5 flex items-center gap-3">
      <div
        className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
          danger ? "bg-destructive/15 text-destructive" : "bg-leaf-soft text-leaf"
        }`}
      >
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <div className="font-display text-xl font-bold leading-none">{value}</div>
        <div className="text-[11px] text-muted-foreground mt-1">{label}</div>
      </div>
    </div>
  );
}
