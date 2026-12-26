// The Rolling Pin Bakery & Atelier — Menu page data
// 4 chapters matching the 4 live product categories. Verified against live inventory.

export interface MenuItem {
  name: string;
  description: string;
  price_rwf: number;
  category: string;
}

export interface MenuChapter {
  numeral: string;
  title: string;
  tagline: string;
  subcategories: string[];
  items: MenuItem[];
}

export const menuChapters: MenuChapter[] = [
  {
    numeral: "I",
    title: "Cakes",
    tagline: "Celebration cakes, signature bakes, and cupcakes from the pastry kitchen.",
    subcategories: ["Birthday & Celebration", "Cupcakes"],
    items: [
      { name: "Mickey Mouse Birthday Cake", description: "A themed celebration cake finished by hand for birthdays.", price_rwf: 20000, category: "Birthday & Celebration Cakes" },
      { name: "Birthday Cake", description: "A classic birthday cake, freshly baked and decorated.", price_rwf: 15000, category: "Birthday & Celebration Cakes" },
      { name: "Chocolate Cake", description: "Rich chocolate sponge with chocolate finish.", price_rwf: 3000, category: "Birthday & Celebration Cakes" },
      { name: "Marble Cake", description: "Swirled vanilla and chocolate marble loaf.", price_rwf: 2500, category: "Birthday & Celebration Cakes" },
      { name: "Banana Cake", description: "Moist banana cake from the bakery kitchen.", price_rwf: 2000, category: "Birthday & Celebration Cakes" },
      { name: "Vanilla Cake", description: "Soft vanilla sponge cake.", price_rwf: 2000, category: "Birthday & Celebration Cakes" },
      { name: "Cupcake Box 6pax", description: "A box of six cupcakes for sharing.", price_rwf: 10000, category: "Cupcakes" },
      { name: "Cupcake 12pax", description: "A dozen cupcakes for gatherings.", price_rwf: 20000, category: "Cupcakes" }
    ]
  },
  {
    numeral: "II",
    title: "Breads",
    tagline: "Daily loaves and rolls from the morning oven.",
    subcategories: ["White Bread", "Whole Wheat Bread", "Brown Bread"],
    items: [
      { name: "White Bread Rolls Packet", description: "A packet of soft white rolls.", price_rwf: 1200, category: "White Bread" },
      { name: "Salt Bread Loaf", description: "A savoury salt loaf.", price_rwf: 1000, category: "White Bread" },
      { name: "Wheat Bread Loaf", description: "A whole wheat loaf.", price_rwf: 1500, category: "Whole Wheat Bread" },
      { name: "Brown Bread Loaf", description: "A wholesome brown loaf.", price_rwf: 1500, category: "Brown Bread" }
    ]
  },
  {
    numeral: "III",
    title: "Pastries & Treats",
    tagline: "Tarts, pies, and viennoiserie finished daily.",
    subcategories: ["Pastries & Treats", "Croissants"],
    items: [
      { name: "Chocolate Tart", description: "A deep chocolate tart from the pastry counter.", price_rwf: 30000, category: "Pastries & Treats" },
      { name: "Strawberry Tart", description: "A strawberry tart with fresh fruit.", price_rwf: 25000, category: "Pastries & Treats" },
      { name: "Apple Pie", description: "A classic apple pie.", price_rwf: 20000, category: "Pastries & Treats" },
      { name: "Mixed Fruit Tart", description: "A tart topped with mixed seasonal fruit.", price_rwf: 20000, category: "Pastries & Treats" },
      { name: "Strawberry Tartelettes", description: "Small strawberry tarts.", price_rwf: 2000, category: "Pastries & Treats" },
      { name: "Chocolate Tartlets", description: "Small chocolate tarts.", price_rwf: 2000, category: "Pastries & Treats" },
      { name: "Pain Chocolat", description: "Flaky chocolate-filled viennoiserie.", price_rwf: 1600, category: "Croissants" },
      { name: "Croissant", description: "A buttery classic croissant.", price_rwf: 1000, category: "Croissants" }
    ]
  },
  {
    numeral: "IV",
    title: "Snacks & Savouries",
    tagline: "Donuts, muffins, and cookies for every moment.",
    subcategories: ["Donuts", "Muffins", "Cookies"],
    items: [
      { name: "Donut", description: "A glazed donut.", price_rwf: 1000, category: "Donuts" },
      { name: "Ndazi Pack 7 PCs", description: "A pack of seven ndazi.", price_rwf: 2000, category: "Donuts" },
      { name: "Muffin Small", description: "A small soft muffin.", price_rwf: 400, category: "Muffins" },
      { name: "Cookies Packet", description: "A packet of cookies.", price_rwf: 5000, category: "Cookies" }
    ]
  }
];
