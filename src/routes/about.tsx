import { APP_VERSION } from "@/lib/version";
import { createFileRoute } from "@tanstack/react-router";
import { PhoneFrame } from "@/components/nw/Shell";
import { Leaf, Heart, Sparkles, Target } from "lucide-react";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About NutriNext — Healthy eating, simplified" },
      { name: "description", content: "Learn about NutriNext and the student developer behind the app building a healthier India." },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <PhoneFrame showClose>
      <div className="flex items-center gap-3">
        <div className="h-14 w-14 rounded-2xl bg-leaf-soft flex items-center justify-center">
          <Leaf className="h-7 w-7 text-leaf" />
        </div>
        <div>
          <h1 className="font-display text-3xl font-bold">About NutriNext</h1>
          <p className="text-sm text-muted-foreground">Version {APP_VERSION}</p>
        </div>
      </div>

      <section className="rounded-2xl border bg-card p-4 space-y-2">
        <div className="text-leaf font-semibold flex items-center gap-2"><Sparkles className="h-4 w-4" /> What is NutriNext?</div>
        <p className="text-sm text-muted-foreground leading-relaxed">
          NutriNext is a simple, personalized nutrition tracker that helps you build healthier eating habits.
          Log meals, track macros and water, follow your daily nutrition score, and stay consistent with streaks —
          all tailored to your body, activity level, and goals.
        </p>
      </section>

      <section className="rounded-2xl border bg-card p-4 space-y-3">
        <div className="text-leaf font-semibold flex items-center gap-2"><Target className="h-4 w-4" /> Features</div>
        <ul className="text-sm text-muted-foreground space-y-1.5 list-disc pl-5">
          <li>Personalized calorie and macro targets (Mifflin-St Jeor)</li>
          <li>Daily nutrition score out of 100</li>
          <li>Meal logging with an Indian-friendly food database</li>
          <li>Water tracking, streaks, and monthly cheat day</li>
          <li>Smart recommendations to fill nutrient deficiencies</li>
        </ul>
      </section>

      {/* Added Team Heading */}
      <div className="pt-2">
        <h2 className="font-display text-2xl font-bold text-leaf">The NutriNext Team💚</h2>
      </div>

      <section className="rounded-2xl border bg-card p-4 space-y-2">
        <div className="text-leaf font-semibold flex items-center gap-2"><Heart className="h-4 w-4" /> About the Developer</div>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Arham Chhajed is a 14-year-old student at Sanjivani Academy, India, with a passion for coding, robotics,
          soccer, and sketching. Driven by a desire to address the growing challenges of overweight and other
          health-related issues in India, he created NutriNext to promote healthier eating habits through simple
          and effective nutrition tracking. He believes that technology can inspire positive lifestyle changes
          and hopes to contribute toward building a healthier India for future generations.
        </p>
      </section>

       <section className="rounded-2xl border bg-card p-4 space-y-2">
        <div className="text-leaf font-semibold flex items-center gap-2"><Heart className="h-4 w-4" /> About the Manager</div>
        <p className="text-sm text-muted-foreground leading-relaxed">
        Athang Kamble, a creative student aspiring to be an architect. Your passions blend design and mechanics,customizing Royal Enfield bikes and designing car graphics. A dynamic learner, who is now expanding your skills into programming while staying rooted in your love for family and automotive aesthetics. 
         
        </p>
      </section>

      <section className="rounded-2xl border bg-card p-4 space-y-2">
        <div className="text-leaf font-semibold flex items-center gap-2"><Heart className="h-4 w-4" /> About the Technical Manager</div>
        <p className="text-sm text-muted-foreground leading-relaxed">
        Daksh Narang, a 14 year old who has insane coding skills and loves technical programming. He is a cyber security analyst. (https://guns.lol/airbornite).  
        </p>
      </section>


      <p className="text-xs text-center text-muted-foreground pb-2 mt-2">Made with 💚 for a healthier India</p>
    </PhoneFrame>
  );
}
