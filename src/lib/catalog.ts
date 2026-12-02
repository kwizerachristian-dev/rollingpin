export interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  price_rwf: number;
  image_key: string | null;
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

export const SHOP_CATEGORIES = [
  "Cakes and Celebration Cakes",
  "Bread and Baguettes",
  "Pastries and Croissants",
  "Cookies and Biscuits",
  "Desserts",
  "Savoury Bakes",
  "Custom Cakes",
  "Seasonal Specials",
] as const;

export type ShopCategory = (typeof SHOP_CATEGORIES)[number];

export const MENU_CATEGORIES = [
  "Breakfast",
  "Starters",
  "Main Courses",
  "Bakery Specials",
  "Desserts",
  "Hot Beverages",
  "Cold Beverages",
  "Seasonal Specials",
] as const;

export type MenuCategory = (typeof MENU_CATEGORIES)[number];

export interface ProductVariationOption {
  label: string;
  priceDeltaRwf: number;
}

export interface EnrichedProduct extends Product {
  canonicalCategory: ShopCategory;
  isSupabaseBacked: boolean;
  stockCount: number;
  leadTime: string;
  dietary?: string[] | undefined;
  sizes: ProductVariationOption[];
  flavours: string[];
  toppings: ProductVariationOption[];
  customizable?: boolean | undefined;
  imageUrl?: string | undefined;
}

export interface EnrichedMenuItem extends MenuItem {
  canonicalCategory: MenuCategory;
  isSupabaseBacked: boolean;
  imageKey: string | null;
  dailySpecial?: boolean | undefined;
  dietary?: string[] | undefined;
  available: boolean;
  takeawayProductSlug?: string | undefined;
}

export interface CartLine {
  lineKey: string;
  productId: string;
  slug: string;
  name: string;
  priceRwf: number;
  imageKey: string | null;
  quantity: number;
  orderType: "bakery" | "restaurant_takeaway";
  isSupabaseBacked: boolean;
  sizeLabel?: string | undefined;
  flavour?: string | undefined;
  toppingLabel?: string | undefined;
  customNote?: string | undefined;
}

const SHOP_CATEGORY_MAP: Record<string, ShopCategory> = {
  "Cakes and Celebration Cakes": "Cakes and Celebration Cakes",
  "Celebration Cakes": "Cakes and Celebration Cakes",
  "Bread and Baguettes": "Bread and Baguettes",
  Bread: "Bread and Baguettes",
  "Pastries and Croissants": "Pastries and Croissants",
  "Pastry Box": "Pastries and Croissants",
  "Cookies and Biscuits": "Cookies and Biscuits",
  Desserts: "Desserts",
  "Individual Desserts": "Desserts",
  "Savoury Bakes": "Savoury Bakes",
  "Custom Cakes": "Custom Cakes",
  "Seasonal Specials": "Seasonal Specials",
};

export function mapShopCategory(raw: string): ShopCategory {
  return SHOP_CATEGORY_MAP[raw] ?? "Seasonal Specials";
}

const PRODUCT_META_BY_SLUG: Record<
  string,
  Partial<Pick<EnrichedProduct, "stockCount" | "leadTime" | "dietary" | "sizes" | "flavours" | "toppings" | "customizable" | "image_key">>
