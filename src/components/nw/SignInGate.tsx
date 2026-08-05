import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Leaf, Mail, UserRound, Trophy, ShieldCheck } from "lucide-react";
import { lovable } from "@/integrations/lovable/index";

export function SignInGate({ onGuest }: { onGuest: () => void }) {
  async function google() {
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin + "/onboarding",
    });
    if (result.error) toast.error("Google sign-in failed. Please try again.");
  }

  return (
    <div className="min-h-screen flex justify-center bg-muted/40">
      <div className="w-full max-w-[480px] bg-background p-6 flex flex-col">
        <div className="flex items-center gap-2 font-display text-3xl font-bold text-leaf mt-10">
          NutriNext <Leaf className="h-5 w-5" />
        </div>
        <h1 className="mt-3 text-2xl font-display font-bold leading-tight">
          Eat right. Live bright.
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Sign in to save your progress and compete on the leaderboard.
        </p>

        <div className="mt-8 space-y-3">
          <div className="flex gap-3 items-start rounded-2xl border border-leaf/20 bg-leaf-soft/50 p-4">
            <Trophy className="h-4 w-4 text-leaf mt-0.5 shrink-0" />
            <p className="text-xs text-foreground/75">
              Your best daily score and longest streak appear on the public leaderboard.
            </p>
          </div>
          <div className="flex gap-3 items-start rounded-2xl border border-leaf/20 bg-leaf-soft/50 p-4">
            <ShieldCheck className="h-4 w-4 text-leaf mt-0.5 shrink-0" />
            <p className="text-xs text-foreground/75">
              Meals and streaks stay on your device — signing in only syncs your score.
            </p>
          </div>
        </div>

        <div className="mt-auto pt-10 pb-6 space-y-2">
          <Button
            type="button"
            onClick={google}
            className="w-full h-12 rounded-xl bg-leaf hover:bg-leaf/90 text-primary-foreground text-base"
          >
            <Mail className="h-4 w-4" /> Continue with Gmail
          </Button>
          <Button asChild variant="outline" className="w-full h-12 rounded-xl text-base">
            <Link to="/auth">Sign in with email &amp; password</Link>
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="w-full h-12 rounded-xl text-base"
            onClick={onGuest}
          >
            <UserRound className="h-4 w-4" /> Continue as guest user
          </Button>
          <p className="text-center text-xs text-muted-foreground pt-1">
            Guests can use the whole app, but won't appear on the leaderboards.
          </p>
        </div>
      </div>
    </div>
  );
}
