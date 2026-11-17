import { useEffect, useMemo, useState } from "react";
import { useNavigate, Link } from "@tanstack/react-router";
import { useApp, type Activity, type Gender, type Goal, type Diet } from "@/state/AppState";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Leaf, Lightbulb, Mail, CheckCircle2, UserRound, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { suggestGoal } from "@/lib/goal-suggestion";
import { weightFromKg, weightLabel, weightToKg } from "@/lib/units";
import { CONDITIONS, cleanConditions, type ConditionId } from "@/data/conditions";
import { useSession } from "@/hooks/use-session";
import { lovable } from "@/integrations/lovable/index";

const TIPS = [
  "You can use your cheat day to eat anything you want and your streak won't be affected — but use it wisely!",
  "Log meals right after eating so your daily score stays accurate.",
  "Water counts too — aim for your daily glass target to hit a perfect score.",
  "Protein overages never break your streak, so don't stress an extra egg.",
  "Small deficits beat crash diets — we cap goals at a safe ~500 kcal/day change.",
  "You can log water from the Add Meal menu — pick a glass or a full bottle.",
  "Don't forget to log the number of chapatis you ate — each one adds up (try Half, 1, 2, or 3 pieces).",
  "Don't add random foods just to boost your score — you're only fooling yourself.",
];

