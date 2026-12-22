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
        data: { targetUser
