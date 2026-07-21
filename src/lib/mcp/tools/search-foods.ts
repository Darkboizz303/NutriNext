import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { FOODS } from "@/data/foods";

export default defineTool({
  name: "search_foods",
  title: "Search foods",
  description:
    "Search NutriNext's Indian food database by name (matches partial names, case-insensitive) and return matching items with per-serving nutrition.",
  inputSchema: {
    query: z.string().min(1).describe("Name or partial name of the food to search for."),
    limit: z.number().int().min(1).max(50).default(10).describe("Max results to return."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: ({ query, limit }) => {
    const q = query.toLowerCase();
    const results = FOODS.filter((f) => f.name.toLowerCase().includes(q)).slice(0, limit);
    return {
      content: [{ type: "text", text: JSON.stringify(results, null, 2) }],
      structuredContent: { count: results.length, results },
    };
  },
});