> = {
  "braided-milk-loaf": {
    stockCount: 18,
    leadTime: "Same-day bake",
    sizes: [
      { label: "Standard Loaf (550g)", priceDeltaRwf: 0 },
      { label: "Twin Loaf Bundle", priceDeltaRwf: 5800 },
    ],
    flavours: ["Classic Brioche Milk", "Toasted Sesame Glaze"],
    toppings: [{ label: "Pearl Sugar & Egg Wash", priceDeltaRwf: 0 }],
  },
  "multiseed-brown-bread": {
    stockCount: 14,
    leadTime: "Same-day bake",
    dietary: ["Wholegrain"],
    sizes: [
      { label: "Whole Loaf (650g)", priceDeltaRwf: 0 },
      { label: "Sliced Half-Loaf", priceDeltaRwf: -2500 },
    ],
    flavours: ["Sunflower & Flax", "Roasted Pumpkin Seed"],
    toppings: [{ label: "Rolled Oat Crust", priceDeltaRwf: 0 }],
  },
  "blackberry-opera-cake": {
    stockCount: 6,
    leadTime: "24h notice for whole cake",
    sizes: [
      { label: "6-8 Guests (Petite Gateau)", priceDeltaRwf: 0 },
      { label: "14-16 Guests (Atelier Slab)", priceDeltaRwf: 25000 },
      { label: "25 Pieces Event Tray", priceDeltaRwf: 52000 },
    ],
    flavours: ["Blackberry & Dark Couverture", "Espresso & Blackberry"],
    toppings: [
      { label: "Gold Leaf & Blackberry Finish", priceDeltaRwf: 0 },
      { label: "Custom Chocolate Plaque", priceDeltaRwf: 4000 },
    ],
    customizable: true,
  },
  "chocolate-celebration-cake": {
    stockCount: 8,
    leadTime: "24h notice",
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
    customizable: true,
  },
  "chocolate-mousse-cremeux": {
    stockCount: 16,
    leadTime: "Same-day chilled",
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
    dietary: ["Gluten-free"],
    sizes: [
      { label: "Individual Pavlova", priceDeltaRwf: 0 },
      { label: "Sharing Crown (6 Guests)", priceDeltaRwf: 28000 },
    ],
    flavours: ["Mango, Passionfruit & Vanilla Chantilly", "Pineapple & Lime Zest"],
    toppings: [{ label: "Tempered Chocolate Shards", priceDeltaRwf: 0 }],
  },
  "viennoiserie-selection": {
    stockCount: 20,
    leadTime: "Morning bake",
    sizes: [
      { label: "Box of 6 Pastries", priceDeltaRwf: 0 },
      { label: "Box of 12 Atelier Assortment", priceDeltaRwf: 16000 },
    ],
    flavours: ["Butter Croissant & Pain au Chocolat", "Almond & Pistachio Swirl"],
    toppings: [{ label: "Warm Apricot Glaze", priceDeltaRwf: 0 }],
  },
  "chocolate-tart": {
    image_key: "platedMousse",
    stockCount: 14,
    leadTime: "Same-day",
    sizes: [
      { label: "Individual Tartlet", priceDeltaRwf: 0 },
      { label: "Whole 22cm Tart (8 slices)", priceDeltaRwf: 26000 },
    ],
    flavours: ["Dark Chocolate Ganache", "Espresso Ganache"],
    toppings: [{ label: "Sea Salt Flakes & Gold Dust", priceDeltaRwf: 0 }],
  },
};

