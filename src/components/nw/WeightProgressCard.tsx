import { useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { WeightDialog } from "@/components/nw/WeightDialog";
import { useApp } from "@/state/AppState";
import { localDateKey } from "@/lib/dates";
import { formatWeight, weightFromKg, weightLabel } from "@/lib/units";
import { assessProgress, changeSinceStart } from "@/lib/weight-progress";
import { bmiOf, suggestGoal } from "@/lib/goal-suggestion";

const STATUS_COLOR: Record<string, string> = {
  "on-track": "text-leaf",
  "too-slow": "text-amber-600",
  "too-fast": "text-destructive",
  "wrong-direction": "text-destructive",
  growing: "text-muted-foreground",
  "not-enough-data": "text-muted-foreground",
};

const shortDate = (date: string) => {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: "numeric", month: "short" });
};

/** Weight check-ins, a progress chart, and whether the person is moving the right way for their goal. */
export function WeightProgressCard() {
  const app = useApp();
  const [open, setOpen] = useState(false);
  const user = app.user;
  if (!user) return null;

  const log = app.weightLog;
  const unit = weightLabel(app.units);
  const since = changeSinceStart(log);
  const progress = assessProgress({ goal: user.goal, age: user.age, log, today: localDateKey(), units: app.units });
  // the change in the units being shown (rounded the same way as the numbers beside it)
  const diffShown = since ? Math.round((weightFromKg(since.latest, app.units) - weightFromKg(since.start, app.units)) * 10) / 10 : 0;
  const bmi = bmiOf(user.height, user.weight);
  const suggestion = user.age >= 18 ? suggestGoal({ age: user.age, heightCm: user.height, weightKg: user.weight }) : null;
  // e.g. the person wanted to lose weight and is now in the healthy range
  const reachedHealthy = !!suggestion && suggestion.goal === "Maintain Weight" && user.goal !== "Maintain Weight";
  const data = log.slice(-12).map((e) => ({ label: shortDate(e.date), value: weightFromKg(e.weight, app.units) }));

  return (
    <section className="rounded-2xl border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-bold tracking-wider text-leaf">WEIGHT PROGRESS</h2>
        <Button size="sm" onClick={() => setOpen(true)} className="h-8 rounded-xl bg-leaf text-primary-foreground hover:bg-leaf/90">Log weight</Button>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl border p-2">
          <div className="text-base font-semibold">{formatWeight(user.weight, app.units)}</div>
          <div className="text-[11px] text-muted-foreground">Now</div>
        </div>
        <div className="rounded-xl border p-2">
          <div className="text-base font-semibold">
            {since && log.length > 1 ? `${diffShown > 0 ? "+" : ""}${diffShown} ${unit}` : "–"}
          </div>
          <div className="text-[11px] text-muted-foreground">Since start</div>
        </div>
        <div className="rounded-xl border p-2">
          <div className="text-base font-semibold">{bmi}</div>
          <div className="text-[11px] text-muted-foreground">BMI</div>
        </div>
      </div>

      {data.length >= 2 ? (
        <div className="mt-3 h-40">
          <ResponsiveContainer>
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis hide domain={["dataMin - 1", "dataMax + 1"]} />
              <Tooltip formatter={(v: number) => [`${v} ${unit}`, "Weight"]} />
              <Line type="monotone" dataKey="value" stroke="var(--leaf)" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <p className="mt-3 text-xs text-muted-foreground">Log your weight once a week and your progress chart will appear here.</p>
      )}

      <p className={`mt-2 text-xs font-medium ${STATUS_COLOR[progress.status]}`}>{progress.message}</p>
      <p className="mt-1 text-[11px] text-muted-foreground">
        Your daily goals update with your weight: {Math.round(app.calorieTarget)} kcal · {Math.round(app.proteinTarget)} g protein.
      </p>

      {reachedHealthy && (
        <div className="mt-3 rounded-xl border border-leaf/30 bg-leaf-soft/50 p-3 text-xs">
          <p className="text-foreground/80">Your BMI is {bmi}, which is now in the healthy range. Do you want to keep your weight steady from here?</p>
          <button
            type="button"
            onClick={() => { app.updateUser({ goal: "Maintain Weight" }); toast.success("Goal changed to Maintain Weight"); }}
            className="mt-1.5 font-semibold text-leaf underline underline-offset-2"
          >
            Switch my goal to Maintain Weight
          </button>
        </div>
      )}

      <WeightDialog open={open} onOpenChange={setOpen} />
    </section>
  );
}
