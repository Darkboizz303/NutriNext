import { useEffect, useState } from "react";
import { useNavigate, Link } from "@tanstack/react-router";
import { useApp, type Activity, type Gender, type Goal, type Diet } from "@/state/AppState";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Leaf, Lightbulb, Mail, CheckCircle2, UserRound } from "lucide-react";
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
  const { saveUser, user, diet: currentDiet, setDiet } = useApp();
  const nav = useNavigate();
  const { user: authUser, loading: authLoading } = useSession();
  const isEditing = !!user;
  const [guest, setGuest] = useState(() => {
    try { return localStorage.getItem("nn_guest") === "1"; } catch { return false; }
  });

  const [name, setName] = useState(user?.name ?? "");
  const [age, setAge] = useState(String(user?.age ?? 25));
  const [gender, setGender] = useState<Gender>(user?.gender ?? "Male");
  const [height, setHeight] = useState(String(user?.height ?? 170));
  const [heightUnit, setHeightUnit] = useState<"cm" | "ftin">("cm");
  const initialCm = user?.height ?? 170;
  const [feet, setFeet] = useState(String(Math.floor(initialCm / 2.54 / 12)));
  const [inches, setInches] = useState(String(Math.round((initialCm / 2.54) % 12)));
  const [weight, setWeight] = useState(String(user?.weight ?? 65));
  const [activity, setActivity] = useState<Activity>(user?.activityLevel ?? "Moderately Active");
  const [goal, setGoal] = useState<Goal>(user?.goal ?? "Maintain Weight");
  const [diet, setDietLocal] = useState<Diet>(currentDiet);
  const [tipIdx, setTipIdx] = useState(0);

  const heightCm =
    heightUnit === "cm"
      ? parseFloat(height)
      : Math.round(((parseInt(feet || "0") * 12 + parseFloat(inches || "0")) * 2.54) * 10) / 10;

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
    saveUser({
      name, age: parseInt(age), gender,
      height: heightCm, weight: parseFloat(weight),
      activityLevel: activity, goal,
    });
    setDiet(diet);
    if (isEditing) {
      toast.success("Profile updated");
      nav({ to: "/settings" });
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
            ) : guest ? (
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
                  <Button
                    type="button"
                    variant="outline"
                    className="h-10 rounded-xl"
                    onClick={() => {
                      setGuest(false);
                      try { localStorage.removeItem("nn_guest"); } catch { /* ignore */ }
                    }}
                  >
                    Back
                  </Button>
                </div>
              </>
            ) : (
              <>
                <div className="text-sm font-semibold text-leaf">Sign in to save your progress</div>
                <p className="text-xs text-foreground/70 mt-0.5">
                  Use your Gmail account so your best score and streak appear on the leaderboard.
                </p>
                <Button
                  type="button"
                  onClick={google}
                  className="mt-3 w-full h-11 rounded-xl bg-leaf hover:bg-leaf/90 text-primary-foreground"
                >
                  <Mail className="h-4 w-4" /> Continue with Gmail
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="mt-2 w-full h-11 rounded-xl"
                  onClick={() => {
                    setGuest(true);
                    try { localStorage.setItem("nn_guest", "1"); } catch { /* ignore */ }
                  }}
                >
                  <UserRound className="h-4 w-4" /> Continue as guest user
                </Button>
                <div className="mt-3 text-center text-xs text-foreground/70">
                  Already have an account?{" "}
                  <Link to="/auth" className="text-leaf font-semibold">
                    Log in
                  </Link>
                </div>
                <Link to="/auth" className="mt-1 block text-center text-xs text-leaf font-medium">
                  Sign up with email &amp; password
                </Link>
              </>
            )}
          </section>
        )}


        <form onSubmit={submit} className="mt-6 space-y-4">
          <Field label="Name">
            <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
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
          <Field label="Weight (kg)"><Input required type="number" value={weight} onChange={(e) => setWeight(e.target.value)} /></Field>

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
            <Select value={goal} onValueChange={(v) => setGoal(v as Goal)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {(["Maintain Weight", "Lose Weight", "Gain Weight"] as Goal[]).map((g) => (
                  <SelectItem key={g} value={g}>{g}</SelectItem>
                ))}
              </SelectContent>
            </Select>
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
          <Button type="submit" className="w-full h-12 rounded-xl bg-leaf hover:bg-leaf/90 text-primary-foreground text-base transition-transform active:scale-95">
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
