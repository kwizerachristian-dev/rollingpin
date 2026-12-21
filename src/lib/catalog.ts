export interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  price_rwf: number;
  stock_quantity?: number | undefined;
  image_key: string | null;
  image_url?: string | null | undefined;
  featured: boolean;
}

export interface MenuItem {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  price_rwf: number;
}

export type CollectionSlug =
  | "cakes"
  | "breads"
  | "pastries-treats"
  | "snacks-savouries";

export type ShopCounterSlug =
  | "all"
  | "viennoiserie"
  | "breads"
  | "cakes"
  | "tarts-pies"
  | "cupcakes-cookies"
  | "savouries"
  | "cafe";

export const SHOP_COUNTERS: Array<{
  slug: ShopCounterSlug;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  { slug: "all", label: "All Fresh Bakes", shortLabel: "All", description: "Everything from our 4:30 AM Gikondo hearth" },
  { slug: "viennoiserie", label: "Viennoiserie", shortLabel: "Viennoiserie", description: "Cultured-butter croissants, pain chocolat, muffins & donuts" },
  { slug: "breads", label: "Artisan Breads", shortLabel: "Breads", description: "White, brown, salt & whole-wheat loaves baked daily" },
  { slug: "cakes", label: "Cakes", shortLabel: "Cakes", description: "Birthday, chocolate, marble, banana loaf & bespoke tiers" },
  { slug: "tarts-pies", label: "Tarts & Pies", shortLabel: "Tarts & Pies", description: "Glazed strawberry, dark ganache, mixed fruit & apple pie" },
  { slug: "cupcakes-cookies", label: "Cupcakes & Cookies", shortLabel: "Cupcakes & Cookies", description: "Hand-piped cupcake boxes & crisp butter cookies" },
  { slug: "savouries", label: "Savouries", shortLabel: "Savouries", description: "Samosas, flaky sausage rolls & warm meat pies" },
  { slug: "cafe", label: "Café & Beverages", shortLabel: "Café", description: "Breakfast plates, espresso, cappuccino, hot cocoa & juice" },
];

export function resolveShopCounter(rawCategory: string, slug = "", name = ""): ShopCounterSlug {
  const txt = `${rawCategory} ${slug} ${name}`.toLowerCase();
  if (/coffee|espresso|cappuccino|hot-chocolate|hot chocolate|juice|water|beverage|drink|breakfast|brioche-and-preserves/.test(txt)) {
    return "cafe";
  }
  if (/samosa|sausage|meat pie|savouri|snack/.test(txt)) {
    return "savouries";
  }
  if (/tart|pie|apple-pie/.test(txt)) {
    return "tarts-pies";
  }
  if (/cupcake|cookie|biscuit|sable/.test(txt)) {
    return "cupcakes-cookies";
  }
  if (/croissant|pain chocolat|pain-chocolat|muffin|donut|viennoiserie|pastry/.test(txt)) {
    return "viennoiserie";
  }
  if (/cake|banana loaf|banana-loaf|opera|mousse|pavlova/.test(txt)) {
    return "cakes";
  }
  if (/bread|loaf|baguette|roll|wheat|brown|salt-bread/.test(txt)) {
    return "breads";
  }
  return "cakes";
}

export function resolveCounterLabel(counter: ShopCounterSlug): string {
  return SHOP_COUNTERS.find((c) => c.slug === counter)?.label ?? "Fresh Bakes";
}

export type SubcategoryName =
  | "Wedding Cakes"
  | "Birthday & Celebration Cakes"
  | "Custom Cakes"
  | "White Bread"
  | "Brown Bread"
  | "Whole Wheat Bread"
  | "Cupcakes"
  | "Muffins"
  | "Croissants"
  | "Cookies"
  | "Donuts"
  | "Tarts & Pies"
  | "Café & Beverages"
  | "Desserts & Entremets"
  | "Breakfast & Bakery"
  | "Samosas"
  | "Sausage Rolls"
  | "Meat Pies";

