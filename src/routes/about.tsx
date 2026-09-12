import { createFileRoute } from "@tanstack/react-router";
import { PhoneFrame } from "@/components/nw/Shell";
import { Leaf, Heart, Sparkles, Target, Flame, UtensilsCrossed, Droplet, ShoppingBasket, Trophy, BarChart3, Settings2, Globe, PartyPopper, LogIn, UserRound, Info } from "lucide-react";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About NutriNext — Healthy eating, simplified" },
      { name: "description", content: "Learn about NutriNext, every feature it offers, and the student developer building a healthier India." },
      { property: "og:title", content: "About NutriNext — Healthy eating, simplified" },
      { property: "og:description", content: "Every feature of NutriNext, explained — meal tracking, scores, streaks, meal plans, and leaderboards." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AboutPage,
});

function Section({ icon: Icon, title, children }: { icon: any; title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border bg-card p-4 space-y-2">
      <div className="text-leaf font-semibold flex items-center gap-2"><Icon className="h-4 w-4" /> {title}</div>
      {children}
    </section>
  );
}

function AboutPage() {
  return (
    <PhoneFrame showClose>
      <div className="flex items-center gap-3">
        <div className="h-14 w-14 rounded-2xl bg-leaf-soft flex items-center justify-center">
          <Leaf className="h-7 w-7 text-leaf" />
        </div>
        <div>
          <h1 className="font-display text-3xl font-bold">About NutriNext</h1>
          <p className="text-sm text-muted-foreground">Version 1.1.0</p>
        </div>
      </div>

      <Section icon={Sparkles} title="What is NutriNext?">
        <p className="text-sm text-muted-foreground leading-relaxed">
          NutriNext is a simple, personalized nutrition tracker that helps you build healthier eating habits.
          Log meals, track macros and water, follow your daily nutrition score, and stay consistent with streaks —
          all tailored to your body, activity level, and goals.
        </p>
      </Section>

      <div className="pt-2">
        <h2 className="font-display text-2xl font-bold text-leaf">Every Feature, Explained 💚</h2>
      </div>

      <Section icon={Target} title="Daily Nutrition (Home)">
        <ul className="text-sm text-muted-foreground space-y-1.5 list-disc pl-5">
          <li><b>Personal targets</b> — calories, protein, carbs and fat calculated from your age, gender, height, weight, activity level and goal using the Mifflin-St Jeor equation.</li>
          <li><b>Progress bars</b> — see how much of each target you've consumed today at a glance.</li>
          <li><b>Daily Nutrition Score</b> — a score out of 100 based on how close you get to your calorie, macro, fibre, water and micronutrient targets.</li>
          <li><b>Deficiencies Today</b> — shows which nutrients you're falling short on (hidden on cheat days).</li>
          <li><b>Recommended For You</b> — food suggestions chosen to fill your deficiencies, matched to your diet preference. Tap one to preview its nutrition before adding it.</li>
        </ul>
      </Section>

      <Section icon={UtensilsCrossed} title="Daily Meal">
        <ul className="text-sm text-muted-foreground space-y-1.5 list-disc pl-5">
          <li><b>Add a Meal</b> — search 270+ Indian foods in English or Hindi, filter by meal time (Breakfast/Lunch/Evening/Dinner), and log what you ate. The menu stays open so you can add several items quickly.</li>
          <li><b>Custom meal</b> — if your food isn't in the list, enter its name and amount (1 spoon, bowl, plate…) and NutriNext looks up its nutrition and saves it for next time.</li>
          <li><b>Water tracking</b> — add water right from the same menu: 1 glass (250 ml), 500 ml, or a full 1 L bottle.</li>
          <li><b>Today's totals</b> — live bars showing consumed vs target calories, protein, carbs and fat.</li>
          <li><b>Recently consumed</b> — your meals grouped by Today and Yesterday; remove any entry with a tap.</li>
        </ul>
      </Section>

      <Section icon={Flame} title="Streaks & Cheat Day">
        <ul className="text-sm text-muted-foreground space-y-1.5 list-disc pl-5">
          <li>Your <b>streak</b> grows each day you stay within your limits.</li>
          <li>The streak <b>breaks</b> if you exceed your calorie target by 1000+ kcal, carbs by 250+ g, or fat by 50+ g. Extra protein never breaks it.</li>
          <li>One missed day is forgiven — the streak survives a single blank day, but two in a row end it.</li>
          <li><b>Cheat day</b> — once a month you can mark a day where anything goes and your streak stays safe. Tapped it by accident? There's an undo option.</li>
        </ul>
      </Section>

      <Section icon={ShoppingBasket} title="Meal Plan">
        <ul className="text-sm text-muted-foreground space-y-1.5 list-disc pl-5">
          <li>Open <b>Item List</b> and type the ingredients you have at home — each entry is checked to make sure it's a real food.</li>
          <li>Tap <b>Create Meal Plan</b> and NutriNext builds a healthy one-day plan using only your items, matched to your BMI, diet and goals.</li>
          <li>Your items are ranked from healthiest to least healthy with a 0–100 health score, and you'll get a short "worth buying next" shopping list.</li>
        </ul>
      </Section>

      <Section icon={Trophy} title="Leaderboard">
        <ul className="text-sm text-muted-foreground space-y-1.5 list-disc pl-5">
          <li>Compete on <b>best daily score</b> and <b>highest streak</b> with everyone using NutriNext.</li>
          <li>Sign in with Google or email to appear on the board. Guest users can browse it but need an account to join.</li>
          <li>Signed-in users get their whole profile, meals, streaks and settings saved to the cloud — log in on any device and everything is restored automatically.</li>
        </ul>
      </Section>

      <Section icon={BarChart3} title="Nutritional Insights">
        <ul className="text-sm text-muted-foreground space-y-1.5 list-disc pl-5">
          <li>Charts of your last 7 days — calories, protein, carbs and fat — so you can spot patterns in your eating.</li>
        </ul>
      </Section>

      <Section icon={Settings2} title="Settings">
        <ul className="text-sm text-muted-foreground space-y-1.5 list-disc pl-5">
          <li><b>Profile</b> — update your name, photo, background, body details and goals anytime.</li>
          <li><b>Diet preference</b> — Vegetarian, Non-Vegetarian, Vegan or Eggetarian; recommendations and filters adapt.</li>
          <li><b>Daily calorie goal</b> — override the calculated target if you have your own.</li>
          <li><b>Units</b> — metric or imperial (height can be entered in cm or ft/in).</li>
          <li><b>Theme</b> — light or dark mode, and <b>Language</b> — English or हिन्दी, including food names.</li>
        </ul>
      </Section>

      <Section icon={Globe} title="Works Offline & Installs Like an App">
        <p className="text-sm text-muted-foreground leading-relaxed">
          NutriNext is an installable web app — add it to your home screen on Android and it opens full-screen,
          loads instantly, and keeps working even without internet.
        </p>
      </Section>

      <div className="pt-2">
        <h2 className="font-display text-2xl font-bold text-leaf">The NutriNext Team💚</h2>
      </div>

      <Section icon={Heart} title="About the Developer">
        <p className="text-sm text-muted-foreground leading-relaxed">
          Arham Chhajed is a 14-year-old student at Sanjivani Academy, India, with a passion for coding, robotics,
          soccer, and sketching. Driven by a desire to address the growing challenges of overweight and other
          health-related issues in India, he created NutriNext to promote healthier eating habits through simple
          and effective nutrition tracking. He believes that technology can inspire positive lifestyle changes
          and hopes to contribute toward building a healthier India for future generations.
        </p>
      </Section>

      <Section icon={Heart} title="About the Manager">
        <p className="text-sm text-muted-foreground leading-relaxed">
          Athang Kamble, a creative student aspiring to be an architect. Your passions blend design and mechanics,customizing Royal Enfield bikes and designing car graphics. A dynamic learner, who is now expanding your skills into programming while staying rooted in your love for family and automotive aesthetics.
        </p>
      </Section>

      <p className="text-xs text-center text-muted-foreground pb-2 mt-2">Made with 💚 for a healthier India</p>
    </PhoneFrame>
  );
}

// keep icon imports used
void PartyPopper; void LogIn; void UserRound; void Info;
