import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { validatePantryItem } from "./pantry-validator.server";

export const validatePantryItemFn = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => z.string().min(1).max(100).parse(data))
  .handler(async ({ data }) => validatePantryItem(data));