export interface CollectionSubcategory {
  slug: string;
  name: SubcategoryName;
  translationKey: string;
  descriptionKey: string;
  imageKey: string;
  isCustomAction?: boolean;
}

export interface BakeryCollection {
  slug: CollectionSlug;
  title: string;
  translationKey: string;
  descriptionKey: string;
  heroImageKey: string;
  promoTitleKey: string;
  promoCtaKey: string;
  promoCtaTo: string;
  subcategories: CollectionSubcategory[];
}

/**
 * STRICT FOUR-COLLECTION TAXONOMY
 * Do not introduce additional top-level categories.
 */
export const BAKERY_COLLECTIONS: BakeryCollection[] = [
  {
    slug: "cakes",
    title: "Cakes",
    translationKey: "col.cakes",
    descriptionKey: "col.cakes.desc",
    heroImageKey: "collectionCakes",
    promoTitleKey: "collection.promo.cakes",
    promoCtaKey: "collection.promo.cakes.cta",
    promoCtaTo: "/custom-cake",
    subcategories: [
      {
        slug: "wedding-cakes",
        name: "Wedding Cakes",
        translationKey: "sub.wedding-cakes",
        descriptionKey: "sub.wedding-cakes.desc",
        imageKey: "subWeddingCake",
      },
      {
        slug: "birthday-celebration-cakes",
        name: "Birthday & Celebration Cakes",
        translationKey: "sub.birthday-celebration-cakes",
        descriptionKey: "sub.birthday-celebration-cakes.desc",
        imageKey: "subBirthdayCake",
      },
      {
        slug: "custom-cakes",
        name: "Custom Cakes",
        translationKey: "sub.custom-cakes",
        descriptionKey: "sub.custom-cakes.desc",
        imageKey: "subCustomCake",
        isCustomAction: true,
      },
    ],
  },
  {
    slug: "breads",
    title: "Breads",
    translationKey: "col.breads",
    descriptionKey: "col.breads.desc",
    heroImageKey: "collectionBreads",
    promoTitleKey: "collection.promo.breads",
    promoCtaKey: "collection.promo.breads.cta",
    promoCtaTo: "/menu",
    subcategories: [
      {
        slug: "white-bread",
        name: "White Bread",
        translationKey: "sub.white-bread",
        descriptionKey: "sub.white-bread.desc",
        imageKey: "subWhiteBread",
      },
      {
        slug: "brown-bread",
        name: "Brown Bread",
        translationKey: "sub.brown-bread",
        descriptionKey: "sub.brown-bread.desc",
        imageKey: "brownBread",
      },
      {
        slug: "whole-wheat-bread",
        name: "Whole Wheat Bread",
        translationKey: "sub.whole-wheat-bread",
        descriptionKey: "sub.whole-wheat-bread.desc",
        imageKey: "subWholeWheatBread",
      },
    ],
  },
  {
    slug: "pastries-treats",
    title: "Pastries & Treats",
    translationKey: "col.pastries",
    descriptionKey: "col.pastries.desc",
    heroImageKey: "collectionPastries",
    promoTitleKey: "collection.promo.pastries",
    promoCtaKey: "collection.promo.pastries.cta",
    promoCtaTo: "/menu",
    subcategories: [
      {
        slug: "cupcakes",
        name: "Cupcakes",
        translationKey: "sub.cupcakes",
        descriptionKey: "sub.cupcakes.desc",
        imageKey: "subCupcakes",
      },
      {
        slug: "muffins",
        name: "Muffins",
        translationKey: "sub.muffins",
        descriptionKey: "sub.muffins.desc",
        imageKey: "subMuffins",
      },
      {
        slug: "croissants",
        name: "Croissants",
        translationKey: "sub.croissants",
        descriptionKey: "sub.croissants.desc",
        imageKey: "subCroissants",
      },
      {
        slug: "cookies",
        name: "Cookies",
        translationKey: "sub.cookies",
        descriptionKey: "sub.cookies.desc",
        imageKey: "subCookies",
      },
      {
        slug: "donuts",
        name: "Donuts",
        translationKey: "sub.donuts",
        descriptionKey: "sub.donuts.desc",
        imageKey: "subDonuts",
      },
    ],
  },
  {
    slug: "snacks-savouries",
    title: "Snacks & Savouries",
    translationKey: "col.snacks",
    descriptionKey: "col.snacks.desc",
    heroImageKey: "collectionSnacks",
    promoTitleKey: "collection.promo.snacks",
    promoCtaKey: "collection.promo.snacks.cta",
    promoCtaTo: "/menu",
    subcategories: [
      {
        slug: "samosas",
        name: "Samosas",
        translationKey: "sub.samosas",
        descriptionKey: "sub.samosas.desc",
        imageKey: "subSamosas",
      },
      {
        slug: "sausage-rolls",
        name: "Sausage Rolls",
        translationKey: "sub.sausage-rolls",
        descriptionKey: "sub.sausage-rolls.desc",
        imageKey: "subSausageRolls",
      },
      {
        slug: "meat-pies",
        name: "Meat Pies",
        translationKey: "sub.meat-pies",
        descriptionKey: "sub.meat-pies.desc",
        imageKey: "subMeatPies",
      },
    ],
  },
];

