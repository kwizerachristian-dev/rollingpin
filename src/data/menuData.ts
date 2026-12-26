import type { MenuItem } from '@/types/menu';

export interface MenuChapter {
  id: string;
  numeral: string;
  title: string;
  subtitle: string;
  tags: string[];
  items: MenuItem[];
}

export const menuChapters: MenuChapter[] = [
  {
    id: 'cakes',
    numeral: 'I',
    title: 'Cakes & Celebration',
    subtitle: 'Signature celebration cakes and cupcakes, baked to order in our Kigali kitchen.',
    tags: ['Birthday', 'Celebration', 'Cupcakes'],
    items: [
      { id: 'mickey-mouse-birthday-cake', name: 'Mickey Mouse Birthday Cake', description: 'A themed celebration cake, hand-finished by our decorators.', price: 20000, category: 'Birthday & Celebration Cakes', imageKey: 'subBirthdayCake' },
      { id: 'birthday-cake', name: 'Birthday Cake', description: 'A classic birthday cake for celebrations of every size.', price: 15000, category: 'Birthday & Celebration Cakes', imageKey: 'subBirthdayCake' },
      { id: 'marble-cake', name: 'Marble Cake', description: 'Swirls of vanilla and chocolate in a tender crumb.', price: 2500, category: 'Birthday & Celebration Cakes', imageKey: 'subBirthdayCake' },
      { id: 'chocolate-cake', name: 'Chocolate Cake', description: 'Rich, moist chocolate cake for everyday celebrations.', price: 3000, category: 'Birthday & Celebration Cakes', imageKey: 'chocolateCake' },
      { id: 'banana-cake', name: 'Banana Cake', description: 'Moist banana cake, gently spiced and freshly baked.', price: 2000, category: 'Birthday & Celebration Cakes', imageKey: 'subBirthdayCake' },
      { id: 'vanilla-cake', name: 'Vanilla Cake', description: 'A light, classic vanilla cake.', price: 2000, category: 'Birthday & Celebration Cakes', imageKey: 'subBirthdayCake' },
      { id: 'cupcake-box-6pax', name: 'Cupcake Box 6pax', description: 'A half-dozen box of freshly baked cupcakes.', price: 10000, category: 'Cupcakes', imageKey: 'subCupcakes' },
      { id: 'cupcake-12pax', name: 'Cupcake 12pax', description: 'A full dozen of our cupcakes, boxed for sharing.', price: 20000, category: 'Cupcakes', imageKey: 'subCupcakes' },
    ],
  },
  {
    id: 'breads',
    numeral: 'II',
    title: 'Breads',
    subtitle: 'Daily loaves and rolls from the morning oven.',
    tags: ['White Bread', 'Whole Wheat', 'Brown Bread'],
    items: [
      { id: 'white-bread-rolls-packet', name: 'White Bread Rolls Packet', description: 'Soft white rolls, baked fresh daily.', price: 1200, category: 'White Bread', imageKey: 'subWhiteBread' },
      { id: 'wheat-bread-loaf', name: 'Wheat Bread Loaf', description: 'A wholesome whole wheat loaf.', price: 1500, category: 'Whole Wheat Bread', imageKey: 'subWholeWheatBread' },
      { id: 'salt-bread-loaf', name: 'Salt Bread Loaf', description: 'A lightly salted artisan loaf.', price: 1000, category: 'White Bread', imageKey: 'subWhiteBread' },
      { id: 'brown-bread-loaf', name: 'Brown Bread Loaf', description: 'A hearty brown loaf with a soft crumb.', price: 1500, category: 'Brown Bread', imageKey: 'brownBread' },
    ],
  },
  {
    id: 'pastries-treats',
    numeral: 'III',
    title: 'Pastries & Treats',
    subtitle: 'Tarts, pies, and viennoiserie finished by hand.',
    tags: ['Tarts', 'Pies', 'Croissants'],
    items: [
      { id: 'apple-pie', name: 'Apple Pie', description: 'Classic apple pie with a golden crust.', price: 20000, category: 'Pastries & Treats', imageKey: 'collectionPastries' },
      { id: 'strawberry-tart', name: 'Strawberry Tart', description: 'A full strawberry tart, fresh from the atelier.', price: 25000, category: 'Pastries & Treats', imageKey: 'collectionPastries' },
      { id: 'strawberry-tartelettes', name: 'Strawberry Tartelettes', description: 'Individual strawberry tartelettes.', price: 2000, category: 'Pastries & Treats', imageKey: 'collectionPastries' },
      { id: 'chocolate-tart', name: 'Chocolate Tart', description: 'A full chocolate tart with a silky ganache.', price: 30000, category: 'Pastries & Treats', imageKey: 'collectionPastries' },
      { id: 'chocolate-tartlets', name: 'Chocolate Tartlets', description: 'Individual chocolate tartlets.', price: 2000, category: 'Pastries & Treats', imageKey: 'collectionPastries' },
      { id: 'mixed-fruit-tart', name: 'Mixed Fruit Tart', description: 'A colorful tart crowned with fresh fruit.', price: 20000, category: 'Pastries & Treats', imageKey: 'collectionPastries' },
      { id: 'croissant', name: 'Croissant', description: 'Buttery, flaky croissants baked every morning.', price: 1000, category: 'Croissants', imageKey: 'subCroissants' },
      { id: 'pain-chocolat', name: 'Pain Chocolat', description: 'A chocolate-filled viennoiserie pastry.', price: 1600, category: 'Croissants', imageKey: 'subCroissants' },
    ],
  },
  {
    id: 'snacks-savouries',
    numeral: 'IV',
    title: 'Snacks & Savouries',
    subtitle: 'Donuts, muffins, and cookies for any time of day.',
    tags: ['Donuts', 'Muffins', 'Cookies'],
    items: [
      { id: 'donut', name: 'Donut', description: 'A soft, freshly glazed donut.', price: 1000, category: 'Donuts', imageKey: 'subDonuts' },
      { id: 'ndazi-pack-7-pcs', name: 'Ndazi Pack 7 PCs', description: 'A pack of seven ndazi, perfect for sharing.', price: 2000, category: 'Donuts', imageKey: 'subDonuts' },
      { id: 'muffin-small', name: 'Muffin Small', description: 'A small, freshly baked muffin.', price: 400, category: 'Muffins', imageKey: 'subMuffins' },
      { id: 'cookies-packet', name: 'Cookies Packet', description: 'A packet of our house-baked cookies.', price: 5000, category: 'Cookies', imageKey: 'subCookies' },
    ],
  },
];
