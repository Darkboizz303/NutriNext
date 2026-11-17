import { createFileRoute } from "@tanstack/react-router";
import { PhoneFrame } from "@/components/nw/Shell";
import { ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — NutriNext" },
      { name: "description", content: "What data NutriNext collects, why, who sees it, and how to delete it." },
    ],
  }),
  component: PrivacyPage,
});

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border bg-card p-4 space-y-2">
      <h2 className="text-leaf font-semibold">{title}</h2>
      <div className="text-sm text-muted-foreground leading-relaxed space-y-2">{children}</div>
    </section>
  );
}

function PrivacyPage() {
  return (
    <PhoneFrame showClose>
      <div className="flex items-center gap-3">
        <div className="h-14 w-14 rounded-2xl bg-leaf-soft flex items-center justify-center">
          <ShieldCheck className="h-7 w-7 text-leaf" />
        </div>
        <div>
          <h1 className="font-display text-3xl font-bold">Privacy Policy</h1>
          <p className="text-sm text-muted-foreground">Last updated: 7 November 2026</p>
        </div>
      </div>

      <Section title="The short version">
        <p>NutriNext stores the details you enter (body measurements, meals, water, streaks, settings) so it can work out your targets and show your progress. You can use the app as a guest, and then your data stays on your device. If you sign in, a copy is saved to your account so it follows you to other devices. We do not sell your data and we do not show ads.</p>
      </Section>

      <Section title="What we collect">
        <ul className="list-disc pl-5 space-y-1">
          <li><b>Profile:</b> name, age, gender, height, weight, activity level, goal, diet, and optional health conditions you choose to select.</li>
          <li><b>Your tracking:</b> meals, water, weight check-ins, streaks, cheat and fasting days, your intermittent-fasting eating window, custom foods, the pantry list for meal plans, language and theme.</li>
          <li><b>Photos:</b> a profile picture or background, only if you add one.</li>
          <li><b>Account:</b> your email address and sign-in details if you sign in with Google or email.</li>
          <li><b>Leaderboard:</b> your display name, best daily score, longest streak and, if you have a profile picture, a very small copy of it.</li>
          <li><b>Feedback:</b> what you write, your rating and (unless you choose anonymous) your name and email.</li>
        </ul>
      </Section>

      <Section title="Where it is kept">
        <p>On your device (in the browser's local storage), and, if you are signed in, in our cloud database so you can restore it on another device. Only you can read or change your saved profile data.</p>
      </Section>

      <Section title="Who can see it">
        <p><b>Everyone</b> can see your display name, best score, longest streak and the small copy of your profile picture if you sign in, because that is what the leaderboard shows. Your meals, measurements, health conditions, background photo and full-size picture are not shown to other users.</p>
      </Section>

      <Section title="Services that help run NutriNext">
        <ul className="list-disc pl-5 space-y-1">
          <li><b>Database and sign-in:</b> a cloud database provider (Supabase / Lovable Cloud) and Google, if you use Google sign-in.</li>
          <li><b>AI features</b> (recipes, meal plans, custom-food nutrition, food suggestions): the text needed for the request is sent to an AI provider (Groq). This can include the dish or ingredient names you type, your diet and goal, targets, and, for meal plans and recipes, your age, gender, BMI and any health conditions you selected. Your name and email are not sent.</li>
          <li><b>Recipe photos and videos:</b> we look up the dish name on Wikipedia and YouTube to find a picture and a cooking video.</li>
        </ul>
      </Section>

      <Section title="Health information">
        <p>Health conditions are optional. They are used only to make food suggestions and meal plans more suitable. NutriNext gives general guidance, not medical advice. Please follow your doctor's or dietitian's plan.</p>
      </Section>

      <Section title="Children and teenagers">
        <p>If you are under 18, please use NutriNext together with a parent or guardian, who should read this page too. NutriNext does not use your information for advertising or tracking.</p>
      </Section>

      <Section title="Keeping data safe">
        <p>Data is sent over secure connections, and each signed-in user can only access their own saved profile. No online service is perfectly secure, so please do not enter anything you would not want stored.</p>
      </Section>

      <Section title="Your choices and deleting your data">
        <ul className="list-disc pl-5 space-y-1">
          <li>Use the app as a guest and nothing is saved to the cloud.</li>
          <li>Edit your details any time in Settings → Profile.</li>
          <li><b>Settings → Delete my data</b> erases your profile, meals and photos from your device and the cloud, and removes your leaderboard entry.</li>
          <li>Your sign-in account (email address) is kept until you ask us to remove it. Send that request through Settings → Write feedback.</li>
        </ul>
      </Section>

      <Section title="Changes and contact">
        <p>If this policy changes, we will update the date above. For any privacy question or request, use Settings → Write feedback.</p>
      </Section>
    </PhoneFrame>
  );
}
