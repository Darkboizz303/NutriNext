import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  fetchAdminOverview,
  adminBanUser,
} from "@/lib/admin.functions";
import type { AdminUserRecord } from "@/lib/admin.server";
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

function AdminPage() {
  const { user, loading: authLoading } = useSession();
  const loadOverview = useServerFn(fetchAdminOverview);
  const runBan = useServerFn(adminBanUser);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [overview, setOverview] = useState<Extract<Awaited<ReturnType<typeof loadOverview>>, { ok: true }> | null>(null);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "leaderboard" | "banned">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Per-user modal forms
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
                </div
