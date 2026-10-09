import { useEffect, useState } from "react";
import { BookOpen, ChefHat, Clock, Flame, PlayCircle, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { RecipeResult } from "@/lib/meal-plan.server";

type OkRecipe = Extract<RecipeResult, { ok: true }>;

function Img({ src, alt, className }: { src: string | null; alt: string; className?: string }) {
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [src]);
  if (!src || broken) {
    return (
      <div className={cn("flex items-center justify-center bg-leaf-soft text-4xl", className)} aria-hidden>
        🍲
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setBroken(true)}
      className={cn("object-cover", className)}
    />
  );
}

function videoId(url: string) {
  return url.match(/[?&]v=([\w-]{6,})/)?.[1] ?? "";
}

export function RecipeView({ recipe }: { recipe: OkRecipe }) {
  const [active, setActive] = useState(0);
  const [written, setWritten] = useState(false);
  const part = recipe.parts[Math.min(active, recipe.parts.length - 1)];

  return (
    <div className="space-y-3">
      <div className="relative overflow-hidden rounded-2xl">
        <Img src={recipe.image} alt={recipe.title} className="h-44 w-full" />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-3">
          <div className="font-display text-lg font-semibold text-white">{recipe.title}</div>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 text-xs">
        {recipe.prep && (
          <span className="flex items-center gap-1 rounded-full bg-muted px-2.5 py-1"><Clock className="h-3 w-3" /> Prep {recipe.prep}</span>
        )}
        {recipe.time && (
          <span className="flex items-center gap-1 rounded-full bg-muted px-2.5 py-1"><Clock className="h-3 w-3" /> Cook {recipe.time}</span>
        )}
        {recipe.difficulty && (
          <span className="flex items-center gap-1 rounded-full bg-muted px-2.5 py-1"><ChefHat className="h-3 w-3" /> {recipe.difficulty}</span>
        )}
        {recipe.calories && (
          <span className="flex items-center gap-1 rounded-full bg-muted px-2.5 py-1"><Flame className="h-3 w-3" /> ~{recipe.calories} kcal</span>
        )}
      </div>

      {recipe.parts.length > 1 && (
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {recipe.parts.map((p, i) => (
            <button
              key={i}
              onClick={() => setActive(i)}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium",
                i === active ? "border-leaf bg-leaf text-primary-foreground" : "text-muted-foreground hover:bg-muted",
              )}
            >
              {p.name}
            </button>
          ))}
        </div>
      )}

      <div className="space-y-2 rounded-2xl border p-3">
        <div className="flex items-center gap-2">
          <Img src={part.image} alt={part.name} className="h-10 w-10 shrink-0 rounded-lg" />
          <div className="font-semibold">{part.name}</div>
        </div>
        {part.video ? (
          <div className="space-y-1">
            <div className="overflow-hidden rounded-xl border">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${videoId(part.video.url)}`}
                title={part.video.title}
                className="aspect-video w-full"
                loading="lazy"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
            <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
              <PlayCircle className="h-3 w-3" /> {part.video.title} — {part.video.channel}
            </p>
          </div>
        ) : (
          <p className="flex items-center gap-1 rounded-xl bg-muted/50 p-3 text-xs text-muted-foreground">
            <Video className="h-3.5 w-3.5" /> Video not available
          </p>
        )}
        <Button variant="outline" onClick={() => setWritten((w) => !w)} className="w-full gap-2 rounded-xl border-leaf/40 text-leaf hover:bg-leaf/10">
          <BookOpen className="h-4 w-4" /> {written ? "Hide written recipe" : "View written recipe"}
        </Button>

        {written && (
          <div className="space-y-3 pt-1">
            {part.ingredients.length > 0 && (
              <div>
                <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Ingredients</div>
                <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                  {part.ingredients.map((ing, i) => (
                    <li key={i} className="rounded-lg bg-leaf-soft/50 px-2 py-1 text-sm">• {ing}</li>
                  ))}
                </ul>
              </div>
            )}
            <div>
              <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Steps</div>
              <ol className="space-y-2">
                {part.steps.map((st, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-leaf text-xs font-semibold text-primary-foreground">{i + 1}</span>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <p className="text-sm">{st.text}</p>
                      {st.image && <Img src={st.image} alt={`Step ${i + 1}`} className="h-32 w-full rounded-xl" />}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </div>
      {recipe.note && <p className="rounded-xl bg-leaf-soft/60 p-3 text-xs">💡 {recipe.note}</p>}
    </div>
  );
}
