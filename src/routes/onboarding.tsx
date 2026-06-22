import { createFileRoute } from "@tanstack/react-router";
import { OnboardingForm } from "@/components/nw/OnboardingForm";

export const Route = createFileRoute("/onboarding")({
  head: () => ({ meta: [{ title: "Welcome to NutriNexty" }] }),
  component: OnboardingForm,
});
