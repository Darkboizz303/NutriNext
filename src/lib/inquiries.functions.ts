import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const reviewSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.union([z.literal(""), z.string().trim().email().max(254)]),
  category: z.enum(["Feature Request", "Bug Report", "Meal/Nutrition", "General Review"]),
  rating: z.number().int().min(1).max(5),
  review: z.string().trim().min(10).max(3000),
});

export const submitReview = createServerFn({ method: "POST" })
  .inputValidator((input) => reviewSchema.parse(input))
  .handler(async ({ data }) => {
    const response = await fetch("https://fpwqidphvteotlqbgoum.supabase.co/rest/v1/inquiries", {
      method: "POST",
      headers: {
        apikey: "sb_publishable_Gpu18xKpzs7wDX8cRfHLYg_vFdbO9V0",
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify({
        name: data.name,
        email: data.email,
        message: `Rating: ${"★".repeat(data.rating)} (${data.rating}/5)\nCategory: ${data.category}\n\n${data.review}`,
      }),
    });

    if (!response.ok) {
      throw new Error("Review submission is unavailable right now.");
    }

    return { success: true };
  });