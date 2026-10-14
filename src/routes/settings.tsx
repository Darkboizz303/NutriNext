import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useApp, type Diet } from "@/state/AppState";
import { PhoneFrame } from "@/components/nw/Shell";
import { Switch } from "@/components/ui/switch";
import { Leaf, Drumstick, Sprout, Egg, Target, Ruler, Sun, Bell, User, Info, LogOut, ChevronRight, Check, Camera, Image as ImageIcon, Pencil, X, Languages, Lightbulb } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { clearCloudMarkers, localResetState } from "@/hooks/use-cloud-profile";
import { useTutorial } from "@/components/nw/Tutorial";

export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [{ title: "Settings — NutriNext" }] }),
  component: SettingsPage,
});

const DIETS: { key: Diet; label: string; icon: any }[] = [
  { key: "Vegetarian", label: "Vegetarian", icon: Leaf },
  { key: "Non Vegetarian", label: "Non Vegetarian", icon: Drumstick },
  { key: "Vegan", label: "Vegan", icon: Sprout },
  { key: "Eggetarian", label: "Eggetarian", icon: Egg },
];

const MAX_IMG_BYTES = 8_000_000; // 8MB source cap — images are downscaled before storing

// Downscale + re-encode so bigger uploads still fit comfortably in localStorage
function compress(dataUrl: string, maxSide: number): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return resolve(dataUrl);
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL("image/jpeg", 0.82));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

function readImage(file: File, maxSide = 720): Promise<string> {
  return new Promise((resolve, reject) => {
    if (file.size > MAX_IMG_BYTES) {
      reject(new Error("Image too large. Please pick one under 8 MB."));
      return;
    }
    const r = new FileReader();
    r.onload = async () => resolve(await compress(String(r.result), maxSide));
    r.onerror = () => reject(new Error("Could not read file"));
    r.readAsDataURL(file);
  });
}