export function OnboardingForm() {
  const { saveUser, user, diet: currentDiet, setDiet, language, units, setUnits } = useApp();
  const wUnit = weightLabel(units);
  const hindi = language === "Hindi";
  const nav = useNavigate();
  const { user: authUser, loading: authLoading } = useSession();
  const isEditing = !!user;

  const [name, setName] = useState(user?.name ?? "");
  const [age, setAge] = useState(String(user?.age ?? 25));
  const [gender, setGender] = useState<Gender>(user?.gender ?? "Male");
  const [height, setHeight] = useState(String(user?.height ?? 170));
  const [heightUnit, setHeightUnit] = useState<"cm" | "ftin">(units === "Imperial" ? "ftin" : "cm");
  const initialCm = user?.height ?? 170;
  const [feet, setFeet] = useState(String(Math.floor(initialCm / 2.54 / 12)));
  const [inches, setInches] = useState(String(Math.round((initialCm / 2.54) % 12)));
  const [weight, setWeight] = useState(String(weightFromKg(user?.weight ?? 65, units)));
  const [activity, setActivity] = useState<Activity>(user?.activityLevel ?? "Moderately Active");
  const [goal, setGoal] = useState<Goal>(user?.goal ?? "Maintain Weight");
  // Until the person picks a goal themselves, we keep it on the one that suits their height and weight.
  const [goalTouched, setGoalTouched] = useState(!!user);
  const [diet, setDietLocal] = useState<Diet>(currentDiet);
  const [conditions, setConditions] = useState<ConditionId[]>(cleanConditions(user?.conditions));
  const toggleCondition = (id: ConditionId) =>
    setConditions((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
  const [tipIdx, setTipIdx] = useState(0);

  const heightCm =
    heightUnit === "cm"
      ? parseFloat(height)
      : Math.round(((parseInt(feet || "0") * 12 + parseFloat(inches || "0")) * 2.54) * 10) / 10;

  const weightKg = weightToKg(parseFloat(weight), units); // what was typed, in kg
  const suggestion = useMemo(
    () => suggestGoal({ age: parseInt(age, 10), heightCm, weightKg }),
    [age, heightCm, weightKg],
  );
  useEffect(() => {
    if (!goalTouched && suggestion) setGoal(suggestion.goal);
  }, [goalTouched, suggestion]);

  function switchWeightUnit() {
    const next = units === "Metric" ? "Imperial" : "Metric";
    const n = parseFloat(weight);
    if (Number.isFinite(n)) setWeight(String(weightFromKg(weightToKg(n, units), next)));
    setUnits(next);
    switchHeightUnit(next === "Imperial" ? "ftin" : "cm");
  }

  function switchHeightUnit(next: "cm" | "ftin") {
    if (next === heightUnit) return;
    if (next === "ftin") {
      const total = (parseFloat(height) || 0) / 2.54;
      setFeet(String(Math.floor(total / 12)));
      setInches(String(Math.round(total % 12)));
    } else {
      setHeight(String(Math.round((parseInt(feet || "0") * 12 + parseFloat(inches || "0")) * 2.54)));
    }
    setHeightUnit(next);
  }


  useEffect(() => {
    if (isEditing) return;
    const id = setInterval(() => setTipIdx((i) => (i + 1) % TIPS.length), 5000);
    return () => clearInterval(id);
  }, [isEditing]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const ageN = parseInt(age, 10);
    const weightN = Math.round(weightKg * 10) / 10; // always saved in kg
    if (!name.trim()) return void toast.error("Please enter your name.");
    if (!Number.isInteger(ageN) || ageN < 5 || ageN > 120) return void toast.error("Please enter an age between 5 and 120.");
    if (!Number.isFinite(heightCm) || heightCm < 80 || heightCm > 250) return void toast.error("Please enter a height between 80 and 250 cm.");
    if (!Number.isFinite(weightN) || weightN < 20 || weightN > 300) return void toast.error(`Please enter a weight between ${weightFromKg(20, units)} and ${weightFromKg(300, units)} ${wUnit}.`);
    saveUser({
      name: name.trim(), age: ageN, gender,
      height: heightCm, weight: weightN,
      activityLevel: activity, goal, conditions,
    });
    setDiet(diet);
    if (isEditing) {
      toast.success("Profile updated");
      nav({ to: "/settings" });
    } else {
      // New user: leave this form (it may be open on /onboarding after sign-in) and land on the dashboard.
      nav({ to: "/" });
    }
  }

  async function google() {
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin + "/onboarding",
    });
    if (result.error) toast.error("Google sign-in failed. Please try again.");
  }

  return (
    <div className="min-h-screen flex justify-center bg-muted/40">
      <div className="w-full max-w-[480px] bg-background p-6">
        <div className="flex items-center gap-2 font-display text-3xl font-bold text-leaf mt-6">
          NutriNext <Leaf className="h-5 w-5" />
        </div>
        <p className="text-sm text-muted-foreground mt-1">{isEditing ? "Update your details anytime." : "Let's personalize your health journey."}</p>

        {!authLoading && (
          <section className="mt-5 rounded-2xl border border-leaf/20 bg-leaf-soft/50 p-4">
            {authUser ? (
              <div className="flex items-center gap-2 text-sm">
                <CheckCircle2 className="h-4 w-4 text-leaf shrink-0" />
                <span className="truncate">
                  Signed in as <span className="font-semibold text-leaf">{authUser.email}</span>
                </span>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2 text-sm font-semibold text-leaf">
                  <UserRound className="h-4 w-4 shrink-0" /> Guest user
                </div>
                <p className="text-xs text-foreground/70 mt-1">
                  You can use the whole app as a guest. To appear on the leaderboards, you have to sign in.
                </p>
                <div className="mt-3 flex gap-2">
                  <Button
                    type="button"
                    onClick={google}
                    className="flex-1 h-10 rounded-xl bg-leaf hover:bg-leaf/90 text-primary-foreground"
                  >
                    <Mail className="h-4 w-4" /> Sign in
                  </Button>
                  <Link to="/auth" className="flex-1">
                    <Button type="button" variant="outline" className="w-full h-10 rounded-xl">
                      Log in
                    </Button>
                  </Link>
                </div>
              </>
            )}
          </section>
        )}



        <form onSubmit={submit} data-tour="onboarding-form" className="mt-6 space-y-4">
          <Field label="Name">
            <Input required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Age">
              <Input required type="number" value={age} onChange={(e) => setAge(e.target.value)} />
            </Field>
            <Field label="Gender">
              <Select value={gender} onValueChange={(v) => setGender(v as Gender)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Male">Male</SelectItem>
                  <SelectItem value="Female">Female</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs text-muted-foreground">Height</Label>
              <div className="flex rounded-lg border overflow-hidden text-[11px]">
                {(["cm", "ftin"] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => switchHeightUnit(u)}
                    className={`px-2 py-0.5 ${heightUnit === u ? "bg-leaf text-primary-foreground" : "text-muted-foreground hover:text-leaf"}`}
                  >
                    {u === "cm" ? "cm" : "ft / in"}
                  </button>
                ))}
              </div>
            </div>
            {heightUnit === "cm" ? (
              <Input required type="number" value={height} onChange={(e) => setHeight(e.target.value)} placeholder="170" />
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <div className="relative">
                  <Input required type="number" min={1} max={8} value={feet} onChange={(e) => setFeet(e.target.value)} placeholder="5" />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">ft</span>
                </div>
                <div className="relative">
                  <Input required type="number" min={0} max={11} value={inches} onChange={(e) => setInches(e.target.value)} placeholder="7" />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">in</span>
                </div>
              </div>
            )}
            {heightUnit === "ftin" && (
              <p className="text-[11px] text-muted-foreground">= {heightCm || 0} cm</p>
            )}
          </div>
          <Field label={`Weight (${wUnit})`}>
            <Input required type="number" step="0.1" value={weight} onChange={(e) => setWeight(e.target.value)} />
            <button type="button" onClick={switchWeightUnit} className="text-[11px] text-leaf underline underline-offset-2">
              Use {units === "Metric" ? "pounds (lb) and feet" : "kilograms (kg) and cm"} instead
            </button>
          </Field>

          <Field label="Activity Level">
            <Select value={activity} onValueChange={(v) => setActivity(v as Activity)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {(["Sedentary", "Lightly Active", "Moderately Active", "Very Active", "Extra Active"] as Activity[]).map((a) => (
                  <SelectItem key={a} value={a}>{a}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Your Goal">
            <Select value={goal} onValueChange={(v) => { setGoal(v as Goal); setGoalTouched(true); }}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {(["Maintain Weight", "Lose Weight", "Gain Weight"] as Goal[]).map((g) => (
                  <SelectItem key={g} value={g}>
                    {g}
                    {suggestion?.goal === g && (
                      <span className="ml-2 rounded-full bg-leaf-soft px-1.5 py-0.5 text-[10px] font-semibold text-leaf">Recommended</span>
                    )}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {suggestion && (
              <div className="mt-1.5 rounded-lg border border-leaf/30 bg-leaf-soft/50 p-2 text-[11px] leading-snug">
                <p className="text-foreground/80">{suggestion.message}</p>
                <p className="mt-1 text-muted-foreground">BMI is only a guide. It can't tell muscle from fat, so pick what suits you.</p>
                {goal !== suggestion.goal && (
                  <button
                    type="button"
                    onClick={() => { setGoal(suggestion.goal); setGoalTouched(false); }}
                    className="mt-1.5 font-semibold text-leaf underline underline-offset-2"
                  >
                    Use the suggested goal: {suggestion.goal}
                  </button>
                )}
              </div>
            )}
            {goal === "Lose Weight" && (
              <p className="mt-1.5 text-[11px] leading-snug text-muted-foreground">
                Safety: if you are under 18 or underweight (BMI below 18.5), NutriNext does not set a calorie deficit — it uses maintenance calories instead.
              </p>
            )}
          </Field>
          <Field label="Diet Preference">
            <Select value={diet} onValueChange={(v) => setDietLocal(v as Diet)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {(["Vegetarian", "Non Vegetarian", "Vegan", "Eggetarian"] as Diet[]).map((d) => (
                  <SelectItem key={d} value={d}>{d}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs text-muted-foreground">
                {hindi ? "स्वास्थ्य स्थितियाँ" : "Health conditions"}{" "}
                <span className="text-muted-foreground/70">{hindi ? "(वैकल्पिक)" : "(optional)"}</span>
              </Label>
              {conditions.length > 0 && (
                <button type="button" onClick={() => setConditions([])} className="text-xs text-leaf underline-offset-2 hover:underline">
                  {hindi ? "हटाएँ" : "Clear"}
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {CONDITIONS.map((c) => {
                const on = conditions.includes(c.id);
                return (
                  <button
                    type="button"
                    key={c.id}
                    onClick={() => toggleCondition(c.id)}
                    aria-pressed={on}
                    className={cn(
                      "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-all active:scale-95",
                      on ? "border-leaf bg-leaf-soft font-semibold text-leaf" : "bg-card text-muted-foreground hover:border-leaf/50",
                    )}
                  >
                    <span>{c.emoji}</span>
                    {hindi ? c.hi : c.en}
                    {on && <Check className="h-3 w-3" />}
                  </button>
                );
              })}
            </div>
            <p className="rounded-lg bg-leaf-soft/60 px-3 py-2 text-[11px] leading-snug text-muted-foreground">
              {hindi
                ? "वैकल्पिक। NutriNext इसका उपयोग सिर्फ़ खाने के सुझाव और मील प्लान को आपके लिए बेहतर बनाने में करता है (जैसे डायबिटीज़ चुनने पर कम चीनी)। यह सामान्य सलाह है, चिकित्सकीय सलाह नहीं — हमेशा अपने डॉक्टर की सलाह मानें।"
                : "Optional. NutriNext uses this only to make food suggestions and meal plans more suitable for you (for example, less sugar if you pick diabetes). It is general guidance, not medical advice — always follow your doctor's plan."}
            </p>
          </div>
          <Button type="submit" data-tour="onboarding-submit" className="w-full h-12 rounded-xl bg-leaf hover:bg-leaf/90 text-primary-foreground text-base transition-transform active:scale-95">
            {isEditing ? "Save Changes" : "Get Started"}
          </Button>
        </form>

        {!isEditing && (
          <div className="mt-6 mb-4 rounded-2xl border border-leaf/20 bg-leaf-soft/60 p-4 flex gap-3 items-start">
            <div className="h-8 w-8 rounded-full bg-leaf/15 flex items-center justify-center shrink-0">
              <Lightbulb className="h-4 w-4 text-leaf" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-leaf uppercase tracking-wide">Tip</div>
              <p key={tipIdx} className="text-sm text-foreground/80 mt-1 animate-in fade-in slide-in-from-bottom-1 duration-500">
                {TIPS[tipIdx]}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}
