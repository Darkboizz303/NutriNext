import { defineMcp } from "@lovable.dev/mcp-js";
import searchFoods from "./tools/search-foods";
import getFood from "./tools/get-food";
import calculateTargets from "./tools/calculate-targets";

export default defineMcp({
  name: "nutrinext-mcp",
  title: "NutriNext",
  version: "0.1.0",
  instructions:
    "Tools for NutriNext, an Indian-cuisine nutrition tracker. Use `search_foods` to look up dishes by name, `get_food` to fetch nutrition by id, and `calculate_daily_targets` to compute calorie/macro goals from user stats.",
  tools: [searchFoods, getFood, calculateTargets],
});