export const ALL_SUBCATEGORIES: SubcategoryName[] = BAKERY_COLLECTIONS.flatMap((c) =>
  c.subcategories.map((s) => s.name),
);

// Compatibility exports aligned to the 4 collections & subcategories
export const SHOP_CATEGORIES = ALL_SUBCATEGORIES;
export type ShopCategory = SubcategoryName;
export const MENU_CATEGORIES = ALL_SUBCATEGORIES;
export type MenuCategory = SubcategoryName;

export interface ProductVariationOption {
  label: string;
  priceDeltaRwf: number;
}

export interface EnrichedProduct extends Product {
  collectionSlug: CollectionSlug;
  collectionTitle: string;
  subcategoryName: SubcategoryName;
  canonicalCategory: SubcategoryName;
  hasConfiguredPrice: boolean;
  isSupabaseBacked: boolean;
  available: boolean;
  stockCount: number;
  leadTime: string;
  ingredientsInfo?: string | undefined;
  dietary?: string[] | undefined;
  sizes: ProductVariationOption[];
  flavours: string[];
  toppings: ProductVariationOption[];
  tiers?: string[] | undefined;
  customizable?: boolean | undefined;
  imageUrl?: string | undefined;
}

export interface EnrichedMenuItem extends MenuItem {
  collectionSlug: CollectionSlug;
  collectionTitle: string;
  subcategoryName: SubcategoryName;
  canonicalCategory: SubcategoryName;
  isSupabaseBacked: boolean;
  imageKey: string | null;
  available: boolean;
}

export interface CartLine {
  lineKey: string;
  productId: string;
  slug: string;
  name: string;
  priceRwf: number;
  imageKey: string | null;
  quantity: number;
  orderType: "bakery" | "custom_cake";
  isSupabaseBacked: boolean;
  sizeLabel?: string | undefined;
  flavour?: string | undefined;
  toppingLabel?: string | undefined;
  tierLabel?: string | undefined;
  eventDate?: string | undefined;
  customNote?: string | undefined;
}

export function getCollectionBySlug(slug: string): BakeryCollection | undefined {
  return BAKERY_COLLECTIONS.find((c) => c.slug === slug);
}

/**
 * Maps raw database category and slug strings into the exact 4 collections and 14 subcategories.
 */
