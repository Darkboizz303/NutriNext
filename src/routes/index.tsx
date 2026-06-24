import { createFileRoute } from "@tanstack/react-router";
import { OnboardingForm } from "@/components/nw/OnboardingForm";
import { useApp } from "@/state/AppState";
import { PhoneFrame } from "@/components/nw/Shell";
import { FOODS, RECOMMENDED_IDS } from "@/data/foods";
import { Flame, Beef, Wheat, Droplet, Lightbulb, ChevronRight, Check, Leaf, Sparkles } from "lucide-react";
import { FoodSearchDialog } from "@/components/nw/FoodSearchDialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "NutriNext — Eat Right. Live Bright." },
      { name: "description", content: "Personalized nutrition tracker for Indian meals — calories, macros, and daily insights." },
    ],
  }),
  component: Home,
});

function Home() {
  const app = useApp();
  if (!app.user) return <OnboardingForm />;

  const macros = [
    { key: "Calories", icon: Flame, value: Math.round(app.totals.calories), target: app.calorieTarget, unit: "kcal", color: "var(--calorie)" },
    { key: "Protein", icon: Beef, value: Math.round(app.totals.protein), target: app.proteinTarget, unit: "g", color: "var(--protein)" },
    { key: "Carbs", icon: Wheat, value: Math.round(app.totals.carbs), target: app.carbsTarget, unit: "g", color: "var(--carbs)" },
    { key: "Fat", icon: Droplet, value: Math.round(app.totals.fat), target: app.fatTarget, unit: "g", color: "var(--fat)" },
  ];

  const deficiencies = [
    app.totals.protein < app.proteinTarget * 0.8 && {
      level: "Low", name: "Protein", desc: `${Math.max(0, Math.round(app.proteinTarget - app.totals.protein))}g less than needed`, color: "bg-red-100 text-red-600",
    },
    { level: "Low", name: "Iron", desc: "35% below target", color: "bg-amber-100 text-amber-700" },
    { level: "Low", name: "Vitamin D", desc: "40% below target", color: "bg-amber-100 text-amber-700" },
  ].filter(Boolean) as { level: string; name: string; desc: string; color: string }[];

  const healthScore = Math.min(100, Math.round((app.totals.calories / app.calorieTarget) * 100));

  return (
    <PhoneFrame>
      {/* Daily overview */}
      <section className="rounded-2xl border bg-card p-4">
        <h2 className="text-xs font-bold tracking-wider text-leaf mb-3">DAILY OVERVIEW</h2>
        <div className="grid grid-cols-4 gap-3">
          {macros.map((m) => {
            const pct = Math.min(100, Math.round((m.value / m.target) * 100 || 0));
            const Icon = m.icon;
            return (
              <div key={m.key} className="text-center">
                <div className="flex items-center justify-center gap-1 text-xs text-foreground/80">
                  <Icon className="h-3.5 w-3.5" style={{ color: m.color }} />
                  <span className="font-medium">{m.key}</span>
                </div>
                <div className="mt-1.5 font-display text-xl font-bold" style={{ color: m.color }}>
                  {m.value}<span className="text-xs text-muted-foreground"> / {m.target}</span>
                </div>
                <div className="text-[10px] text-muted-foreground">{m.unit}</div>
                <div className="mt-2 h-1.5 w-full rounded-full bg-muted overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: m.color }} />
                </div>
                <div className="text-[10px] mt-1" style={{ color: m.color }}>{pct}%</div>
              </div>
            );
          })}
        </div>

        {/* Deficiencies */}
        <div className="mt-5 border-t pt-4">
          <h3 className="text-xs font-bold tracking-wider text-red-500 mb-3">DEFICIENCIES TODAY</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {deficiencies.map((d, i) => (
              <div key={i} className={`flex items-center gap-2 rounded-xl ${d.color} px-3 py-2`}>
                <span className="text-[10px] font-semibold rounded-full bg-white/70 px-2 py-0.5">{d.level}</span>
                <div className="leading-tight">
                  <div className="text-xs font-semibold">{d.name}</div>
                  <div className="text-[10px] opacity-80">{d.desc}</div>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground flex items-start gap-1.5">
            <Lightbulb className="h-3.5 w-3.5 text-amber-500 mt-0.5 shrink-0" />
            Tip: Include more protein rich foods and get some sunlight for Vitamin D.
          </p>
        </div>
      </section>

      {/* Recommended */}
      <section className="rounded-2xl bg-leaf-soft/60 p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-bold tracking-wider text-leaf">RECOMMENDED FOR YOU</h2>
          <button className="text-xs text-leaf flex items-center gap-0.5">See All <ChevronRight className="h-3 w-3" /></button>
        </div>
        <div className="flex gap-3 overflow-x-auto -mx-1 px-1 pb-1">
          {RECOMMENDED_IDS.map((id) => {
            const f = FOODS.find((x) => x.id === id)!;
            return (
              <FoodSearchDialog
                key={id}
                trigger={
                  <button className="shrink-0 w-28 text-left">
                    <div className="h-24 w-28 rounded-xl bg-card border flex items-center justify-center text-4xl">{f.emoji}</div>
                    <div className="mt-1.5 text-sm font-semibold leading-tight">{f.name}</div>
                    <div className="text-[11px] text-leaf">{f.tag ?? "Healthy pick"}</div>
                  </button>
                }
              />
            );
          })}
        </div>
      </section>

      {/* Foods eaten today */}
      <section className="rounded-2xl border bg-card p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-bold tracking-wider text-leaf">FOODS EATEN TODAY</h2>
          <button className="text-xs text-leaf flex items-center gap-0.5">See All <ChevronRight className="h-3 w-3" /></button>
        </div>
        {app.todayLogs.length === 0 && (
          <div className="text-center text-sm text-muted-foreground py-6">
            No meals logged yet today.<br />
            <FoodSearchDialog trigger={<button className="text-leaf font-medium mt-2">+ Add your first meal</button>} />
          </div>
        )}
        <ul className="divide-y">
          {app.todayLogs.map((l) => (
            <li key={l.id} className="flex items-center gap-3 py-2.5">
              <div className="h-10 w-10 rounded-lg bg-leaf-soft flex items-center justify-center text-xl">{l.food.emoji}</div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold truncate">{l.food.name}</div>
                <div className="text-[11px] text-muted-foreground">{l.meal} • {l.time}</div>
              </div>
              <div className="text-right">
                <div className="text-sm font-semibold">{l.food.calories} <span className="text-[10px] text-muted-foreground">kcal</span></div>
                <div className="text-[11px] text-muted-foreground">{l.food.protein}g Protein</div>
              </div>
              <div className="h-6 w-6 rounded-full bg-leaf-soft flex items-center justify-center">
                <Check className="h-3.5 w-3.5 text-leaf" />
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Health score */}
      <section className="rounded-2xl bg-leaf-soft/60 p-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Leaf className="h-5 w-5 text-leaf" />
          <p className="text-sm">Great job! You're making healthy choices.</p>
        </div>
        <div className="flex items-center gap-2">
          <RingScore value={healthScore} />
          <span className="text-sm font-semibold text-leaf">Health Score</span>
        </div>
      </section>
    </PhoneFrame>
  );
}

function RingScore({ value }: { value: number }) {
  const r = 18;
  const c = 2 * Math.PI * r;
  const off = c - (value / 100) * c;
  return (
    <svg width="44" height="44" viewBox="0 0 44 44">
      <circle cx="22" cy="22" r={r} stroke="var(--leaf-soft)" strokeWidth="4" fill="none" />
      <circle
        cx="22" cy="22" r={r} stroke="var(--leaf)" strokeWidth="4" fill="none"
        strokeDasharray={c} strokeDashoffset={off} strokeLinecap="round"
        transform="rotate(-90 22 22)"
      />
      <text x="22" y="26" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--leaf)">{value}%</text>
    </svg>
  );
}