export const SUPPLEMENTAL_SHOP_PRODUCTS: Product[] = [
  {
    id: "ext-artisan-baguette",
    slug: "artisan-stone-baked-baguette",
    name: "Artisan Stone-Baked Baguette",
    description: "Long-fermented French-style baguette with crisp blistered crust and open crumb.",
    category: "Bread and Baguettes",
    price_rwf: 3500,
    image_key: "brownBread",
    featured: false,
  },
  {
    id: "ext-vanilla-sable-box",
    slug: "vanilla-sable-cookie-tin",
    name: "Chef Eric's Vanilla Sablé Tin",
    description: "Crisp cultured-butter vanilla sablé biscuits straight from Chapter 01 of the Master Recipe Book.",
    category: "Cookies and Biscuits",
    price_rwf: 14000,
    image_key: "teamwork",
    featured: true,
  },
  {
    id: "ext-almond-tuile-biscuits",
    slug: "chocolate-almond-biscuit-assortment",
    name: "Chocolate & Roasted Almond Biscuits",
    description: "Assorted butter sablés, cocoa shortbread, and caramelized almond tuiles packed in an atelier tin.",
    category: "Cookies and Biscuits",
    price_rwf: 16500,
    image_key: "mousse",
    featured: false,
  },
  {
    id: "ext-savoury-quiche-box",
    slug: "savoury-brioche-and-herb-quiche",
    name: "Savoury Herb Quiche & Brioche Buns",
    description: "Flaky pâte brisée tart paired with Chef Eric's soft bakery burger buns and herb butter.",
    category: "Savoury Bakes",
    price_rwf: 15500,
    image_key: "braided",
    featured: false,
  },
  {
    id: "ext-bespoke-custom-cake",
    slug: "bespoke-custom-celebration-cake",
    name: "Bespoke Custom Celebration Cake",
    description: "Hand-crafted wedding, birthday, or milestone cake tailored to your tiers, flavours, and decoration brief.",
    category: "Custom Cakes",
    price_rwf: 65000,
    image_key: "chocolateCake",
    featured: true,
  },
  {
    id: "ext-seasonal-mango-entremet",
    slug: "seasonal-mango-passion-entremet",
    name: "Seasonal Mango & Passionfruit Entremet",
    description: "Limited harvest mango mousse, passionfruit confit, and toasted coconut biscuit.",
    category: "Seasonal Specials",
    price_rwf: 34000,
    image_key: "pavlovaClose",
    featured: true,
  },
];

export function enrichProducts(supabaseProducts: Product[]): EnrichedProduct[] {
  const existingSlugs = new Set(supabaseProducts.map((p) => p.slug));
  const combined: Array<{ product: Product; backed: boolean }> = [
    ...supabaseProducts.map((product) => ({ product, backed: true })),
    ...SUPPLEMENTAL_SHOP_PRODUCTS.filter((p) => !existingSlugs.has(p.slug)).map((product) => ({
      product,
      backed: false,
    })),
  ];

  return combined.map(({ product, backed }) => {
    const meta = PRODUCT_META_BY_SLUG[product.slug];
    return {
      ...product,
      image_key: product.image_key ?? meta?.image_key ?? null,
      canonicalCategory: mapShopCategory(product.category),
      isSupabaseBacked: backed,
      stockCount: meta?.stockCount ?? 12,
      leadTime: meta?.leadTime ?? "Crafted fresh to order",
      dietary: meta?.dietary ?? [],
      sizes: meta?.sizes ?? [
        { label: "Standard Atelier Portion", priceDeltaRwf: 0 },
        { label: "Sharing / Gift Edition", priceDeltaRwf: 12000 },
      ],
      flavours: meta?.flavours ?? ["Chef's Signature Recipe", "Dark Chocolate Finish"],
      toppings: meta?.toppings ?? [
        { label: "Atelier Classic Finish", priceDeltaRwf: 0 },
        { label: "Gift Ribbon & Card", priceDeltaRwf: 1500 },
      ],
      customizable: meta?.customizable ?? mapShopCategory(product.category) === "Custom Cakes",
    };
  });
}

const MENU_CATEGORY_MAP: Record<string, MenuCategory> = {
  Breakfast: "Breakfast",
  Starters: "Starters",
  "Main Courses": "Main Courses",
  "From the Bakery": "Bakery Specials",
  "Bakery Specials": "Bakery Specials",
  Desserts: "Desserts",
  "Coffee & Drinks": "Hot Beverages",
  "Hot Beverages": "Hot Beverages",
  "Cold Beverages": "Cold Beverages",
  "Seasonal Specials": "Seasonal Specials",
};

