// Menu page chapters — aligned to the 4 live product categories.
// All items verified against live inventory (24 products). No invented items.

export interface MenuItem {
  name: string;
  priceRwf: number;
  category: string;
  description: string;
}

export interface MenuChapter {
  numeral: string;
  title: string;
  intro: string;
  tags: string[];
  items: MenuItem[];
}

export const menuChapters: MenuChapter[] = [
  {
    numeral: 'I',
    title: 'Cakes',
    intro: 'Celebration cakes and cupcakes baked to order in the atelier.',
    tags: ['Birthday & Celebration', 'Cupcakes'],
    items: [
      { name: 'Mickey Mouse Birthday Cake', priceRwf: 20000, category: 'Birthday & Celebration Cakes', description: 'A themed birthday cake finished by hand.' },
      { name: 'Birthday Cake', priceRwf: 15000, category: 'Birthday & Celebration Cakes', description: 'A classic birthday cake for your celebration.' },
      { name: 'Cupcake Box 6pax', priceRwf: 10000, category: 'Cupcakes', description: 'A box of six cupcakes.' },
      { name: 'Cupcake 12pax', priceRwf: 20000, category: 'Cupcakes', description: 'A box of twelve cupcakes.' },
      { name: 'Marble Cake', priceRwf: 2500, category: 'Birthday & Celebration Cakes', description: 'A marbled cake with swirls of vanilla and chocolate.' },
      { name: 'Chocolate Cake', priceRwf: 3000, category: 'Birthday & Celebration Cakes', description: 'A rich chocolate cake.' },
      { name: 'Banana Cake', priceRwf: 2000, category: 'Birthday & Celebration Cakes', description: 'A moist banana cake.' },
      { name: 'Vanilla Cake', priceRwf: 2000, category: 'Birthday & Celebration Cakes', description: 'A soft vanilla cake.' },
    ],
  },
  {
    numeral: 'II',
    title: 'Breads',
    intro: 'Daily loaves and rolls from the morning oven.',
    tags: ['White Bread', 'Whole Wheat Bread', 'Brown Bread'],
    items: [
      { name: 'White Bread Rolls Packet', priceRwf: 1200, category: 'White Bread', description: 'A packet of soft white bread rolls.' },
      { name: 'Wheat Bread Loaf', priceRwf: 1500, category: 'Whole Wheat Bread', description: 'A whole wheat loaf.' },
      { name: 'Salt Bread Loaf', priceRwf: 1000, category: 'White Bread', description: 'A salt bread loaf.' },
      { name: 'Brown Bread Loaf', priceRwf: 1500, category: 'Brown Bread', description: 'A brown bread loaf.' },
    ],
  },
  {
    numeral: 'III',
    title: 'Pastries & Treats',
    intro: 'Tarts, viennoiserie, and sweet treats from the pastry pass.',
    tags: ['Pastries & Treats', 'Croissants'],
    items: [
      { name: 'Apple Pie', priceRwf: 20000, category: 'Pastries & Treats', description: 'A classic apple pie.' },
      { name: 'Strawberry Tart', priceRwf: 25000, category: 'Pastries & Treats', description: 'A large strawberry tart.' },
      { name: 'Strawberry Tartelettes', priceRwf: 2000, category: 'Pastries & Treats', description: 'Individual strawberry tartelettes.' },
      { name: 'Chocolate Tart', priceRwf: 30000, category: 'Pastries & Treats', description: 'A rich chocolate tart.' },
      { name: 'Chocolate Tartlets', priceRwf: 2000, category: 'Pastries & Treats', description: 'Individual chocolate tartlets.' },
      { name: 'Mixed Fruit Tart', priceRwf: 20000, category: 'Pastries & Treats', description: 'A tart topped with mixed seasonal fruit.' },
      { name: 'Croissant', priceRwf: 1000, category: 'Croissants', description: 'A buttery laminated croissant.' },
      { name: 'Pain Chocolat', priceRwf: 1600, category: 'Croissants', description: 'A croissant with a chocolate filling.' },
    ],
  },
  {
    numeral: 'IV',
    title: 'Snacks & Savouries',
    intro: 'Everyday bites — donuts, muffins, and cookies.',
    tags: ['Donuts', 'Muffins', 'Cookies'],
    items: [
      { name: 'Donut', priceRwf: 1000, category: 'Donuts', description: 'A classic donut.' },
      { name: 'Ndazi Pack 7 PCs', priceRwf: 2000, category: 'Donuts', description: 'A pack of seven ndazi.' },
      { name: 'Muffin Small', priceRwf: 400, category: 'Muffins', description: 'A small muffin.' },
      { name: 'Cookies Packet', priceRwf: 5000, category: 'Cookies', description: 'A packet of cookies.' },
    ],
  },
];
