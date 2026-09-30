import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

// Kept under the old export name so no other imports need to change.
export function createLovableAiGatewayProvider(apiKey: string) {
  return createOpenAICompatible({
    name: "groq",
    baseURL: "https://api.groq.com/openai/v1",
    apiKey,
    // gpt-oss and llama-4 support JSON-schema output; llama-3.x only supports plain JSON mode.
    supportsStructuredOutputs: !/llama-3/.test(process.env.GROQ_MODEL ?? ""),
  });
}