export function resolveProductTaxonomy(
  rawCategory: string,
  slug = "",
): { collectionSlug: CollectionSlug; collectionTitle: string; subcategoryName: SubcategoryName } {
  const cat = rawCategory.trim().toLowerCase();
  const s = slug.trim().toLowerCase();

  // Snacks & Savouries (keep Apple Pie out of Meat Pies)
  if (cat.includes("samosa") || s.includes("samosa")) {
    return { collectionSlug: "snacks-savouries", collectionTitle: "Snacks & Savouries", subcategoryName: "Samosas" };
  }
  if (cat.includes("sausage") || s.includes("sausage")) {
    return { collectionSlug: "snacks-savouries", collectionTitle: "Snacks & Savouries", subcategoryName: "Sausage Rolls" };
  }
  if (cat.includes("meat pie") || cat.includes("savouries") || cat.includes("snacks") || (s.includes("pie") && !s.includes("apple"))) {
    return { collectionSlug: "snacks-savouries", collectionTitle: "Snacks & Savouries", subcategoryName: "Meat Pies" };
  }

  // Cakes (check before Breads so Banana Loaf maps to Cakes when in Cakes category)
  if (cat.includes("wedding") || s.includes("wedding")) {
    return { collectionSlug: "cakes", collectionTitle: "Cakes", subcategoryName: "Wedding Cakes" };
  }
  if (cat.includes("custom cake") || s.includes("custom-")) {
    return { collectionSlug: "cakes", collectionTitle: "Cakes", subcategoryName: "Custom Cakes" };
  }
  if ((cat.includes("cake") && !cat.includes("cupcake")) || s.includes("banana-loaf")) {
    return { collectionSlug: "cakes", collectionTitle: "Cakes", subcategoryName: "Birthday & Celebration Cakes" };
  }

  // Breads
  if (cat.includes("whole wheat") || s.includes("whole-wheat") || s.includes("wheat-bread")) {
    return { collectionSlug: "breads", collectionTitle: "Breads", subcategoryName: "Whole Wheat Bread" };
  }
  if (cat.includes("brown") || s.includes("brown")) {
    return { collectionSlug: "breads", collectionTitle: "Breads", subcategoryName: "Brown Bread" };
  }
  if (cat.includes("white") || cat.includes("bread") || s.includes("loaf") || s.includes("baguette")) {
    return { collectionSlug: "breads", collectionTitle: "Breads", subcategoryName: "White Bread" };
  }

  // Café, Beverages & Breakfast (NEVER map drinks/coffee/water to Cupcakes)
  if (cat.includes("coffee") || cat.includes("drink") || cat.includes("beverage") || /espresso|cappuccino|hot-chocolate|juice|water/.test(s)) {
    return { collectionSlug: "pastries-treats", collectionTitle: "Café & Beverages", subcategoryName: "Café & Beverages" };
  }
  if (cat.includes("breakfast") || s.includes("breakfast") || s.includes("brioche")) {
    return { collectionSlug: "pastries-treats", collectionTitle: "Café & Beverages", subcategoryName: "Breakfast & Bakery" };
  }

  // Tarts & Pies (NEVER map tarts/apple pie to Cupcakes or Meat Pies)
  if (cat.includes("tart") || s.includes("tart") || s.includes("apple-pie")) {
    return { collectionSlug: "pastries-treats", collectionTitle: "Pastries & Treats", subcategoryName: "Tarts & Pies" };
  }

  // Pastries & Treats
  if (cat.includes("cupcake") || s.includes("cupcake")) {
    return { collectionSlug: "pastries-treats", collectionTitle: "Pastries & Treats", subcategoryName: "Cupcakes" };
  }
  if (cat.includes("muffin") || s.includes("muffin")) {
    return { collectionSlug: "pastries-treats", collectionTitle: "Pastries & Treats", subcategoryName: "Muffins" };
  }
  if (cat.includes("cookie") || s.includes("cookie") || s.includes("sable") || s.includes("biscuit")) {
    return { collectionSlug: "pastries-treats", collectionTitle: "Pastries & Treats", subcategoryName: "Cookies" };
  }
  if (cat.includes("donut") || s.includes("donut")) {
    return { collectionSlug: "pastries-treats", collectionTitle: "Pastries & Treats", subcategoryName: "Donuts" };
  }
  if (cat.includes("croissant") || cat.includes("pastry") || cat.includes("viennoiserie") || s.includes("croissant") || s.includes("pain-chocolat")) {
    return { collectionSlug: "pastries-treats", collectionTitle: "Pastries & Treats", subcategoryName: "Croissants" };
  }
  if (cat.includes("dessert") || s.includes("opera") || s.includes("mousse") || s.includes("pavlova")) {
    return { collectionSlug: "cakes", collectionTitle: "Cakes", subcategoryName: "Desserts & Entremets" };
  }

  return { collectionSlug: "pastries-treats", collectionTitle: "Pastries & Treats", subcategoryName: "Croissants" };
}

