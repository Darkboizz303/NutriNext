import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { useSession } from "@/hooks/use-session";
import { useApp } from "@/state/AppState";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Leaf, Trophy } from "lucide-react";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — NutriNext Leaderboard" },
      {
        name: "description",
        content: "Sign in to NutriNext to join the leaderboard and compare your nutrition score and streak.",
      },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const nav = useNavigate();
  const { user, loading } = useSession();
  const { user: profile } = useApp();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && user) nav({ to: "/leaderboard", replace: true });
  }, [loading, user, nav]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signup") {
        if (password !== confirm) {
          toast.error("The two passwords don't match");
          return;
        }
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin + "/leaderboard",
            data: { display_name: profile?.name ?? "" },
          },
        });
        const already =
          (error && /already|registered|exists/i.test(error.message)) ||
          (!error && data?.user && (data.user.identities?.length ?? 0) === 0);
        if (already) {
          setMode("signin");
          setPassword("");
          setConfirm("");
          toast.info("This email already has an account — please log in with your password.");
          return;
        }
        if (error) throw error;
        toast.success("Account created! Check your email if confirmation is required.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("Welcome back!");
      }
    } catch (err: any) {
      toast.error(err?.message ?? "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin + "/leaderboard",
    });
    if (result.error) {
      toast.error("Google sign-in failed. Please try again.");
      return;
    }
  }

  return (
    <div className="min-h-screen flex justify-center bg-muted/40">
      <div className="w-full max-w-[480px] bg-background p-6 flex flex-col">
        <Link to="/" className="flex items-center gap-2 font-display text-3xl font-bold text-leaf mt-6">
          NutriNext <Leaf className="h-5 w-5" />
        </Link>

        <div className="mt-6 rounded-2xl border border-leaf/20 bg-leaf-soft/50 p-4 flex gap-3 items-start">
          <div className="h-9 w-9 rounded-full bg-leaf/15 flex items-center justify-center shrink-0">
            <Trophy className="h-4 w-4 text-leaf" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-leaf">Join the leaderboard</h1>
            <p className="text-xs text-foreground/70 mt-0.5">
              Sign in so your best daily score and longest streak can compete with everyone else.
            </p>
          </div>
        </div>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Email</Label>
            <Input
              required
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Password</Label>
            <Input
              required
              type="password"
              minLength={6}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
            {mode === "signup" && (
              <p className="text-[11px] text-muted-foreground">
                Create a password (at least 6 characters). You'll need it to log back in.
              </p>
            )}
          </div>
          {mode === "signup" && (
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Confirm password</Label>
              <Input
                required
                type="password"
                minLength={6}
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="••••••••"
              />
            </div>
          )}
          <Button
            type="submit"
            disabled={busy}
            className="w-full h-12 rounded-xl bg-leaf hover:bg-leaf/90 text-primary-foreground text-base"
          >
            {busy ? "Please wait…" : mode === "signup" ? "Create account" : "Sign in"}
          </Button>
        </form>

        <div className="flex items-center gap-3 my-5">
          <div className="h-px flex-1 bg-border" />
          <span className="text-xs text-muted-foreground">or</span>
          <div className="h-px flex-1 bg-border" />
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={google}
          className="w-full h-12 rounded-xl text-base"
        >
          Continue with Google
        </Button>

        <button
          type="button"
          onClick={() => {
            setConfirm("");
            setMode(mode === "signin" ? "signup" : "signin");
          }}
          className="mt-5 text-sm text-leaf font-medium"
        >
          {mode === "signin" ? "New here? Create an account" : "Already have an account? Sign in"}
        </button>

        <Link to="/leaderboard" className="mt-3 text-xs text-muted-foreground text-center">
          Just browse the leaderboard
        </Link>
      </div>
    </div>
  );
}
