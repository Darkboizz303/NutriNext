import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useApp, type Diet } from "@/state/AppState";
import { PhoneFrame } from "@/components/nw/Shell";
import { Switch } from "@/components/ui/switch";
import { Leaf, Drumstick, Sprout, Egg, Target, Ruler, Sun, Bell, User, Shield, Info, LogOut, ChevronRight, Check } from "lucide-react";

export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [{ title: "Settings — NutriWise" }] }),
  component: SettingsPage,
});

const DIETS: { key: Diet; label: string; icon: any }[] = [
  { key: "Vegetarian", label: "Vegetarian", icon: Leaf },
  { key: "Non Vegetarian", label: "Non Vegetarian", icon: Drumstick },
  { key: "Vegan", label: "Vegan", icon: Sprout },
  { key: "Eggetarian", label: "Eggetarian", icon: Egg },
];

function SettingsPage() {
  const app = useApp();
  const nav = useNavigate();

  return (
    <PhoneFrame showClose>
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">Settings</h1>
          <p className="text-sm text-muted-foreground">Customize your experience</p>
        </div>
        <div className="h-14 w-14 rounded-full bg-leaf-soft flex items-center justify-center">
          <Leaf className="h-7 w-7 text-leaf" />
        </div>
      </div>

      <section className="rounded-2xl border bg-card p-4">
        <div className="text-leaf font-semibold">1. Diet Preference</div>
        <p className="text-xs text-muted-foreground">Choose your diet type</p>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {DIETS.map((d) => {
            const Icon = d.icon;
            const active = app.diet === d.key;
            return (
              <button
                key={d.key}
                onClick={() => app.setDiet(d.key)}
                className={`relative rounded-2xl border p-2 flex flex-col items-center gap-1 text-[11px] ${active ? "border-leaf bg-leaf-soft/50" : "border-border"}`}
              >
                <Icon className={`h-6 w-6 ${active ? "text-leaf" : "text-muted-foreground"}`} />
                <span className="text-center leading-tight">{d.label}</span>
                {active && <span className="absolute top-1 right-1 h-4 w-4 rounded-full bg-leaf flex items-center justify-center"><Check className="h-2.5 w-2.5 text-primary-foreground" /></span>}
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-muted-foreground bg-leaf-soft/40 rounded-xl px-3 py-2">
          ℹ️ We will personalize recommendations based on your diet preference.
        </p>
      </section>

      <section className="rounded-2xl border bg-card divide-y">
        <Row icon={Target} num="2." title="Daily Calorie Goal" sub="Set your daily calorie target" value={`${app.calorieTarget} kcal`} onClick={() => {
          const v = prompt("Daily calorie goal", String(app.calorieTarget));
          if (v) app.setCalorieGoal(parseInt(v));
        }} />
        <Row icon={Ruler} num="3." title="Units" sub="Choose your preferred units" value={app.units === "Metric" ? "Metric (kg, cm)" : "Imperial (lb, in)"} onClick={() => app.setUnits(app.units === "Metric" ? "Imperial" : "Metric")} />
        <Row icon={Sun} num="4." title="Theme" sub="Choose app appearance" value={app.darkMode ? "Dark Mode" : "Light Mode"} onClick={app.toggleDark} />
        <Row icon={Bell} num="5." title="Notifications" sub="Manage reminders and alerts" right={<Switch checked={app.notifications} onCheckedChange={app.toggleNotifications} />} />
        <Row icon={User} num="6." title="Profile" sub="Manage your personal details" />
        <Row icon={Shield} num="7." title="Privacy" sub="Privacy policy and data settings" />
        <Row icon={Info} num="8." title="About NutriWise" sub="App version and info" />
      </section>

      <button
        onClick={() => { app.resetUser(); nav({ to: "/onboarding" }); }}
        className="w-full rounded-2xl bg-leaf-soft/60 py-3 text-destructive font-semibold flex items-center justify-center gap-2"
      >
        <LogOut className="h-4 w-4" /> Log Out
      </button>
    </PhoneFrame>
  );
}

function Row({ icon: Icon, num, title, sub, value, right, onClick }: any) {
  return (
    <button onClick={onClick} className="w-full flex items-center gap-3 p-3 text-left hover:bg-muted/40">
      <div className="h-9 w-9 rounded-xl bg-leaf-soft flex items-center justify-center"><Icon className="h-4 w-4 text-leaf" /></div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold text-leaf">{num} {title}</div>
        <div className="text-xs text-muted-foreground">{sub}</div>
      </div>
      {right ? right : (
        <div className="flex items-center gap-1 text-xs text-leaf">
          {value && <span>{value}</span>}
          <ChevronRight className="h-4 w-4" />
        </div>
      )}
    </button>
  );
}
