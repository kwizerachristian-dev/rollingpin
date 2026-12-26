// Menu page chapter data — The Rolling Pin Bakery & Atelier
// Rebuilt to match the 4 live product categories and verified inventory only.
// Chapter 5 "Atelier Café & Morning Plates" removed — items were not in inventory.

export interface MenuItem {
  name: string;
  priceRwf: number;
  description: string;
  category: string;
}

export interface MenuChapter {
  numeral: string;
  title: string;
  tagline: string;
  items: MenuItem[];
}

export const menuChapters: MenuChapter[] = [
  {
    numeral: "I",
    title: "Cakes",
    tagline: "Celebration cakes and everyday cake classics, baked fresh in our kitchen.",
    items: [
      { name: "Mickey Mouse Birthday Cake", priceRwf: 20000, description: "A themed celebration cake finished by our decorators.", category: "Birthday & Celebration Cakes" },
      { name: "Birthday Cake", priceRwf: 15000, description: "A classic birthday cake for your celebration.", category: "Birthday & Celebration Cakes" },
      { name: "Cupcake 12pax", priceRwf: 20000, description: "A dozen cupcakes, ideal for parties and gatherings.", category: "Cupcakes" },
      { name: "Cupcake Box 6pax", priceRwf: 10000, description: "Six fresh cupcakes in a presentation box.", category: "Cupcakes" },
      { name: "Chocolate Cake", priceRwf: 3000, description: "Rich chocolate cake, moist and decadent.", category: "Birthday & Celebration Cakes" },
      { name: "Marble Cake", priceRwf: 2500, description: "Swirled vanilla and chocolate marble cake.", category: "Birthday & Celebration Cakes" },
      { name: "Banana Cake", priceRwf: 2000, description: "Soft, naturally sweet banana cake.", category: "Birthday & Celebration Cakes" },
      { name: "Vanilla Cake", priceRwf: 2000, description: "Light and fragrant classic vanilla cake.", category: "Birthday & Celebration Cakes" }
    ]
  },
  {
    numeral: "II",
    title: "Breads",
    tagline: "Daily-baked loaves and rolls from the morning oven.",
    items: [
      { name: "Wheat Bread Loaf", priceRwf: 1500, description: "A wholesome whole wheat loaf.", category: "Whole Wheat Bread" },
      { name: "Brown Bread Loaf", priceRwf: 1500, description: "A soft, hearty brown bread loaf.", category: "Brown Bread" },
      { name: "White Bread Rolls Packet", priceRwf: 1200, description: "Fresh white bread rolls, ready to serve.", category: "White Bread" },
      { name: "Salt Bread Loaf", priceRwf: 1000, description: "A classic salt bread loaf from the bakery.", category: "White Bread" }
    ]
  },
  {
    numeral: "III",
    title: "Pastries & Treats",
    tagline: "Tarts, viennoiserie, and sweet treats from the pastry counter.",
    items: [
      { name: "Chocolate Tart", priceRwf: 30000, description: "An indulgent full chocolate tart.", category: "Pastries & Treats" },
      { name: "Strawberry Tart", priceRwf: 25000, description: "A fresh strawberry tart, elegant and fruity.", category: "Pastries & Treats" },
      { name: "Apple Pie", priceRwf: 20000, description: "A classic apple pie, warm and comforting.", category: "Pastries & Treats" },
      { name: "Mixed Fruit Tart", priceRwf: 20000, description: "A colorful tart topped with seasonal fruit.", category: "Pastries & Treats" },
      { name: "Strawberry Tartelettes", priceRwf: 2000, description: "Individual strawberry tartelettes.", category: "Pastries & Treats" },
      { name: "Chocolate Tartlets", priceRwf: 2000, description: "Individual chocolate tartlets.", category: "Pastries & Treats" },
      { name: "Pain Chocolat", priceRwf: 1600, description: "Flaky pain au chocolat with a chocolate center.", category: "Croissants" },
      { name: "Croissant", priceRwf: 1000, description: "Buttery, flaky classic croissant.", category: "Croissants" }
    ]
  },
  {
    numeral: "IV",
    title: "Snacks & Savouries",
    tagline: "Everyday bites — donuts, muffins, and cookies.",
    items: [
      { name: "Cookies Packet", priceRwf: 5000, description: "A packet of freshly baked cookies.", category: "Cookies" },
      { name: "Ndazi Pack 7 PCs", priceRwf: 2000, description: "Seven pieces of ndazi in one pack.", category: "Donuts" },
      { name: "Donut", priceRwf: 1000, description: "A soft, freshly glazed donut.", category: "Donuts" },
      { name: "Muffin Small", priceRwf: 400, description: "A small freshly baked muffin.", category: "Muffins" }
    ]
  }
];