export function mapShopCategory(raw: string, slug = ""): SubcategoryName {
  return resolveProductTaxonomy(raw, slug).subcategoryName;
}

export const PRODUCT_META_BY_SLUG: Record<
  string,
  Partial<
    Pick<
      EnrichedProduct,
      "stockCount" | "leadTime" | "ingredientsInfo" | "dietary" | "sizes" | "flavours" | "toppings" | "tiers" | "customizable" | "image_key"
    >
  >
> = {
  "birthday-cake": {
    stockCount: 10,
    leadTime: "Freshly baked to order",
    ingredientsInfo: "Soft celebratory butter sponge with whipped buttercream or ganache finish.",
    sizes: [
      { label: '6" inches', priceDeltaRwf: 0 },
      { label: '10" inches', priceDeltaRwf: 5000 },
      { label: '12" inches', priceDeltaRwf: 10000 },
    ],
    flavours: ["Vanilla Cream", "Rich Chocolate", "Marble Swirl"],
    toppings: [{ label: "Custom Birthday Plaque", priceDeltaRwf: 0 }],
    customizable: true,
  },
  "strawberry-tartelettes": {
    stockCount: 24,
    leadTime: "Baked fresh daily",
    ingredientsInfo: "Crisp sweet shortcrust pastry, vanilla pastry cream, glazed fresh strawberries.",
    sizes: [
      { label: "1 Piece", priceDeltaRwf: 0 },
      { label: "Box", priceDeltaRwf: 18000 },
    ],
    flavours: ["Fresh Strawberry & Custard"],
  },
  "chocolate-tartlets": {
    stockCount: 24,
    leadTime: "Baked fresh daily",
    ingredientsInfo: "Crisp cocoa pastry shell filled with silky Belgian dark chocolate ganache.",
    sizes: [
      { label: "1 Piece", priceDeltaRwf: 0 },
      { label: "Box", priceDeltaRwf: 18000 },
    ],
    flavours: ["Belgian Dark Chocolate"],
  },
  "cookies-packet": {
    stockCount: 30,
    leadTime: "Same-day counter",
    ingredientsInfo: "Crisp-edged butter cookies baked in-house daily.",
    sizes: [{ label: "Standard Packet", priceDeltaRwf: 0 }],
    flavours: ["Vanilla", "Marble", "Chocolate Chip"],
  },
  "braided-milk-loaf": {
    stockCount: 18,
    leadTime: "Same-day morning bake",
    ingredientsInfo: "Unbleached wheat flour, fresh whole milk, cultured butter, free-range eggs.",
    sizes: [
      { label: "Standard Loaf (550g)", priceDeltaRwf: 0 },
      { label: "Twin Loaf Bundle", priceDeltaRwf: 5800 },
    ],
    flavours: ["Classic Brioche Milk", "Toasted Sesame Finish"],
    toppings: [{ label: "Pearl Sugar & Egg Wash", priceDeltaRwf: 0 }],
  },
  "multiseed-brown-bread": {
    stockCount: 14,
    leadTime: "Same-day morning bake",
    ingredientsInfo: "Wholegrain rye & dark wheat flour, pumpkin seeds, flax, sunflower seeds.",
    dietary: ["Wholegrain"],
    sizes: [
      { label: "Whole Loaf (650g)", priceDeltaRwf: 0 },
      { label: "Half Loaf", priceDeltaRwf: -2500 },
    ],
    flavours: ["Sunflower & Flax", "Roasted Pumpkin Seed"],
    toppings: [{ label: "Rolled Oat Crust", priceDeltaRwf: 0 }],
  },
  "blackberry-opera-cake": {
    stockCount: 6,
    leadTime: "24h notice for whole cake",
    ingredientsInfo: "Almond joconde biscuit, blackberry puree ganache, espresso soak, dark chocolate glaze.",
    sizes: [
      { label: "6-8 Guests (Standard)", priceDeltaRwf: 0 },
      { label: "14-16 Guests (Large Slab)", priceDeltaRwf: 25000 },
    ],
    flavours: ["Blackberry & Dark Chocolate", "Espresso & Blackberry"],
    toppings: [
      { label: "Gold Leaf & Blackberry Finish", priceDeltaRwf: 0 },
      { label: "Custom Chocolate Inscription Plaque", priceDeltaRwf: 4000 },
    ],
    tiers: ["Single Signature Slab", "Celebration Presentation"],
    customizable: true,
  },
  "chocolate-celebration-cake": {
    stockCount: 8,
    leadTime: "24h notice",
    ingredientsInfo: "Belgian 70% dark couverture, butter sponge, cocoa ganache.",
    sizes: [
      { label: "8 Guests (18cm)", priceDeltaRwf: 0 },
      { label: "15 Guests (24cm)", priceDeltaRwf: 20000 },
      { label: "25 Guests (Two-Tier)", priceDeltaRwf: 55000 },
    ],
    flavours: ["70% Dark Ganache", "Salted Caramel & Milk Chocolate", "Hazelnut Praline"],
    toppings: [
      { label: "Tempered Chocolate Curls", priceDeltaRwf: 0 },
      { label: "Fresh Berries & Gold Foil", priceDeltaRwf: 6500 },
    ],
    tiers: ["1 Tier", "2 Tiers"],
    customizable: true,
  },
  "chocolate-mousse-cremeux": {
    stockCount: 16,
    leadTime: "Same-day chilled",
    ingredientsInfo: "Dark chocolate mousse, salted butter caramel core, vanilla sablé shortbread crumbs.",
    sizes: [
      { label: "Single Entremet", priceDeltaRwf: 0 },
      { label: "Box of 4 Entremets", priceDeltaRwf: 32000 },
    ],
    flavours: ["Salted Caramel & Shortbread", "Dark Chocolate & Espresso"],
    toppings: [{ label: "Cocoa Nib Tuile", priceDeltaRwf: 0 }],
  },
  "tropical-pavlova-harmony": {
    stockCount: 12,
    leadTime: "Same-day plated box",
    ingredientsInfo: "Crisp French meringue, whipped vanilla chantilly, ripe Rwandan mango & passionfruit.",
    dietary: ["Gluten-free"],
    sizes: [
      { label: "Individual Pavlova", priceDeltaRwf: 0 },
      { label: "Sharing Crown (6 Guests)", priceDeltaRwf: 28000 },
    ],
    flavours: ["Mango & Passionfruit Chantilly", "Pineapple & Lime Zest"],
    toppings: [{ label: "Tempered Chocolate Shards", priceDeltaRwf: 0 }],
  },
  "viennoiserie-selection": {
    stockCount: 20,
    leadTime: "Morning bake",
    ingredientsInfo: "Cultured European-style butter, cold-fermented laminated dough, dark batons.",
    sizes: [
      { label: "Box of 6 Pastries", priceDeltaRwf: 0 },
      { label: "Box of 12 Assortment", priceDeltaRwf: 16000 },
    ],
    flavours: ["Butter Croissant & Pain au Chocolat", "Almond & Pistachio Swirl"],
    toppings: [{ label: "Warm Apricot Glaze", priceDeltaRwf: 0 }],
  },
  "chocolate-tart": {
    image_key: "platedMousse",
    stockCount: 14,
    leadTime: "Same-day",
    ingredientsInfo: "Crisp cocoa pâte sucrée shell filled with dark chocolate ganache.",
    sizes: [
      { label: "Individual Tartlet", priceDeltaRwf: 0 },
      { label: "Whole 22cm Tart (8 slices)", priceDeltaRwf: 26000 },
    ],
    flavours: ["Dark Chocolate Ganache", "Espresso Ganache"],
    toppings: [{ label: "Sea Salt Flakes & Gold Leaf", priceDeltaRwf: 0 }],
  },
};

