import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { analyzeFoodPhoto } from "./photo-food.server";
import { checkPhotoQuota } from "./photo-guard.server";

const Input = z.object({
  // The browser shrinks photos to ~1024px JPEGs first, so a few MB of base64 is plenty.
  imageBase64: z.string().min(100).max(6_000_000).regex(/^[A-Za-z0-9+/=]+$/),
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
  // Optional note from the user about what the food is, to improve accuracy on a re-scan.
  hint: z.string().max(100).optional(),
});

export const scanMealPhoto = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => Input.parse(data))
  .handler(async ({ data }) => {
    const quota = await checkPhotoQuota();
    if (!quota.ok) return { ok: false as const, reason: quota.reason };
    return analyzeFoodPhoto(data.imageBase64, data.mimeType, { hint: data.hint });
  });
