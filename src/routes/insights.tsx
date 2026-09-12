import { createFileRoute } from "@tanstack/react-router";
import { OnboardingForm } from "@/components/nw/OnboardingForm";
import { useApp } from "@/state/AppState";
import { PhoneFrame } from "@/components/nw/Shell";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis, PieChart, Pie, Cell } from "recharts";

export const Route = createFileRoute("/insights")({
  head: () => ({ meta: [{ title: "Nutritional Status — NutriNext" }] }),
  component: Insights,
});

function Insights() {
  const app = useApp();
  if (!app.user) {
    if (app.cloudRestoring) return <div className="min-h-screen bg-muted/40" />;
    return <OnboardingForm />;
  }

  const days = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const date = d.toISOString().slice(0, 10);
    const cals = app.logs
      .filter((l) => l.date === date)
      .reduce((s, l) => s + (app.getFood(l.foodId)?.calories ?? 0), 0);
    return { day: d.toLocaleDateString(undefined, { weekday: "short" }), cals };
  });

  const macroData = [
    { name: "Protein", value: app.totals.protein, color: "var(--protein)" },
    { name: "Carbs", value: app.totals.carbs, color: "var(--carbs)" },
    { name: "Fat", value: app.totals.fat, color: "var(--fat)" },
  ];

  return (
    <PhoneFrame>
      <section className="rounded-2xl border bg-card p-4">
        <h2 className="text-xs font-bold tracking-wider text-leaf mb-3">CALORIES LAST 7 DAYS</h2>
        <div className="h-48">
          <ResponsiveContainer>
            <BarChart data={days}>
              <XAxis dataKey="day" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis hide />
              <Tooltip cursor={{ fill: "var(--muted)" }} />
              <Bar dataKey="cals" fill="var(--leaf)" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="rounded-2xl border bg-card p-4">
        <h2 className="text-xs font-bold tracking-wider text-leaf mb-3">MACRO BREAKDOWN — TODAY</h2>
        <div className="h-48 flex items-center">
          <ResponsiveContainer>
            <PieChart>
              <Pie data={macroData} dataKey="value" innerRadius={40} outerRadius={70} paddingAngle={3}>
                {macroData.map((m) => <Cell key={m.name} fill={m.color} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-2 pr-4">
            {macroData.map((m) => (
              <div key={m.name} className="flex items-center gap-2 text-xs">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: m.color }} />
                <span className="font-medium w-14">{m.name}</span>
                <span className="text-muted-foreground">{Math.round(m.value)}g</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="rounded-2xl bg-leaf-soft/60 p-4 text-sm">
        <div className="font-semibold text-leaf">Weekly Summary</div>
        <p className="text-xs text-muted-foreground mt-1">
          Avg {Math.round(days.reduce((s, d) => s + d.cals, 0) / 7)} kcal/day across the last 7 days. Keep going — consistency beats perfection.
        </p>
      </section>
    </PhoneFrame>
  );
}
