import { describe, expect, it } from "vitest";
import { categories, getRecipe, recipes, recipesIn, searchRecipes } from "@/data/book";

describe("Master Recipe Book data", () => {
  it("has all 12 chapters from the source table of contents", () => {
    expect(categories).toHaveLength(12);
  });

  it("every chapter holds the number of recipes the table of contents states", () => {
    for (const c of categories) expect(recipesIn(c.id)).toHaveLength(c.count);
    expect(recipes).toHaveLength(44);
  });

  it("keeps Blackberry Opera Cake at 25 pieces and the mousse at 15 pax", () => {
    expect(getRecipe("blackberry-opera-cake")?.yield).toBe("For 25 pieces");
    expect(getRecipe("chocolate-mousse-cremeux-with-salted-caramel-and-shortbread-crumbs")?.yield).toBe("Serve 15pax");
  });

  it("preserves source quantities verbatim", () => {
    const sable = getRecipe("vanilla-sable-cookies-base-dough")!;
    const table = sable.blocks.find((b) => b.type === "table");
    expect(table && "rows" in table ? table.rows[0] : null).toEqual(["Butter", "200 g"]);
  });

  it("search for chocolate finds chocolate recipes", () => {
    const names = searchRecipes("chocolate").map((r) => r.name);
    expect(names).toContain("Chocolate Tart");
    expect(names).not.toContain("Mango Sorbet");
  });
});
