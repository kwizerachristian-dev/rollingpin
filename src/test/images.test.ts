import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { galleryOrder, photos, recipeImage, getRecipe } from "@/data/book";

describe("Repository image portability", () => {
  it("includes all 14 book photos as directly imported local images", () => {
    const source = readFileSync(resolve("src/data/book.ts"), "utf8");
    expect(galleryOrder).toHaveLength(14);
    for (let n = 3; n <= 16; n += 1) {
      const path = `src/assets/book/image${n}.jpg`;
      expect(existsSync(resolve(path))).toBe(true);
      expect(readFileSync(resolve(path)).subarray(0, 3)).toEqual(Buffer.from([255, 216, 255]));
      expect(source).toContain(`from "@/assets/book/image${n}.jpg"`);
    }
    for (const photo of galleryOrder) {
      expect(photo.src).not.toContain("/__l5e/");
      expect(photo.src).toContain(".jpg");
    }
  });

  it("includes and directly imports the supplied bakery logo", () => {
    const logo = readFileSync(resolve("src/assets/branding/rolling-pin-logo.png"));
    expect(logo.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    const source = readFileSync(resolve("src/components/site/BakeryLogo.tsx"), "utf8");
    expect(source).toContain('from "@/assets/branding/rolling-pin-logo.png"');
    expect(source).toContain("src={logo}");
  });

  it("preserves the source document's signature recipe image associations", () => {
    const opera = getRecipe("blackberry-opera-cake");
    const mousse = getRecipe("chocolate-mousse-cremeux-with-salted-caramel-and-shortbread-crumbs");
    if (!opera || !mousse) throw new Error("Signature recipes missing");
    expect(recipeImage(opera)?.src).toBe(photos.opera.src);
    expect(recipeImage(mousse)?.src).toBe(photos.mousse.src);
  });
});