/**
 * Enriches real Supabase `products` records cleanly without inventing prices or fake sample products.
 */
export function enrichProducts(supabaseProducts: Product[]): EnrichedProduct[] {
  return supabaseProducts.map((product) => {
    const taxonomy = resolveProductTaxonomy(product.category, product.slug);
    const meta = PRODUCT_META_BY_SLUG[product.slug];
    const hasConfiguredPrice = typeof product.price_rwf === "number" && product.price_rwf > 0;
    const isCake = taxonomy.collectionSlug === "cakes";

    return {
      ...product,
      image_key: product.image_key ?? meta?.image_key ?? null,
      imageUrl: product.image_url ?? undefined,
      collectionSlug: taxonomy.collectionSlug,
      collectionTitle: taxonomy.collectionTitle,
      subcategoryName: taxonomy.subcategoryName,
      canonicalCategory: taxonomy.subcategoryName,
      hasConfiguredPrice,
      isSupabaseBacked: true,
      available: (product.stock_quantity ?? meta?.stockCount ?? 12) > 0,
      stockCount: product.stock_quantity ?? meta?.stockCount ?? 12,
      leadTime: "Freshly Made, Delivered with Care",
      ingredientsInfo: meta?.ingredientsInfo,
      dietary: meta?.dietary ?? [],
      sizes: meta?.sizes ?? [
        { label: "Standard Bakery Portion", priceDeltaRwf: 0 },
      ],
      flavours: meta?.flavours ?? ["Chef's Signature Recipe"],
      toppings: meta?.toppings ?? [
        { label: "Bakery Classic Finish", priceDeltaRwf: 0 },
      ],
      tiers: meta?.tiers,
      customizable: meta?.customizable ?? taxonomy.subcategoryName === "Custom Cakes",
    };
  });
}

