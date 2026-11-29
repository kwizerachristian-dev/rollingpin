import { photos } from "./book";

export const bakeryCategories = [
  {
    id: "bread",
    name: "Bread",
    description: "Slow-fermented loaves and daily bakery staples.",
    image: photos.brownBread.src,
  },
  {
    id: "cupcakes",
    name: "Cupcakes",
    description: "Small-format celebrations finished for sharing.",
    image: photos.chocolateCake.src,
  },
  {
    id: "pastries",
    name: "Pastries",
    description: "Layered, laminated and carefully finished pastry.",
    image: photos.viennoiserie.src,
  },
  {
    id: "celebration-cakes",
    name: "Birthday & Celebration Cakes",
    description: "Thoughtful cakes for the moments worth gathering around.",
    image: photos.opera.src,
  },
  {
    id: "wedding-cakes",
    name: "Wedding Cakes",
    description: "Elegant centrepieces designed around your day.",
    image: photos.operaPlated.src,
  },
  {
    id: "custom-cakes",
    name: "Custom Cakes",
    description: "A cake brief shaped into something distinctly yours.",
    image: photos.chocolateCake.src,
  },
  {
    id: "cookies-desserts",
    name: "Cookies & Desserts",
    description: "Pastry-shop favourites and plated dessert inspiration.",
    image: photos.mousse.src,
  },
  {
    id: "special-occasion",
    name: "Special Occasion",
    description: "Made-to-order pieces for events and gifting.",
    image: photos.pavlova.src,
  },
] as const;

/**
 * These are editorial features sourced from the existing recipe book photography.
 * They are deliberately not presented as a production catalog or as priced products.
 * Production products should come from the Supabase bakery_products table.
 */
export const bakeryHighlights = [
  {
    name: "Blackberry Opera Cake",
    category: "Celebration cakes",
    description: "A signature layered creation from Chef Eric's recipe archive.",
    image: photos.opera.src,
    href: "/recipes/blackberry-opera-cake",
  },
  {
    name: "Fresh Braided Loaves",
    category: "Bread",
    description: "A glimpse into the bakery's bread and viennoiserie work.",
    image: photos.braided.src,
    href: "/gallery",
  },
  {
    name: "Chocolate Mousse Crémeux",
    category: "Cookies & desserts",
    description: "Chocolate, salted caramel and shortbread from the Master Recipe Book.",
    image: photos.mousse.src,
    href: "/recipes/chocolate-mousse-cremeux-with-salted-caramel-and-shortbread-crumbs",
  },
  {
    name: "Pavlova & Seasonal Fruit",
    category: "Special occasions",
    description: "Light, generous dessert work for a memorable table.",
    image: photos.pavlova.src,
    href: "/gallery",
  },
] as const;

export const editorialPosts = [
  {
    title: "The craft behind a signature cake",
    category: "Bakery stories",
    excerpt: "A look at the layers, finishes and patient detail behind the Blackberry Opera Cake.",
    image: photos.operaProduction.src,
    href: "/recipes/blackberry-opera-cake",
  },
  {
    title: "Bread, time and the bakery rhythm",
    category: "Baking & pastry",
    excerpt: "Why fermentation and repetition are part of the quiet work behind a good loaf.",
    image: photos.brownBread.src,
    href: "/gallery",
  },
  {
    title: "Meet the chef behind The Rolling Pin",
    category: "Chef Eric's journal",
    excerpt:
      "Chef Eric's professional story, culinary philosophy and the work that shaped the collection.",
    image: photos.team.src,
    href: "/about",
  },
] as const;
