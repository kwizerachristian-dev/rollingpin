import { photos } from "@/data/book";
import { EMAIL, HOURS_DEFAULT, LOCATION_DEFAULT, PHONE, PHONE_DISPLAY, WHATSAPP_URL } from "@/lib/contact";

export type PageKey =
  | "home"
  | "shop"
  | "menu"
  | "head-chef"
  | "creations"
  | "recipes"
  | "master-book"
  | "contact";

export type SectionLayout =
  | "hero"
  | "editorial-split"
  | "grid"
  | "feature-band"
  | "banner"
  | "cards";

export interface PageSection {
  id: string;
  label: string;
  eyebrow: string;
  heading: string;
  subheading?: string | undefined;
  body: string;
  primaryCtaLabel?: string | undefined;
  primaryCtaTo?: string | undefined;
  secondaryCtaLabel?: string | undefined;
  secondaryCtaTo?: string | undefined;
  imageKey?: string | undefined;
  imageUrl?: string | undefined;
  imageAlt?: string | undefined;
  imageCaption?: string | undefined;
  imagePosition?: "center" | "top" | "bottom" | "left" | "right" | undefined;
  layout: SectionLayout;
  visible: boolean;
  order: number;
  custom?: boolean | undefined;
}

export interface BusinessConfig {
  brandName: string;
  tagline: string;
  chefName: string;
  email: string;
  phone: string;
  phoneDisplay: string;
  whatsappUrl: string;
  address: string;
  city: string;
  openingHours: Array<{ days: string; hours: string }>;
  instagramHandle: string;
  facebookUrl: string;
  footerNote: string;
  apomaHandle: string;
  paymentMethods: string[];
  navigationLabels: {
    shop: string;
    menu: string;
    headChef: string;
    creations: string;
    recipes: string;
    masterBook: string;
    contact: string;
    loginRegister: string;
  };
}

export interface MasterBookConfig {
  editionTitle: string;
  editionYear: string;
  subtitle: string;
  description: string;
  coverImageKey: string;
  coverImageUrl?: string | undefined;
  coverCaption: string;
  editions: Array<{
    id: string;
    title: string;
    year: string;
    description: string;
    status: string;
  }>;
}

export interface CustomRecipeEntry {
  id: string;
  name: string;
  category: string;
  yield: string;
  prepTime: string;
  cookTime: string;
  difficulty: "Classic" | "Intermediate" | "Master Pastry";
  ingredients: Array<{ item: string; quantity: string }>;
  steps: string[];
  chefNote?: string | undefined;
  imageKey?: string | undefined;
  imageUrl?: string | undefined;
  videoUrl?: string | undefined;
}

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  category: string;
  coverKey: string;
  coverUrl?: string | undefined;
  author: string;
  status: "draft" | "published";
  publishedAt: string;
}

export interface PromotionItem {
  id: string;
  title: string;
  subtitle: string;
  code: string;
  discountPercent: number;
  badge: string;
  placement: "homepage" | "shop" | "menu";
  active: boolean;
  bannerText: string;
}

export interface MediaAsset {
  id: string;
  name: string;
  url: string;
  caption: string;
  alt: string;
  source: "book" | "uploaded";
  createdAt: string;
}

export interface DeliveryRecord {
  id: string;
  orderId: string;
  customerName: string;
  orderType: "Bakery" | "Restaurant" | "Custom Cake";
  fulfillmentType: "delivery" | "pickup";
  scheduledDate: string;
  timeWindow: string;
  address: string;
  driverName: string;
  status: "scheduled" | "preparing" | "out_for_delivery" | "ready_for_pickup" | "delivered" | "picked_up";
  notes: string;
}

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  role: "admin" | "pastry_staff" | "kitchen_manager" | "editor";
  permissions: string[];
  active: boolean;
}

export interface SiteDocument {
  business: BusinessConfig;
  pages: Record<PageKey, PageSection[]>;
  masterBook: MasterBookConfig;
  customRecipes: CustomRecipeEntry[];
  blogPosts: BlogPost[];
  promotions: PromotionItem[];
  mediaLibrary: MediaAsset[];
  deliveries: DeliveryRecord[];
  staffMembers: StaffMember[];
  operationalSettings: {
    requireOrderConfirmationEmail: boolean;
    whatsappNotifications: boolean;
    apomaChatCashEnabled: boolean;
    autoPublishMinorText: boolean;
    maintenanceMode: boolean;
  };
}

