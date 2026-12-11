import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { PhoneFrame } from "@/components/nw/Shell";
import { OnboardingForm } from "@/components/nw/OnboardingForm";
import { ShopItemIcon } from "@/components/nw/ShopIcons";
import { useApp } from "@/state/AppState";
import { useSession } from "@/hooks/use-session";
import { SHOP_ITEMS, getShopItem, type BadgeId } from "@/lib/nutri-points";
import { Button } from "@/components/ui/button";
import { Coins, Lock, Package, Check, ShieldAlert, Sparkles } from "lucide-react";

export const Route = createFileRoute("/shop")({
  head: () => ({
    meta: [
      { title: "Nutri Shop — NutriNext" },
      { name: "description", content: "Spend Nutri Points on badges and Streak Savers." },
    ],
  }),
  component: ShopPage,
});

function ShopPage() {
  const app = useApp();
  const { user: authUser, loading } = useSession();

  if (!app.user) return <OnboardingForm />;

  const hi = app.language === "Hindi";
  const signedIn = !!authUser;

  const handleBuy = (id: (typeof SHOP_ITEMS)[number]["id"]) => {
    if (!signedIn) return;
    const item = getShopItem(id);
    if (item.kind === "badge" && app.ownedBadges.includes(id as BadgeId)) {
      toast.info(hi ? "यह बैज पहले से आपके पास है।" : "You already own this badge.");
      return;
    }
    if (app.pointsBalance < item.price) {
      toast.error(
        hi
          ? `पर्याप्त Nutri Points नहीं हैं (${item.price} चाहिए)।`
          : `You need ${item.price.toLocaleString()} Nutri Points to buy this.`,
      );
      return;
    }
    const ok = app.buyShopItem(id);
    if (ok) {
      toast.success(hi ? `${item.nameHi} खरीदा गया!` : `${item.name} purchased!`);
    }
  };

  const handleEquip = (badge: BadgeId) => {
    if (!signedIn) return;
    const next = app.equippedBadge === badge ? null : badge;
    app.equipBadge(next);
    const info = getShopItem(badge);
    toast.success(next ? `${info.name} equipped!` : `${info.name} unequipped`);
  };

  const handleUseStreakSaver = () => {
    if (!signedIn) return;
    if (app.streakSavers <= 0) {
      toast.error("You don't have a Streak Saver in your inventory.");
      return;
    }
    if (!app.streakBrokenToday) {
      toast.error("Streak Saver can only be used on the day your streak is broken.");
      return;
    }
    const ok = app.useStreakSaver();
    if (ok) {
      toast.success("🛡️ Streak Saver used! Your streak is saved for today.");
    }
  };

  const hasInventory = app.ownedBadges.length > 0 || app.streakSavers > 0;

  return (
    <PhoneFrame>
      {/* Header & Balance */}
      <section className="rounded-2xl border bg-gradient-to-br from-amber-50 to-leaf-soft/50 dark:from-amber-950/30 dark:to-leaf-soft/20 p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl font-bold text-leaf">
              {hi ? "न्यूट्री शॉप" : "Nutri Shop"}
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              {hi
                ? "अपनी मेहनत के पॉइंट्स से बैज और स्ट्रीक सेवर खरीदें"
                : "Spend Nutri Points on badges & streak protection"}
            </p>
          </div>
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-100 dark:bg-amber-900/50 text-amber-600 dark:text-amber-300 shadow-sm">
            <Coins className="h-6 w-6" />
          </div>
        </div>

        {!loading && !signedIn ? (
          <div className="mt-4 rounded-xl border border-leaf/30 bg-card p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Lock className="h-4 w-4 shrink-0 text-leaf" />
              <div className="text-xs text-foreground/80">
                Sign in to access Nutri Points, claim rewards, and buy items from the Shop.
              </div>
            </div>
            <Link to="/auth" className="shrink-0">
              <Button size="sm" className="rounded-xl bg-leaf text-primary-foreground hover:bg-leaf/90">
                Sign in
              </Button>
            </Link>
          </div>
        ) : (
          <div className="mt-3 flex items-center justify-between rounded-xl border border-amber-200 dark:border-amber-800/60 bg-card/90 px-3.5 py-2.5">
            <span className="text-xs font-medium text-muted-foreground">Your Nutri Points</span>
            <span className="font-display text-xl font-bold text-amber-600 dark:text-amber-300 flex items-center gap-1.5">
              <Coins className="h-4 w-4" /> {app.pointsBalance.toLocaleString()}
            </span>
          </div>
        )}
      </section>

      {/* Shop Catalog */}
      <section className="space-y-3">
        <div className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-leaf">
          <Sparkles className="h-3.5 w-3.5" /> SHOP ITEMS
        </div>

        <div className="grid grid-cols-2 gap-3">
          {SHOP_ITEMS.map((item) => {
            const ownedBadge = item.kind === "badge" && app.ownedBadges.includes(item.id as BadgeId);
            const canAfford = signedIn && app.pointsBalance >= item.price;
            const isConsumable = item.kind === "consumable";

            return (
              <div
                key={item.id}
                className={`rounded-2xl border bg-card p-3.5 flex flex-col items-center text-center shadow-sm ${
                  isConsumable ? "col-span-2 border-emerald-200 dark:border-emerald-900/60" : ""
                }`}
              >
                <div className="my-1 flex items-center justify-center rounded-2xl bg-muted/40 p-3">
                  <ShopItemIcon id={item.id} size={104} />
                </div>

                <h2 className="mt-2 font-display text-base font-bold leading-tight">
                  {hi ? item.nameHi : item.name}
                </h2>
                <p className="mt-1 text-[11px] text-muted-foreground leading-snug">
                  {hi ? item.descriptionHi : item.description}
                </p>

                <div className="mt-2.5 inline-flex items-center gap-1 rounded-full bg-amber-100/80 dark:bg-amber-950/60 px-2.5 py-0.5 text-xs font-bold text-amber-700 dark:text-amber-300">
                  <Coins className="h-3.5 w-3.5" /> {item.price.toLocaleString()} pts
                </div>

                <Button
                  type="button"
                  disabled={!signedIn || ownedBadge || !canAfford}
                  onClick={() => handleBuy(item.id)}
                  className={`mt-3 w-full rounded-xl ${
                    ownedBadge
                      ? "bg-leaf-soft text-leaf hover:bg-leaf-soft"
                      : "bg-leaf text-primary-foreground hover:bg-leaf/90"
                  }`}
                >
                  {!signedIn ? (
                    "Sign in to buy"
                  ) : ownedBadge ? (
                    <>
                      <Check className="h-4 w-4" /> Owned
                    </>
                  ) : (
                    `Buy · ${item.price.toLocaleString()}`
                  )}
                </Button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Inventory */}
      <section className="space-y-3 pb-2">
        <div className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-leaf">
          <Package className="h-3.5 w-3.5" /> YOUR INVENTORY
        </div>

        {!signedIn ? (
          <div className="rounded-2xl border bg-card p-4 text-center text-xs text-muted-foreground">
            Sign in to view your bought badges and Streak Savers.
          </div>
        ) : !hasInventory ? (
          <div className="rounded-2xl border bg-card p-5 text-center text-xs text-muted-foreground">
            Your inventory is empty. Earn Nutri Points from streaks, daily scores, and #1 leaderboard ranks to buy items above!
          </div>
        ) : (
          <div className="space-y-2.5">
            {app.ownedBadges.map((badgeId) => {
              const item = getShopItem(badgeId);
              const equipped = app.equippedBadge === badgeId;
              return (
                <div
                  key={badgeId}
                  className={`rounded-2xl border bg-card p-3 flex items-center gap-3 ${
                    equipped ? "border-leaf ring-1 ring-leaf/30 bg-leaf-soft/30" : ""
                  }`}
                >
                  <div className="h-14 w-14 shrink-0 rounded-xl bg-muted/40 flex items-center justify-center">
                    <ShopItemIcon id={badgeId} size={52} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold truncate">{hi ? item.nameHi : item.name}</div>
                    <div className="text-[11px] text-muted-foreground">
                      {equipped ? "Equipped on Leaderboard & Settings" : "Badge · Ready to equip"}
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant={equipped ? "outline" : "default"}
                    onClick={() => handleEquip(badgeId)}
                    className={
                      equipped
                        ? "rounded-xl border-leaf text-leaf"
                        : "rounded-xl bg-leaf text-primary-foreground hover:bg-leaf/90"
                    }
                  >
                    {equipped ? "Unequip" : "Equip"}
                  </Button>
                </div>
              );
            })}

            {app.streakSavers > 0 && (
              <div
                className={`rounded-2xl border bg-card p-3 flex items-center gap-3 ${
                  app.streakBrokenToday ? "border-orange-300 bg-orange-50/70 dark:bg-orange-950/30" : ""
                }`}
              >
                <div className="h-14 w-14 shrink-0 rounded-xl bg-muted/40 flex items-center justify-center">
                  <ShopItemIcon id="streak-saver" size={52} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-bold">Streak Saver</span>
                    <span className="rounded-full bg-emerald-100 dark:bg-emerald-950 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                      ×{app.streakSavers}
                    </span>
                  </div>
                  <div className="text-[11px] text-muted-foreground leading-snug">
                    {app.streakBrokenToday ? (
                      <span className="text-orange-700 dark:text-orange-300 font-medium flex items-center gap-1">
                        <ShieldAlert className="h-3 w-3 shrink-0" /> Streak broken today — use now to save it!
                      </span>
                    ) : (
                      "Can only be used on the day your streak is broken."
                    )}
                  </div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  disabled={!app.streakBrokenToday}
                  onClick={handleUseStreakSaver}
                  className="rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-45"
                >
                  Use
                </Button>
              </div>
            )}
          </div>
        )}
      </section>
    </PhoneFrame>
  );
}
