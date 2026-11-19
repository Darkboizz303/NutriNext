import { APP_VERSION } from "@/lib/version";
import { createFileRoute, Link } from "@tanstack/react-router";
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

      <section className="rounded-2xl border bg-card p-4 space-y-3">
        <div className="text-leaf font-semibold flex items-center gap-2"><Target className="h-4 w-4" /> How we calculate your numbers</div>
        <ul className="text-sm text-muted-foreground space-y-1.5 list-disc pl-5">
          <li><b>Calories:</b> Mifflin-St Jeor equation × your activity level. Weight-loss and gain goals adjust this by about 20% (at most 500 kcal). Never below 1500 (men) or 1200 (women), and no calorie deficit under 18 or when underweight.</li>
          <li><b>Protein:</b> based on a healthy reference weight, about 1.0 g/kg to maintain, 1.4 g/kg to lose and 1.6 g/kg to gain (the ICMR-NIN daily requirement is about 0.83 g/kg).</li>
          <li><b>Fat and carbs:</b> fat is roughly 22–30% of calories, carbohydrates are the rest.</li>
          <li><b>Water:</b> about 35 ml per kg of body weight (glasses of 250 ml).</li>
          <li><b>Food values:</b> typical household-serving estimates that can vary with how food is cooked. Meals looked up by AI are estimates and are checked for consistency.</li>
        </ul>
        <p className="text-xs text-muted-foreground">General guidance only — not medical advice. If you have a health condition, follow your doctor's or dietitian's plan.</p>
      </section>

      {/* Added Team Heading */}
      <div className="pt-2">
        <h2 className="font-display text-2xl font-bold text-leaf">The NutriNext Team💚</h2>
      </div>

      <section className="rounded-2xl border bg-card p-4 space-y-2">
        <div className="text-leaf font-semibold flex items-center gap-2"><Heart className="h-4 w-4" /> About the Developer</div>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Arham Chhajed lives in India, with a passion for coding, robotics,
          soccer, and sketching. Driven by a desire to address the growing challenges of overweight and other
          health-related issues in India, he created NutriNext to promote healthier eating habits through simple
          and effective nutrition tracking. He believes that technology can inspire positive lifestyle changes
          and hopes to contribute toward building a healthier India for future generations.
        </p>
      </section>

       <section className="rounded-2xl border bg-card p-4 space-y-2">
        <div className="text-leaf font-semibold flex items-center gap-2"><Heart className="h-4 w-4" /> About the Manager</div>
        <p className="text-sm text-muted-foreground leading-relaxed">
        Athang Kamble, a creative personality aspiring to be an architect. His passions blend design and mechanics,customizing Royal Enfield bikes and designing car graphics. A dynamic learner, who is now expanding his skills into programming while staying rooted in your love for family and automotive aesthetics. 
         
        </p>
      </section>

      <section className="rounded-2xl border bg-card p-4 space-y-2">
        <div className="text-leaf font-semibold flex items-center gap-2"><Heart className="h-4 w-4" /> About the Technical Manager</div>
        <p className="text-sm text-muted-foreground leading-relaxed">
        Daksh Narang has who insane coding skills and loves technical programming. He is a cyber security analyst.  
        </p>
      </section>

      <p className="text-xs text-center text-muted-foreground mt-2"><Link to="/privacy" className="text-leaf underline underline-offset-2">Privacy Policy</Link></p>
      <p className="text-xs text-center text-muted-foreground pb-2">Made with 💚 for a healthier India</p>
    </PhoneFrame>
  );
}
// We have Kunsh Gaikwad, also our comrade who has been a really nice helper to fix bugs. He is good at soccer and is physically really active.