export interface SiteCheckpoint {
  id: string;
  timestamp: string;
  actor: string;
  actorType: "admin" | "ai_agent";
  targetPage: string;
  targetSection?: string | undefined;
  description: string;
  previousState: SiteDocument;
  nextState: SiteDocument;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  actorRole: string;
  action: string;
  targetPage?: string | undefined;
  targetSection?: string | undefined;
  summary: string;
  confirmed: boolean;
}

export const PAGE_LABELS: Record<PageKey, string> = {
  home: "Home",
  shop: "Shop",
  menu: "Menu",
  "head-chef": "Head Chef",
  creations: "Creations",
  recipes: "Recipes",
  "master-book": "Master Book Gallery",
  contact: "Contact",
};

export function resolveSiteImage(imageKey?: string | null, imageUrl?: string | null): { src: string; caption: string } | undefined {
  if (imageUrl) {
    return { src: imageUrl, caption: "" };
  }
  if (!imageKey) return undefined;
  const found = Object.values(photos).find((p) => p.key === imageKey);
  return found ? { src: found.src, caption: found.caption } : undefined;
}

export function createDefaultSiteDocument(): SiteDocument {
  return {
    business: {
      brandName: "The Rolling Pin Bakery",
      tagline: "Artisan Bakery, Restaurant & Chef Eric's Culinary Atelier",
      chefName: "Head Chef Eric",
      email: EMAIL,
      phone: PHONE,
      phoneDisplay: PHONE_DISPLAY,
      whatsappUrl: WHATSAPP_URL,
      address: "Kigali Heights & Boulevard de la Révolution Atelier",
      city: LOCATION_DEFAULT,
      openingHours: HOURS_DEFAULT.map((item) => ({ ...item })),
      instagramHandle: "@therollingpin.rw",
      facebookUrl: "https://therollingpin.rw",
      footerNote: "© 2026 The Rolling Pin Bakery · Craft Bakery, Restaurant & Master Recipe Book",
      apomaHandle: "therollingpin-rw",
      paymentMethods: ["MTN Mobile Money", "Airtel Money", "Card (Visa / Mastercard)", "APOMA / ChatCash", "Pay on Pickup"],
      navigationLabels: {
        shop: "Shop",
        menu: "Menu",
        headChef: "Head Chef",
        creations: "Creations",
        recipes: "Recipes",
        masterBook: "Master Book Gallery",
        contact: "Contact",
        loginRegister: "Login / Register",
      },
    },
    pages: {
      home: [
        {
          id: "home-hero",
          label: "Hero Banner",
          eyebrow: "Artisan Bakery · Restaurant · Culinary Atelier",
          heading: "The Rolling Pin Bakery",
          subheading: "With Head Chef Eric · Kigali",
          body: "From morning viennoiserie and braided milk loaves to composed restaurant dining and Chef Eric's 2026 Master Recipe Book.",
          primaryCtaLabel: "Shop the Bakery",
          primaryCtaTo: "/shop",
          secondaryCtaLabel: "Explore Restaurant Menu",
          secondaryCtaTo: "/menu",
          imageKey: "braided",
          imageAlt: "Fresh braided loaves prepared in Chef Eric's bakery kitchen",
          imageCaption: "Fresh braided loaves from the morning bake",
          imagePosition: "center",
          layout: "hero",
          visible: true,
          order: 1,
        },
        {
          id: "home-featured-bakery",
          label: "Featured Bakery Creations",
          eyebrow: "01 · Online Bakery",
          heading: "Fresh from the morning oven",
          body: "Order artisan sourdough, braided milk loaves, laminated viennoiserie, celebration cakes, and bespoke patisserie for delivery or collection.",
          primaryCtaLabel: "Browse Bakery Shop",
          primaryCtaTo: "/shop",
          imageKey: "viennoiserie",
          imageAlt: "Artisan viennoiserie production in the bakery kitchen",
          imagePosition: "center",
          layout: "grid",
          visible: true,
          order: 2,
        },
        {
          id: "home-signature-cakes",
          label: "Signature Cakes & Pastries",
          eyebrow: "02 · Signature Creation · Nº 11",
          heading: "Blackberry Opera Cake & Plated Pastries",
          body: "Layered almond sponge, blackberry ganache, and dark chocolate glaze crafted to Chef Eric's exact Master Recipe Book proportions.",
          primaryCtaLabel: "Explore Creations",
          primaryCtaTo: "/creations",
          secondaryCtaLabel: "Order Custom Cake",
          secondaryCtaTo: "/shop",
          imageKey: "opera",
          imageAlt: "Blackberry Opera Cake signature creation",
          imagePosition: "center",
          layout: "editorial-split",
          visible: true,
          order: 3,
        },
        {
          id: "home-restaurant",
          label: "Restaurant Highlights",
          eyebrow: "03 · The Dining Room",
          heading: "From the pastry pass to the table",
          body: "Start with warm brioche breakfasts, midday plates, freshly extracted espresso, and composed desserts plated to order.",
          primaryCtaLabel: "View Full Menu & Reserve",
          primaryCtaTo: "/menu",
          imageKey: "pavlova",
          imageAlt: "Tropical Pavlova Harmony plated dessert",
          imagePosition: "center",
          layout: "editorial-split",
          visible: true,
          order: 4,
        },
        {
          id: "home-chef",
          label: "Head Chef Eric Introduction",
          eyebrow: "04 · Head Chef Eric",
          heading: "Precision, technique, and kitchen teamwork",
          body: "Head Chef Eric leads The Rolling Pin Bakery's pastry atelier and dining room—uniting classical French patisserie standards with vibrant local ingredients.",
          primaryCtaLabel: "Meet Head Chef Eric",
          primaryCtaTo: "/head-chef",
          imageKey: "team",
          imageAlt: "Chef Eric with the pastry team",
          imagePosition: "center",
          layout: "editorial-split",
          visible: true,
          order: 5,
        },
        {
          id: "home-recipes",
          label: "Featured Recipes",
          eyebrow: "05 · Culinary Archive",
          heading: "Selected formulas from the library",
          body: "Browse 44 working pastry formulas across twelve chapters—complete with baker's weights, glazes, sorbets, and plated suites.",
          primaryCtaLabel: "Search All Recipes",
          primaryCtaTo: "/recipes",
          imageKey: "mousse",
          imageAlt: "Chocolate Mousse-Crémeux with salted caramel",
          imagePosition: "center",
          layout: "grid",
          visible: true,
          order: 6,
        },
        {
          id: "home-master-book",
          label: "Master Recipe Book Preview",
          eyebrow: "06 · 2026 Edition",
          heading: "Open the Master Recipe Book",
          body: "Experience the printed edition digitally—turn chapter by chapter through original kitchen photography and professional formulas.",
          primaryCtaLabel: "Master Book Gallery",
          primaryCtaTo: "/master-book",
          secondaryCtaLabel: "Open Page Reader",
          secondaryCtaTo: "/book",
          imageKey: "chocolateCake",
          imageAlt: "Chocolate cake presentation from the Master Recipe Book",
          imagePosition: "center",
          layout: "feature-band",
          visible: true,
          order: 7,
        },
        {
          id: "home-testimonials",
          label: "Customer Testimonials",
          eyebrow: "07 · Guest Notes",
          heading: "Loved across Kigali",
          body: "From wedding centrepieces and weekend viennoiserie boxes to quiet morning coffees and plated evening desserts.",
          imageKey: "teamGlazing",
          imagePosition: "center",
          layout: "cards",
          visible: true,
          order: 8,
        },
        {
          id: "home-contact",
          label: "Contact, Location & Hours",
          eyebrow: "08 · Visit & Order",
          heading: "Visit The Rolling Pin Bakery",
          body: "Reserve a table, arrange same-day bakery collection, or plan a custom celebration cake directly with Chef Eric's team.",
          primaryCtaLabel: "Contact & Enquiries",
          primaryCtaTo: "/contact",
          imageKey: "teamwork",
          imagePosition: "center",
          layout: "feature-band",
          visible: true,
          order: 9,
        },
      ],
      shop: [
        {
          id: "shop-hero",
          label: "Shop Header",
          eyebrow: "Bakery Shop",
          heading: "Fresh from Chef Eric's kitchen.",
          body: "Artisan breads, laminated viennoiserie, celebration cakes, savoury bakes, and bespoke custom cake commissions crafted daily.",
          imageKey: "braided",
          layout: "hero",
          visible: true,
          order: 1,
        },
      ],
      menu: [
        {
          id: "menu-hero",
          label: "Restaurant Menu Header",
          eyebrow: "Restaurant & Café",
          heading: "From the bakery to the table.",
          body: "Morning breakfasts, savoury plates, bakery specials, signature plated desserts, and freshly pulled espresso—available for dine-in or takeaway.",
          imageKey: "pavlova",
          layout: "hero",
          visible: true,
          order: 1,
        },
      ],
      "head-chef": [
        {
          id: "chef-hero",
          label: "Head Chef Profile Hero",
          eyebrow: "Head Chef · The Rolling Pin Bakery",
          heading: "Chef Eric",
          body: "A professional pastry identity shaped by precise recipes, thoughtful presentation, bakery production, and kitchen teamwork.",
          imageKey: "team",
          layout: "hero",
          visible: true,
          order: 1,
        },
      ],
      creations: [
        {
          id: "creations-hero",
          label: "Creations Hero",
          eyebrow: "Signature Creations",
          heading: "The flagship work.",
          body: "Blackberry Opera Cake, Chocolate Mousse-Crémeux, and four plated entremet suites composed with precision.",
          imageKey: "opera",
          layout: "hero",
          visible: true,
          order: 1,
        },
      ],
      recipes: [
        {
          id: "recipes-hero",
          label: "Recipes Library Header",
          eyebrow: "The Recipe Library",
          heading: "Every recipe, searchable.",
          body: "Search by recipe name, ingredient, chapter, or source-stated dietary label across Chef Eric's 2026 collection.",
          imageKey: "mousse",
          layout: "hero",
          visible: true,
          order: 1,
        },
      ],
      "master-book": [
        {
          id: "book-hero",
          label: "Master Book Gallery Header",
          eyebrow: "Master Book Gallery",
          heading: "One book. A complete body of work.",
          body: "Discover the 2026 edition, its twelve chapters, original photography, and the full page-by-page reading experience.",
          imageKey: "opera",
          layout: "hero",
          visible: true,
          order: 1,
        },
      ],
      contact: [
        {
          id: "contact-hero",
          label: "Contact Page Header",
          eyebrow: "Contact & Reservations",
          heading: "Chef Eric at The Rolling Pin Bakery.",
          body: "Reach the bakery for custom cake consultations, restaurant table bookings, catering, or press enquiries.",
          imageKey: "teamGlazing",
          layout: "hero",
          visible: true,
          order: 1,
        },
      ],
    },
    masterBook: {
      editionTitle: "Chef Eric's Master Recipe Book",
      editionYear: "2026",
      subtitle: "44 Formulas · 12 Chapters · 14 Original Photographs",
      description:
        "Cookies and doughs, sauces and glazes, sorbets and ice cream, bread, cakes, tarts, signature entremets, and four plated dessert suites — preserved verbatim from Chef Eric's pastry kitchen.",
      coverImageKey: "opera",
      coverCaption: "Blackberry Opera Cake — 2026 Edition Cover",
      editions: [
        {
          id: "edition-2026",
          title: "2026 Master Recipe Book (Complete Atelier Edition)",
          year: "2026",
          description: "Full 12-chapter professional pastry and bakery production manual with 44 verified formulas.",
          status: "Published",
        },
        {
          id: "edition-entremets",
          title: "Plated Entremet Suites Compendium",
          year: "2026",
          description: "Focused service monograph covering four multi-component plated dessert suites.",
          status: "Digital Edition",
        },
      ],
    },
    customRecipes: [],
    blogPosts: [
      {
        id: "post-blackberry-opera",
        slug: "inside-the-blackberry-opera-cake",
        title: "Inside the Blackberry Opera Cake: Balancing Acidity & Ganache",
        excerpt: "How Chef Eric structures almond joconde, blackberry reduction, and dark chocolate glaze for crisp 25-piece service cuts.",
        body: "At The Rolling Pin Bakery, the Blackberry Opera Cake begins with exact sponge aeration and a vibrant blackberry syrup that cuts cleanly through dark couverture ganache. Resting the assembled layers overnight under light compression ensures razor-sharp architectural slices.",
        category: "Chef Eric Publications",
        coverKey: "operaProduction",
        author: "Chef Eric",
        status: "published",
        publishedAt: "2026-11-18T09:00:00Z",
      },
      {
        id: "post-morning-viennoiserie",
        slug: "lamination-and-morning-bake-rhythm",
        title: "Lamination & the 4:30 AM Bake Rhythm",
        excerpt: "Why butter temperature, slow proofing, and gentle steam shape every croissant and braided milk loaf.",
        body: "True viennoiserie cannot be rushed. Our pastry team laminates butter blocks at controlled bench temperatures before giving each tray a calm, humid proof so honeycomb crumb structure shines at morning service.",
        category: "Culinary Stories",
        coverKey: "viennoiserie",
        author: "The Rolling Pin Pastry Team",
        status: "published",
        publishedAt: "2026-11-24T08:00:00Z",
      },
      {
        id: "post-festive-menu-draft",
        slug: "seasonal-mango-and-passionfruit-tasting",
        title: "Seasonal Tropical Fruit Tasting Notes",
        excerpt: "Previewing upcoming seasonal tarts and sorbets crafted from Rwandan orchard harvests.",
        body: "Draft notes on balancing fresh mango purée with passionfruit acidity across our upcoming seasonal dessert menu.",
        category: "Seasonal Notes",
        coverKey: "pavlovaClose",
        author: "Chef Eric",
        status: "draft",
        publishedAt: "2026-12-01T10:00:00Z",
      },
    ],
    promotions: [
      {
        id: "promo-morning-box",
        title: "Morning Viennoiserie & Espresso Pairing",
        subtitle: "Enjoy 10% off artisan pastry boxes ordered before 10:00 AM.",
        code: "MORNING10",
        discountPercent: 10,
        badge: "Seasonal Offer",
        placement: "homepage",
        active: true,
        bannerText: "Morning Atelier · 10% off Viennoiserie Boxes with code MORNING10",
      },
      {
        id: "promo-celebration-cake",
        title: "Custom Celebration Cake Consultation",
        subtitle: "Complimentary tasting box for multi-tier wedding & milestone cakes.",
        code: "CELEBRATE",
        discountPercent: 0,
        badge: "Custom Cakes",
        placement: "shop",
        active: true,
        bannerText: "Book custom celebration cakes 48 hours ahead for Kigali delivery or pickup",
      },
    ],
    mediaLibrary: Object.values(photos).map((photo) => ({
      id: `book-${photo.key}`,
      name: photo.key,
      url: photo.src,
      caption: photo.caption,
      alt: photo.caption,
      source: "book" as const,
      createdAt: "2026-01-01T00:00:00Z",
    })),
    deliveries: [
      {
        id: "del-sample-1",
        orderId: "TRP-2026-104",
        customerName: "Aline Mukamana",
        orderType: "Bakery",
        fulfillmentType: "delivery",
        scheduledDate: "2026-12-02",
        timeWindow: "09:00 – 11:00",
        address: "Kimihurura, KG 672 St",
        driverName: "Jean-Paul",
        status: "scheduled",
        notes: "Blackberry Opera Cake + Braided Milk Loaf",
      },
      {
        id: "del-sample-2",
        orderId: "TRP-2026-105",
        customerName: "David Nshimiyimana",
        orderType: "Custom Cake",
        fulfillmentType: "pickup",
        scheduledDate: "2026-12-02",
        timeWindow: "14:00 – 15:00",
        address: "Bakery Counter Pickup",
        driverName: "Counter Team",
        status: "preparing",
        notes: "2-tier Chocolate Celebration Cake, gold ribbon finish",
      },
    ],
    staffMembers: [
      {
        id: "staff-eric",
        name: "Chef Eric",
        email: EMAIL,
        role: "admin",
        permissions: ["orders", "deliveries", "inventory", "blog", "promotions", "site_editor", "ai_agent", "settings"],
        active: true,
      },
      {
        id: "staff-pastry",
        name: "Pastry Lead",
        email: "pastry@therollingpin.rw",
        role: "pastry_staff",
        permissions: ["orders", "inventory", "deliveries"],
        active: true,
      },
    ],
    operationalSettings: {
      requireOrderConfirmationEmail: true,
      whatsappNotifications: true,
      apomaChatCashEnabled: true,
      autoPublishMinorText: false,
      maintenanceMode: false,
    },
  };
}

export function cloneSiteDocument(doc: SiteDocument): SiteDocument {
  return JSON.parse(JSON.stringify(doc)) as SiteDocument;
}
