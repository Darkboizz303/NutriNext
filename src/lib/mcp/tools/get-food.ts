import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { FOODS } from "@/data/foods";

export default defineTool({
  name: "get_food",
  title: "Get food nutrition",
  description: "Get full nutrition details for a specific food by its NutriNext id (e.g. 'paneer-bhurji').",
  inputSchema: {
    id: z.string().min(1).describe("Food id from the NutriNext database."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: ({ id }) => {
    const food = FOODS.find((f) => f.id === id);
    if (!food) {
      return { content: [{ type: "text", text: `No food found with id "${id}".` }], isError: true };
    }
    return {
      content: [{ type: "text", text: JSON.stringify(food, null, 2) }],
      structuredContent: { food },
    };
  },
});
