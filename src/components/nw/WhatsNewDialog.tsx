import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useApp } from "@/state/AppState";
import { isTutorialRunning } from "@/components/nw/Tutorial";
import { APP_VERSION, RELEASE_NOTES, RELEASE_TITLE } from "@/lib/version";

const SEEN_KEY = "nutrinext:last-seen-version";

/** Shows the release notes once per app version, the first time the app is opened after an update. */
export function WhatsNewDialog() {
  const { user, language } = useApp();
  const [open, setOpen] = useState(false);
  const hi = language === "Hindi";

  useEffect(() => {
    if (!user) return; // don't cover onboarding
    try {
      if (window.localStorage.getItem(SEEN_KEY) !== APP_VERSION) {
        // Mark as seen right away so it can only ever appear once per version.
        window.localStorage.setItem(SEEN_KEY, APP_VERSION);
        // New users going through the tutorial have nothing "new" to catch up on.
        if (!isTutorialRunning()) setOpen(true);
      }
    } catch {
      // storage unavailable — skip rather than nag on every launch
    }
  }, [user]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-[420px]">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-leaf" />
            <DialogTitle>
              {hi ? RELEASE_TITLE.hi : RELEASE_TITLE.en} · v{APP_VERSION}
            </DialogTitle>
          </div>
          <DialogDescription>
            {hi ? "NutriNext में ये नई चीज़ें आई हैं" : "Here's what's new in NutriNext"}
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[55vh] space-y-3 overflow-y-auto pr-1">
          {RELEASE_NOTES.map((n) => (
            <div key={n.title.en} className="flex gap-3 rounded-xl border p-3">
              <span className="text-xl leading-none">{n.icon}</span>
              <div>
                <div className="text-sm font-semibold">{hi ? n.title.hi : n.title.en}</div>
                <p className="mt-0.5 text-xs text-muted-foreground">{hi ? n.body.hi : n.body.en}</p>
              </div>
            </div>
          ))}
        </div>

        <Button onClick={() => setOpen(false)} className="w-full">
          {hi ? "ठीक है" : "Got it"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
