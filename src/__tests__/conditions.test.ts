import { describe, it, expect } from "vitest";
import { cleanConditions, violatesConditions } from "../data/conditions.ts";

describe("health condition rules", () => {
  it("keeps only valid, unique condition ids", () => {
    expect(cleanConditions(["diabetes", "nonsense", "diabetes"])).toEqual(["diabetes"]);
    expect(cleanConditions("not an array")).toEqual([]);
  });

  it("blocks sweets for diabetes but allows dal", () => {
    expect(violatesConditions("Gulab Jamun", ["diabetes"])).toBe("diabetes");
    expect(violatesConditions("Moong Dal", ["diabetes"])).toBeNull();
  });

  it("blocks wheat for gluten-free but allows ragi", () => {
    expect(violatesConditions("Chapati", ["gluten"])).toBe("gluten");
    expect(violatesConditions("Ragi Roti", ["gluten"])).toBeNull();
  });

  it("does not treat buttermilk as milk for lactose intolerance", () => {
    expect(violatesConditions("Buttermilk", ["lactose"])).toBeNull();
    expect(violatesConditions("Milk (Toned)", ["lactose"])).toBe("lactose");
  });

  it("allows everything when no condition is selected", () => {
    expect(violatesConditions("Gulab Jamun", [])).toBeNull();
  });
});
