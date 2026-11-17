import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { OnboardingForm } from "@/components/nw/OnboardingForm";
import { useApp } from "@/state/AppState";
import { PhoneFrame } from "@/components/nw/Shell";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis, PieChart, Pie, Cell } from "recharts";
import { DayDetailsDialog } from "@/components/nw/DayDetailsDialog";
import { WeightProgressCard } from "@/components/nw/WeightProgressCard";
import { localDateKey, shiftDateKey } from "@/lib/dates";

export const Route = createFileRoute("/insights")({
  head: () => ({ meta: [{ title: "Nutritional Status — NutriNext" }] }),
  component: Insights,
});

function Insights() {
  const app = useApp();
  const [selectedDay, setSelectedDay] = useState<string | null>(null); // the day whose nutrition is open
  if (!app.user) return <OnboardingForm />;

  const todayKey = localDateKey();
  const days = Array.from({ length: 7 }).map((_, i) => {
    const date = shiftDateKey(todayKey, -(6 - i));
    const [y, m, dd] = date.split("-").map(Number);
    // each log counts all of its servings (quantity), same as the daily totals
    const cals = Math.round(
      app.logs
        .filter((l) => l.date === date)
        .reduce((s, l) => s + (app.getFood(l.foodId)?.calories ?? 0) * (l.quantity ?? 1), 0),
    );
    return { date, day: new Date(y, m - 1, dd).toLocaleDateString(undefined, { weekday: "short" }), cals };
  });
  const loggedDays = days.filter((d) => d.cals > 0);
  const avgCals = loggedDays.length ? Math.round(loggedDays.reduce((s, d) => s + d.cals, 0) / loggedDays.length) : 0;

  const macroData = [
    { name: "Protein", value: app.totals.protein, color: "var(--protein)" },
    { name: "Carbs", value: app.totals.carbs, color: "var(--carbs)" },
    { name: "Fat", value: app.totals.fat, color: "var(--fat)" },
  ];

  return (
    <PhoneFrame>
      <section data-tour="insights-chart" className="rounded-2xl border bg-card p-4">
        <h2 className="text-xs font-bold tracking-wider text-leaf mb-3">CALORIES LAST 7 DAYS</h2>
        <div className="h-48">
          <ResponsiveContainer>
            <BarChart data={days}>
              <XAxis dataKey="day" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis hide />
              <Tooltip cursor={{ fill: "var(--muted)" }} />
              <Bar dataKey="cals" fill="var(--leaf)" radius={[8, 8, 0, 0]} cursor="pointer" onClick={(_: unknown, index: number) => setSelectedDay(days[index]?.date ?? null)} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="mt-2 text-[11px] text-muted-foreground">Tap a day to see what you ate.</p>
        <div className="mt-2 grid grid-cols-7 gap-1">
          {days.map((d) => (
            <button
              key={d.date}
              type="button"
              onClick={() => setSelectedDay(d.date)}
              className={`rounded-lg border px-0.5 py-1.5 text-center text-[10px] leading-tight ${d.date === todayKey ? "border-leaf bg-leaf-soft/60 text-leaf" : "bg-card"}`}
            >
              <div className="font-semibold">{d.day}</div>
              <div className="text-muted-foreground">{d.cals ? d.cals : "–"}</div>
            </button>
          ))}
        </div>
      </section>

      <section
        role="button"
        tabIndex={0}
        onClick={() => setSelectedDay(todayKey)}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setSelectedDay(todayKey); }}
        className="cursor-pointer rounded-2xl border bg-card p-4"
      >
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
        <p className="mt-1 text-[11px] text-muted-foreground">Tap to see everything you ate today.</p>
      </section>

      <WeightProgressCard />

      <section className="rounded-2xl bg-leaf-soft/60 p-4 text-sm">
        <div className="font-semibold text-leaf">Weekly Summary</div>
        <p className="text-xs text-muted-foreground mt-1">
          {loggedDays.length
            ? `Avg ${avgCals} kcal/day across the ${loggedDays.length} day${loggedDays.length > 1 ? "s" : ""} you logged this week. Keep going — consistency beats perfection.`
            : "Log a meal to see your weekly summary. Consistency beats perfection."}
        </p>
      </section>
      <DayDetailsDialog date={selectedDay} onOpenChange={(v) => { if (!v) setSelectedDay(null); }} />
    </PhoneFrame>
  );
}
