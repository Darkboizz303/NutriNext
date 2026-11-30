import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { analyzeFoodPhoto } from "./photo-food.server";
import { rateLimit } from "./rate-limit.server";
import { tooManyMessage } from "./rate-limit";

const Input = z.object({
  // The browser shrinks photos to ~1024px JPEGs first, so a few MB of base64 is plenty.
  imageBase64: z.string().min(100).max(6_000_000).regex(/^[A-Za-z0-9+/=]+$/),
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
});

export const scanMealPhoto = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => Input.parse(data))
  .handler(async ({ data }) => {
    const limit = rateLimit("photo-food", 10, 600);
    if (!limit.ok) return { ok: false as const, reason: tooManyMessage(limit.retryAfterSec) };
    return analyzeFoodPhoto(data.imageBase64, data.mimeType);
  });
