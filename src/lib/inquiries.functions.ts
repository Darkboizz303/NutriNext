import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { rateLimit } from "./rate-limit.server";
import { tooManyMessage } from "./rate-limit";
import { saveReview } from "./reviews.server";

// The feedback inbox lives in a separate Supabase project. Set these two env vars on your host;
// the built-in values below are only a fallback and can be deleted once the env vars are set.
const INBOX_URL = process.env.INQUIRIES_SUPABASE_URL || "https://fpwqidphvteotlqbgoum.supabase.co";
const INBOX_KEY = process.env.INQUIRIES_SUPABASE_KEY || "sb_publishable_Gpu18xKpzs7wDX8cRfHLYg_vFdbO9V0";

const reviewSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.union([z.literal(""), z.string().trim().email().max(254)]),
  category: z.enum(["Feature Request", "Bug Report", "Meal/Nutrition", "General Review"]),
  rating: z.number().int().min(1).max(5),
  review: z.string().trim().min(10).max(3000),
  token: z.string().min(16).max(200).optional(),
});

export const submitReview = createServerFn({ method: "POST" })
  .inputValidator((input) => reviewSchema.parse(input))
  .handler(async ({ data }) => {
    const limit = rateLimit("review", 5, 3600);
    if (!limit.ok) throw new Error(tooManyMessage(limit.retryAfterSec));
    if (data.token) {
      await saveReview({ token: data.token, name: data.name, email: data.email, category: data.category, rating: data.rating, message: data.review });
    }
    const response = await fetch(`${INBOX_URL}/rest/v1/inquiries`, {
      method: "POST",
      headers: {
        apikey: INBOX_KEY,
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