export const SUPPLEMENTAL_MENU_ITEMS: Array<MenuItem & { imageKey: string; dailySpecial?: boolean; dietary?: string[] }> = [
  {
    id: "menu-starter-soup",
    slug: "roasted-tomato-veloute-brioche",
    name: "Roasted Tomato Velouté & Warm Brioche",
    description: "Slow-roasted tomato soup with herb oil and toasted slices of Chef Eric's braided milk loaf.",
    category: "Starters",
    price_rwf: 8500,
    imageKey: "braided",
    dietary: ["Vegetarian"],
  },
  {
    id: "menu-starter-tartine",
    slug: "avocado-poached-egg-multiseed-tartine",
    name: "Multiseed Tartine with Avocado & Soft Egg",
    description: "Toasted multiseed brown bread topped with smashed avocado, citrus, and toasted seeds.",
    category: "Starters",
    price_rwf: 9500,
    imageKey: "brownBread",
    dietary: ["Vegetarian"],
  },
  {
    id: "menu-main-brioche-burger",
    slug: "house-brioche-beef-or-halloumi-burger",
    name: "Atelier Brioche Burger & Herb Potatoes",
    description: "Served on our freshly baked bakery burger bun with caramelized onion compote and roasted potatoes.",
    category: "Main Courses",
    price_rwf: 16500,
    imageKey: "teamwork",
    dailySpecial: true,
  },
  {
    id: "menu-main-salmon-plate",
    slug: "herb-roasted-tilapia-garlic-naan",
    name: "Pan-Seared Lake Kivu Tilapia & Warm Naan",
    description: "Citrus herb butter, charred seasonal greens, and blistered garlic naan straight from the deck oven.",
    category: "Main Courses",
    price_rwf: 18500,
    imageKey: "team",
  },
  {
    id: "menu-cold-iced-latte",
    slug: "iced-rwanda-bourbon-latte",
    name: "Iced Rwandan Bourbon Espresso Latte",
    description: "Double espresso shaken over ice with cold milk and optional house vanilla syrup.",
    category: "Cold Beverages",
    price_rwf: 5200,
    imageKey: "mousse",
  },
  {
    id: "menu-cold-passion-cooler",
    slug: "passionfruit-mint-sparkler",
    name: "Passionfruit & Fresh Mint Sparkler",
    description: "Pressed Rwandan passionfruit, lime, crushed garden mint, and chilled sparkling water.",
    category: "Cold Beverages",
    price_rwf: 5500,
    imageKey: "pavlovaClose",
    dailySpecial: true,
  },
  {
    id: "menu-seasonal-tasting-trio",
    slug: "chef-eric-seasonal-patisserie-flight",
    name: "Chef Eric's Seasonal Patisserie Flight",
    description: "Tasting plate featuring Blackberry Opera Cake, Chocolate Mousse-Crémeux, and Tropical Pavlova Harmony.",
    category: "Seasonal Specials",
    price_rwf: 22000,
    imageKey: "operaPlated",
    dailySpecial: true,
  },
];

export function enrichMenuItems(supabaseItems: MenuItem[]): EnrichedMenuItem[] {
  const existingSlugs = new Set(supabaseItems.map((i) => i.slug));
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

  const primary: EnrichedMenuItem[] = supabaseItems.map((item) => {
    const isCold = item.slug === "tropical-juice" || item.slug === "water";
    const canonicalCategory: MenuCategory = isCold
      ? "Cold Beverages"
      : MENU_CATEGORY_MAP[item.category] ?? "Seasonal Specials";

    return {
      ...item,
      canonicalCategory,
      isSupabaseBacked: true,
      imageKey: menuImageBySlug[item.slug] ?? "pavlova",
      dailySpecial: item.slug === "opera-cake-slice" || item.slug === "bakery-breakfast",
      dietary: item.slug === "pavlova-menu" ? ["Gluten-free"] : [],
      available: true,
    };
  });

  const supplemental: EnrichedMenuItem[] = SUPPLEMENTAL_MENU_ITEMS.filter(
    (item) => !existingSlugs.has(item.slug),
  ).map((item) => ({
    ...item,
    canonicalCategory: MENU_CATEGORY_MAP[item.category] ?? "Seasonal Specials",
    isSupabaseBacked: false,
    imageKey: item.imageKey,
    dailySpecial: item.dailySpecial,
    dietary: item.dietary ?? [],
    available: true,
  }));

  return [...primary, ...supplemental];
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
