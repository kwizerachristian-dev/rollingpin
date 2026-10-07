import data from "./book.json";
import i3 from "@/assets/book/image3.jpg.asset.json";
import i4 from "@/assets/book/image4.jpg.asset.json";
import i5 from "@/assets/book/image5.jpg.asset.json";
import i6 from "@/assets/book/image6.jpg.asset.json";
import i7 from "@/assets/book/image7.jpg.asset.json";
import i8 from "@/assets/book/image8.jpg.asset.json";
import i9 from "@/assets/book/image9.jpg.asset.json";
import i10 from "@/assets/book/image10.jpg.asset.json";
import i11 from "@/assets/book/image11.jpg.asset.json";
import i12 from "@/assets/book/image12.jpg.asset.json";
import i13 from "@/assets/book/image13.jpg.asset.json";
import i14 from "@/assets/book/image14.jpg.asset.json";
import i15 from "@/assets/book/image15.jpg.asset.json";
import i16 from "@/assets/book/image16.jpg.asset.json";

/** Recipe content is extracted verbatim from the Master Recipe Book (see src/data/book.json). */
export type Block =
  | { type: "label"; text: string; final?: boolean }
  | { type: "component"; text: string }
  | { type: "table"; rows: string[][] }
  | { type: "steps"; items: string[] }
  | { type: "bullets"; items: string[] }
  | { type: "text"; text: string };

export interface Recipe {
  id: string;
  name: string;
  sourceTitle?: string;
  category: string;
  blocks: Block[];
  chefNotes: string[];
  yield: string | null;
  sourcePage: number | null;
  image?: string;
}

export interface Category {
  id: string;
  name: string;
  count: number;
  unit: string;
}

export type GalleryGroup =
  | "Chef & Pastry Team"
  | "Cakes & Chocolate"
  | "Plated Desserts"
  | "Bread & Viennoiserie"
  | "Signature Creations";

export interface Photo {
  key: string;
  src: string;
  caption: string;
  group: GalleryGroup;
  orientation: "portrait" | "landscape" | "square";
}

export const photos = {
  team: { key: "team", src: i3.url, caption: "Chef Eric with the pastry team and plated dessert presentation.", group: "Chef & Pastry Team", orientation: "landscape" },
  viennoiserie: { key: "viennoiserie", src: i4.url, caption: "Viennoiserie production and finishing in the pastry kitchen.", group: "Bread & Viennoiserie", orientation: "portrait" },
  brownBread: { key: "brownBread", src: i5.url, caption: "Multiseed brown bread and bakery production.", group: "Bread & Viennoiserie", orientation: "portrait" },
  operaProduction: { key: "operaProduction", src: i6.url, caption: "Opera-style layered dessert production and finishing.", group: "Cakes & Chocolate", orientation: "portrait" },
  chocolateCake: { key: "chocolateCake", src: i7.url, caption: "Chocolate cake presentation and decorative chocolate work.", group: "Cakes & Chocolate", orientation: "portrait" },
  platedMousse: { key: "platedMousse", src: i8.url, caption: "Plated chocolate mousse with fruit and chocolate garnish.", group: "Plated Desserts", orientation: "portrait" },
  pavlova: { key: "pavlova", src: i9.url, caption: "Pavlova-style plated dessert with fruit and chocolate decoration.", group: "Plated Desserts", orientation: "portrait" },
  pavlovaClose: { key: "pavlovaClose", src: i10.url, caption: "Close view of the plated pavlova presentation.", group: "Plated Desserts", orientation: "landscape" },
  teamGlazing: { key: "teamGlazing", src: i11.url, caption: "Pastry team working on glazed chocolate cakes and finishing.", group: "Chef & Pastry Team", orientation: "portrait" },
  operaPlated: { key: "operaPlated", src: i12.url, caption: "Layered Opera-style dessert prepared for plated service.", group: "Cakes & Chocolate", orientation: "landscape" },
  braided: { key: "braided", src: i13.url, caption: "Fresh braided loaves prepared in the pastry and bakery kitchen.", group: "Bread & Viennoiserie", orientation: "portrait" },
  teamwork: { key: "teamwork", src: i14.url, caption: "The pastry team at The Pinnacle Kigali — teamwork behind the production.", group: "Chef & Pastry Team", orientation: "portrait" },
  opera: { key: "opera", src: i15.url, caption: "Blackberry Opera Cake — signature creation.", group: "Signature Creations", orientation: "portrait" },
  mousse: { key: "mousse", src: i16.url, caption: "Chocolate Mousse-Crémeux with Salted Caramel & Shortbread Crumbs.", group: "Signature Creations", orientation: "square" },
} satisfies Record<string, Photo>;
type PhotoKey = keyof typeof photos;

