import { generateText, Output, NoObjectGeneratedError } from "ai";
import { z } from "zod";
import { createLovableAiGatewayProvider } from "./ai-gateway.server";

const Schema = z.object({
  isValid: z.boolean(),
  reason: z.string().optional(),
  correctedName: z.string().optional(),
});

export type PantryValidationResult = {
  isValid: boolean;
  reason?: string;
  correctedName?: string;
};

export async function validatePantryItem(name: string): Promise<PantryValidationResult> {
  const key = process.env["LOVABLE_API_KEY"];
  if (!key) return { isValid: true }; // Fallback if AI unavailable

  const gateway = createLovableAiGatewayProvider(key);

  const prompt = `
    A user wants to add this item to their kitchen pantry for meal planning: "${name}".
    Verify if this is a real, edible food ingredient, dish, or drink.
    
    Return:
    1. `isValid`: true if it's a real food item, false otherwise (e.g. if it's an object, a person, gibberish, or dangerous/non-edible).
    2. `reason`: If not valid, a very short reason why.
    3. `correctedName`: If the user made a typo but it's clearly a food, provide the corrected, properly capitalized name.
    
    Be strict but fair. Many regional Indian ingredients are valid.
  `;

  try {
    const { output } = await generateText({
      model: gateway("google/gemini-1.5-flash"),
      output: Output.object({ schema: Schema }),
      prompt,
    });

    if (!output) return { isValid: false, reason: "Validation failed." };

    return {
      isValid: !!output.isValid,
      reason: output.reason,
      correctedName: output.correctedName,
    };
  } catch (error) {
    console.error("Pantry validation error:", error);
    return { isValid: true }; // Safe fallback
  }
}
