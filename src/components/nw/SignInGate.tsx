import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Leaf, Mail, LogIn, UserRound } from "lucide-react";
import { lovable } from "@/integrations/lovable/index";

export function SignInGate({ onGuest }: { onGuest: () => void }) {
  const [busy, setBusy] = useState<"new" | "login" | null>(null);

  async function google(kind: "new" | "login") {
    setBusy(kind);
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: window.location.origin,
        extraParams: kind === "login" ? { prompt: "select_account" } : {},
      });
      if (result.error) toast.error("Google sign-in failed. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="min-h-screen flex justify-center bg-muted/40">
      <div className="w-full max-w-[480px] bg-background px-6 flex flex-col items-center justify-center text-center">
        <div className="flex items-center gap-2 font-display text-4xl font-bold text-leaf">
          NutriNext <Leaf className="h-6 w-6" />
        </div>
        <p className="text-sm text-muted-foreground mt-2 max-w-[300px]">
          Eat right. Live bright. Sign in to save your progress and join the leaderboards.
        </p>

        <div className="mt-8 w-full space-y-3">
          <Button
            type="button"
            disabled={busy !== null}
            onClick={() => google("new")}
            className="w-full h-12 rounded-xl bg-leaf hover:bg-leaf/90 text-primary-foreground text-base"
          >
            <Mail className="h-4 w-4" /> Continue with Gmail
          </Button>

          <Button
            type="button"
            variant="outline"
            disabled={busy !== null}
            onClick={() => google("login")}
            className="w-full h-12 rounded-xl text-base"
          >
            <LogIn className="h-4 w-4" /> Log in with an existing account
          </Button>
          <p className="text-xs text-muted-foreground">
            Already used NutriNext? Log in with your old Gmail to get your previous progress back.
          </p>

          <div className="flex items-center gap-3 py-1">
            <div className="h-px flex-1 bg-border" />
            <span className="text-xs text-muted-foreground">or</span>
            <div className="h-px flex-1 bg-border" />
          </div>

          <Button
            type="button"
            variant="outline"
            className="w-full h-12 rounded-xl text-base"
            onClick={onGuest}
          >
            <UserRound className="h-4 w-4" /> Continue as guest user
          </Button>
          <p className="text-xs text-muted-foreground">
            Guests can use the whole app, but you have to sign in to appear on the leaderboards.
          </p>

          <Link to="/auth" className="block pt-2 text-sm text-leaf font-medium">
            Use email &amp; password instead
          </Link>
        </div>
      </div>
    </div>
  );
}