function SettingsPage() {
  const app = useApp();
  const { startTutorial } = useTutorial();
  const nav = useNavigate();
  const avatarInput = useRef<HTMLInputElement>(null);
  const bgInput = useRef<HTMLInputElement>(null);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(app.user?.name ?? "");

  const initials = (app.user?.name ?? "U")
    .split(" ")
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>, kind: "avatar" | "background") {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const url = await readImage(file, kind === "avatar" ? 720 : 1280);
      if (kind === "avatar") app.setAvatar(url);
      else app.setBackground(url);
      toast.success(kind === "avatar" ? "Profile picture updated" : "Background updated");
    } catch (err: any) {
      toast.error(err.message ?? "Failed to load image");
    }
  }

  function saveName() {
    const v = nameDraft.trim();
    if (!v) return toast.error("Name can't be empty");
    app.updateUser({ name: v });
    setEditingName(false);
    toast.success("Name updated");
  }

  return (
    <PhoneFrame showClose>
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">Settings</h1>
          <p className="text-sm text-muted-foreground">Customize your experience</p>
        </div>
        <div className="h-14 w-14 rounded-full bg-leaf-soft flex items-center justify-center overflow-hidden">
          {app.avatar ? <img src={app.avatar} alt="" className="h-full w-full object-cover" /> : <Leaf className="h-7 w-7 text-leaf" />}
        </div>
      </div>

      {/* Profile card */}
      <section className="rounded-2xl border bg-card overflow-hidden">
        <div
          className="relative h-28 bg-leaf-soft"
          style={app.background ? { backgroundImage: `url(${app.background})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}
        >
          <button
            onClick={() => bgInput.current?.click()}
            className="absolute top-2 right-2 bg-background/80 backdrop-blur rounded-full p-1.5 text-leaf shadow"
            aria-label="Change background"
          >
            <ImageIcon className="h-4 w-4" />
          </button>
          {app.background && (
            <button
              onClick={() => { app.setBackground(null); toast.success("Background removed"); }}
              className="absolute top-2 right-10 bg-background/80 backdrop-blur rounded-full p-1.5 text-destructive shadow"
              aria-label="Remove background"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <input ref={bgInput} type="file" accept="image/*" className="hidden" onChange={(e) => handleFile(e, "background")} />
        </div>
        <div className="px-4 pb-4 -mt-10">
          <div className="relative w-20 h-20">
            <div className="w-20 h-20 rounded-full ring-4 ring-card bg-leaf-soft overflow-hidden flex items-center justify-center text-leaf font-display text-2xl">
              {app.avatar ? <img src={app.avatar} alt="" className="h-full w-full object-cover" /> : initials}
            </div>
            <button
              onClick={() => avatarInput.current?.click()}
              className="absolute bottom-0 right-0 h-7 w-7 rounded-full bg-leaf text-primary-foreground flex items-center justify-center shadow"
              aria-label="Change profile picture"
            >
              <Camera className="h-3.5 w-3.5" />
            </button>
            <input ref={avatarInput} type="file" accept="image/*" className="hidden" onChange={(e) => handleFile(e, "avatar")} />
          </div>

          <div className="mt-3">
            {editingName ? (
              <div className="flex items-center gap-2">
                <input
                  autoFocus
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && saveName()}
                  className="flex-1 rounded-lg border bg-background px-3 py-1.5 text-base font-semibold focus:outline-none focus:ring-2 focus:ring-leaf"
                />
                <button
                  onClick={saveName}
                  className="shrink-0 rounded-xl bg-leaf text-primary-foreground text-xs font-bold px-4 py-2 shadow-md shadow-leaf/30 ring-2 ring-leaf/30 active:scale-95 transition flex items-center gap-1"
                >
                  <Check className="h-3.5 w-3.5" /> Save
                </button>
                <button onClick={() => { setEditingName(false); setNameDraft(app.user?.name ?? ""); }} className="shrink-0 rounded-xl border px-3 py-2 text-xs text-muted-foreground">Cancel</button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold leading-tight">{app.user?.name ?? "Guest"}</h2>
                <button onClick={() => { setNameDraft(app.user?.name ?? ""); setEditingName(true); }} className="text-leaf" aria-label="Edit name">
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
            {app.user && (
              <p className="text-xs text-muted-foreground">
                {app.user.gender} · {app.user.age} yrs · {app.user.goal}
              </p>
            )}
          </div>

          {app.avatar && (
            <button
              onClick={() => { app.setAvatar(null); toast.success("Profile picture removed"); }}
              className="mt-3 text-xs text-destructive"
            >
              Remove profile picture
            </button>
          )}
        </div>
      </section>

      <section className="rounded-2xl border bg-card p-4">
        <div className="text-leaf font-semibold">Diet Preference</div>
        <p className="text-xs text-muted-foreground">Choose your diet type</p>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {DIETS.map((d) => {
            const Icon = d.icon;
            const active = app.diet === d.key;
            return (
              <button
                key={d.key}
                onClick={() => app.setDiet(d.key)}
                className={`relative rounded-2xl border p-2 flex flex-col items-center gap-1 text-[11px] ${active ? "border-leaf bg-leaf-soft/50" : "border-border"}`}
              >
                <Icon className={`h-6 w-6 ${active ? "text-leaf" : "text-muted-foreground"}`} />
                <span className="text-center leading-tight">{d.label}</span>
                {active && <span className="absolute top-1 right-1 h-4 w-4 rounded-full bg-leaf flex items-center justify-center"><Check className="h-2.5 w-2.5 text-primary-foreground" /></span>}
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-muted-foreground bg-leaf-soft/40 rounded-xl px-3 py-2">
          ℹ️ We will personalize recommendations based on your diet preference.
        </p>
      </section>

      <section className="rounded-2xl border bg-card divide-y">
        <Row icon={Target} title="Daily Calorie Goal" sub="Set your daily calorie target" value={`${app.calorieTarget} kcal`} onClick={() => {
          const v = prompt("Daily calorie goal", String(app.calorieTarget));
          if (v) app.setCalorieGoal(parseInt(v));
        }} />
        <Row icon={Ruler} title="Units" sub="Choose your preferred units" value={app.units === "Metric" ? "Metric (kg, cm)" : "Imperial (lb, in)"} onClick={() => app.setUnits(app.units === "Metric" ? "Imperial" : "Metric")} />
        <Row icon={Sun} title="Theme" sub="Choose app appearance" value={app.darkMode ? "Dark Mode" : "Light Mode"} onClick={app.toggleDark} />
        <Row icon={Bell} title="Notifications" sub="Manage reminders and alerts" right={<Switch checked={app.notifications} onCheckedChange={app.toggleNotifications} />} />
        <Row icon={Languages} title="Language" sub="Choose app language" value={app.language === "Hindi" ? "हिन्दी" : "English"} onClick={() => app.setLanguage(app.language === "Hindi" ? "English" : "Hindi")} />
        <Row icon={User} title="Profile" sub="Manage your personal details" onClick={() => nav({ to: "/onboarding" })} />
        <Row icon={Lightbulb} tour="settings-replay" title="App Tutorial" sub="Replay the guided tour" onClick={startTutorial} />
        <Row icon={Info} title="About NutriNext" sub="App version and info" onClick={() => nav({ to: "/about" })} />
      </section>

      <button
               onClick={async () => {
          try { await supabase.auth.signOut(); } catch { /* offline: still clear this device */ }
          clearCloudMarkers();
          app.importState(localResetState({ darkMode: app.darkMode, language: app.language }) as never);
          try { localStorage.removeItem("nn_guest"); } catch { /* ignore */ }
          nav({ to: "/" });
        }}
        className="w-full rounded-2xl bg-leaf-soft/60 py-3 text-destructive font-semibold flex items-center justify-center gap-2"
      >
        <LogOut className="h-4 w-4" /> Log Out
      </button>
    </PhoneFrame>
  );
}

function Row({ icon: Icon, title, sub, value, right, onClick, tour }: any) {
  return (
    <button data-tour={tour} onClick={onClick} className="w-full flex items-center gap-3 p-3 text-left hover:bg-muted/40">
      <div className="h-9 w-9 rounded-xl bg-leaf-soft flex items-center justify-center"><Icon className="h-4 w-4 text-leaf" /></div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold text-leaf">{title}</div>
        <div className="text-xs text-muted-foreground">{sub}</div>
      </div>
      {right ? right : (
        <div className="flex items-center gap-1 text-xs text-leaf">
          {value && <span>{value}</span>}
          <ChevronRight className="h-4 w-4" />
        </div>
      )}
    </button>
  );
}