export function enrichMenuItems(supabaseItems: MenuItem[]): EnrichedMenuItem[] {
  const menuImageBySlug: Record<string, string> = {
    "bakery-breakfast": "viennoiserie",
    "brioche-and-preserves": "braided",
    "braided-loaf-menu": "braided",
    "viennoiserie-menu": "viennoiserie",
    "opera-cake-slice": "opera",
    "mousse-cremeux-menu": "mousse",
    "pavlova-menu": "pavlova",
    espresso: "operaProduction",
    cappuccino: "teamGlazing",
    "hot-chocolate": "chocolateCake",
    "tropical-juice": "pavlovaClose",
    water: "pavlova",
  };

  return supabaseItems.map((item) => {
    const taxonomy = resolveProductTaxonomy(item.category, item.slug);
    return {
      ...item,
      collectionSlug: taxonomy.collectionSlug,
      collectionTitle: taxonomy.collectionTitle,
      subcategoryName: taxonomy.subcategoryName,
      canonicalCategory: taxonomy.subcategoryName,
      isSupabaseBacked: true,
      imageKey: menuImageBySlug[item.slug] ?? "pavlova",
      available: true,
    };
  });
}

export function formatRwf(value: number): string {
  return `${new Intl.NumberFormat("en-US").format(value)} RWF`;
}

export function cartTotal(lines: CartLine[]): number {
  return lines.reduce((total, line) => total + line.priceRwf * line.quantity, 0);
}

export function cartCount(lines: CartLine[]): number {
  return lines.reduce((total, line) => total + line.quantity, 0);
}