export const galleryOrder = ([
  "opera", "team", "chocolateCake", "pavlova", "viennoiserie", "operaPlated", "teamGlazing", "mousse",
  "brownBread", "platedMousse", "braided", "pavlovaClose", "operaProduction", "teamwork",
] as PhotoKey[]).map((k): Photo => photos[k]);

/** Images explicitly tied to a recipe by the source document. */
const recipeImages: Record<string, PhotoKey> = {
  "blackberry-opera-cake": "opera",
  "chocolate-mousse-cremeux-with-salted-caramel-and-shortbread-crumbs": "mousse",
};

/** Mood images per category, drawn from the book's own photo pages. */
const categoryImages: Record<string, PhotoKey> = {
  "bread-bakery": "braided",
  "cakes-tarts": "chocolateCake",
  "plated-entremets": "pavlova",
  "blackberry-opera-cake": "opera",
  "chocolate-mousse-cremeux": "mousse",
};

export const categories = data.categories as Category[];
export const recipes = data.recipes as Recipe[];
export const sourceFragment = data.fragment as { title: string; blocks: Block[]; chefNotes: string[]; pages: number[] };

export const getCategory = (id: string) => categories.find((c) => c.id === id);
export const getRecipe = (id: string) => recipes.find((r) => r.id === id);
export const recipesIn = (catId: string) => recipes.filter((r) => r.category === catId);
export const recipeImage = (r: Recipe): Photo | undefined => { const k = recipeImages[r.id]; return k ? photos[k] : undefined; };
export const categoryImage = (catId: string): Photo | undefined => { const k = categoryImages[catId]; return k ? photos[k] : undefined; };
export const categoryNumber = (catId: string) => String(categories.findIndex((c) => c.id === catId) + 1).padStart(2, "0");

/** Dietary labels only when the source states them explicitly. */
export function dietaryTags(r: Recipe): string[] {
  const text = [r.name, ...r.chefNotes, ...r.blocks.map((b) => ("text" in b ? b.text : ""))].join(" ").toLowerCase();
  const tags: string[] = [];
  if (text.includes("gluten-free") || text.includes("(gf")) tags.push("Gluten-free");
  if (text.includes("vegan")) tags.push("Vegan");
  return tags;
}

export function ingredientsOf(r: Recipe): string[][] {
  const out: string[][] = [];
  let inIng = false;
  for (const b of r.blocks) {
    if (b.type === "label") inIng = b.text === "Ingredients";
    if (b.type === "table") out.push(...b.rows);
    if (b.type === "bullets" && inIng) out.push(...b.items.map((i) => [i, ""]));
  }
  return out;
}

export function searchText(r: Recipe): string {
  const cat = getCategory(r.category)?.name ?? "";
  const parts = [r.name, r.sourceTitle ?? "", cat, ...dietaryTags(r), ...r.chefNotes];
  for (const b of r.blocks) {
    if (b.type === "table") parts.push(...b.rows.flat());
    else if (b.type === "steps" || b.type === "bullets") parts.push(...b.items);
    else parts.push(b.text);
  }
  return parts.join(" ").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

export function searchRecipes(query: string, catId?: string): Recipe[] {
  const q = query.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const terms = q.split(/\s+/).filter(Boolean);
  return recipes.filter((r) => (!catId || r.category === catId) && terms.every((t) => searchText(r).includes(t)));
}

export function recipeAsText(r: Recipe): string {
  const lines = [r.name.toUpperCase(), getCategory(r.category)?.name ?? ""];
  if (r.yield) lines.push(`Yield / Portion: ${r.yield}`);
  for (const b of r.blocks) {
    lines.push("");
    if (b.type === "label" || b.type === "component") lines.push(b.text.toUpperCase());
    else if (b.type === "table") lines.push(...b.rows.map((x) => `${x[0]} — ${x[1]}`));
    else if (b.type === "steps") lines.push(...b.items.map((x, i) => `${i + 1}. ${x}`));
    else if (b.type === "bullets") lines.push(...b.items.map((x) => `• ${x}`));
    else lines.push(b.text);
  }
  if (r.chefNotes.length) lines.push("", "CHEF'S NOTES", ...r.chefNotes);
  lines.push("", "Chef Eric • The Pinnacle Kigali • Master Recipe Book 2026");
  return lines.join("\n");
}

export const plateSuiteIds = recipesIn("plated-entremets").map((r) => r.id);
