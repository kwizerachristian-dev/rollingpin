import { bakeryPhotos } from "@/assets/bakery";
import { photos } from "@/data/book";
import {
  EMAIL,
  HOURS_DEFAULT,
  MAPS_URL_DEFAULT,
  PHONE,
  PHONE_DISPLAY,
  PICKUP_ADDRESS,
  PICKUP_LANDMARK,
  WHATSAPP_PHONE,
  WHATSAPP_URL,
} from "@/lib/contact";
import {
  DEFAULT_COPILOT_MODEL,
  DEFAULT_COPILOT_PERSONA,
  DEFAULT_SALES_MODEL,
  DEFAULT_SALES_PERSONA,
} from "@/lib/ai-models";
import {
  KIGALI_DELIVERY_DESTINATIONS,
  type KigaliDeliveryDestination,
} from "@/lib/kigali-delivery";

export type PageKey =
  | "home"
  | "about"
  | "collections"
  | "shop"
  | "menu"
  | "custom-cake"
  | "head-chef"
  | "creations"
  | "recipes"
  | "master-book"
  | "blog"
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
  whatsappPhone: string;
  whatsappUrl: string;
  address: string;
  pickupLandmark: string;
  city: string;
  openingHours: Array<{ days: string; hours: string }>;
  instagramHandle: string;
  facebookUrl: string;
  twitterUrl: string;
  tiktokUrl?: string | undefined;
  googleMapsUrl?: string | undefined;
  deliveryFeeRwf?: number | undefined;
  footerNote: string;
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

export interface AdminCustomSectionConfig {
  id: string;
  title: string;
  description: string;
  targetModule: string;
  badge?: string | undefined;
  items: Array<{ label: string; value: string; note?: string | undefined }>;
  visible: boolean;
}

export interface AdminPanelConfig {
  suiteTitle: string;
  announcementBanner?: string | undefined;
  hiddenModules: string[];
  moduleLabels: Record<string, string>;
  customSections: AdminCustomSectionConfig[];
}

export interface PagePublicationState {
  visible: boolean;
  published: boolean;
  updatedAt?: string | undefined;
}

export interface SitePageCatalogEntry {
  key: string;
  label: string;
  route: string;
  editorKey?: PageKey | undefined;
  description: string;
}

export interface BespokeSizeOption {
  id: string;
  label: string;
  guests: string;
  priceRwf: number;
  maxMultiplier: number;
  description: string;
  imageKey?: string | undefined;
  imageUrl?: string | undefined;
}

export interface BespokeOccasionConfig {
  id: string;
  name: string;
  tagline: string;
  description: string;
  imageKey?: string | undefined;
  imageUrl?: string | undefined;
  isWeddingStyle?: boolean | undefined;
  sizes: BespokeSizeOption[];
}

export interface BespokeSpongeOption {
  id: string;
  name: string;
  description: string;
  priceDeltaRwf: number;
  imageKey?: string | undefined;
  imageUrl?: string | undefined;
  occasionIds?: string[] | undefined;
}

export interface BespokeCakeConfig {
  occasions: BespokeOccasionConfig[];
  sponges: BespokeSpongeOption[];
  detailsPreviewImageKey?: string | undefined;
  detailsPreviewImageUrl?: string | undefined;
  schedulePreviewImageKey?: string | undefined;
  schedulePreviewImageUrl?: string | undefined;
  deliveryDestinations: KigaliDeliveryDestination[];
}

export const SITE_PAGE_CATALOG: SitePageCatalogEntry[] = [
  { key: "home", label: "Home", route: "/", editorKey: "home", description: "Main landing page & showcase" },
  { key: "about", label: "About / Our Story", route: "/about", editorKey: "about", description: "Brand story, philosophy & leadership" },
  { key: "collections", label: "Collections", route: "/collections", editorKey: "collections", description: "Cakes, Breads, Pastries & Savouries" },
  { key: "shop", label: "Bakery Shop", route: "/shop", editorKey: "shop", description: "E-commerce storefront catalogue" },
  { key: "bespoke", label: "Bespoke Cake Studio", route: "/bespoke", editorKey: "custom-cake", description: "Interactive 5-step custom cake builder" },
  { key: "atelier", label: "The Atelier", route: "/atelier", editorKey: "head-chef", description: "Chef Eric story, journal, book & contact" },
  { key: "menu", label: "Complete Menu", route: "/menu", editorKey: "menu", description: "Digital editorial & printable menu" },
  { key: "custom-cake", label: "Custom Cakes", route: "/custom-cake", editorKey: "custom-cake", description: "Bespoke celebration cake request" },
  { key: "head-chef", label: "Head Chef Eric", route: "/head-chef", editorKey: "head-chef", description: "Chef Eric culinary profile" },
  { key: "creations", label: "Creations", route: "/creations", editorKey: "creations", description: "Signature entremets & plated suites" },
  { key: "recipes", label: "Recipes Library", route: "/recipes", editorKey: "recipes", description: "Searchable 44-recipe culinary archive" },
  { key: "master-book", label: "Master Book Gallery", route: "/master-book", editorKey: "master-book", description: "2026 Master Recipe Book overview" },
  { key: "book", label: "Book Reader", route: "/book", description: "Interactive page-by-page book reader" },
  { key: "gallery", label: "Photo Gallery", route: "/gallery", description: "Curated culinary photography archive" },
  { key: "blog", label: "Blog & Journal", route: "/blog", editorKey: "blog", description: "News, recipes & kitchen stories" },
  { key: "contact", label: "Contact", route: "/contact", editorKey: "contact", description: "Location, hours & enquiry form" },
  { key: "cart", label: "Shopping Bag", route: "/cart", description: "Customer shopping bag" },
];

export interface AiCapabilityPermissions {
  cmsPages: boolean;
  databaseCrud: boolean;
  mediaStorage: boolean;
  adminPanelStructure: boolean;
  githubMainCommits: boolean;
  documentProcessing: boolean;
}

export interface AiSettingsConfig {
  copilotEnabled: boolean;
  salesAssistantEnabled: boolean;
  copilotModel: string;
  salesModel: string;
  copilotPersona: string;
  salesPersona: string;
  autonomousMode: boolean;
  turboMode: boolean;
  staffCanUseCopilot: boolean;
  tokenBudget: number;
  permissions: AiCapabilityPermissions;
}

export interface SubcategoryDetail {
  id: string;
  categorySlug: string;
  name: string;
  description: string;
  startingPriceRwf: number;
  imageKey?: string | undefined;
  imageUrl?: string | undefined;
  visible: boolean;
}

export interface SiteDocument {
  business: BusinessConfig;
  pages: Record<PageKey, PageSection[]>;
  pageStates?: Record<string, PagePublicationState> | undefined;
  adminPanelConfig?: AdminPanelConfig | undefined;
  bespokeConfig?: BespokeCakeConfig | undefined;
  aiSettings?: AiSettingsConfig | undefined;
  categorySubcategories?: Record<string, SubcategoryDetail[]> | undefined;
  masterBook: MasterBookConfig;
  customRecipes: CustomRecipeEntry[];
  blogPosts: BlogPost[];
  promotions: PromotionItem[];
  mediaLibrary: MediaAsset[];
  hiddenMediaUrls?: string[] | undefined;
  deliveries: DeliveryRecord[];
  staffMembers: StaffMember[];
  translationOverrides?: Record<string, Record<string, string>> | undefined;
  operationalSettings: {
    requireOrderConfirmationEmail: boolean;
    whatsappNotifications: boolean;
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
  about: "Our Story",
  collections: "Collections",
  shop: "Shop",
  menu: "Menu",
  "custom-cake": "Custom Cakes",
  "head-chef": "Head Chef",
  creations: "Creations",
  recipes: "Recipes",
  "master-book": "Master Book Gallery",
  blog: "Blog & Journal",
  contact: "Contact",
};

export function resolveSiteImage(imageKey?: string | null, imageUrl?: string | null): { src: string; caption: string } | undefined {
  if (imageUrl) {
    return { src: imageUrl, caption: "" };
  }
  if (!imageKey) return undefined;
  const fromBakery = Object.values(bakeryPhotos).find((p) => p.key === imageKey);
  if (fromBakery) return { src: fromBakery.src, caption: fromBakery.caption };
  const found = Object.values(photos).find((p) => p.key === imageKey);
  return found ? { src: found.src, caption: found.caption } : undefined;
}

export function createDefaultSiteDocument(): SiteDocument {
  return {
    business: {
      brandName: "The Rolling Pin Bakery",
      tagline: "Freshly Made Artisan Breads, Cakes & Pastries — Open 24/7 Online in Kigali",
      chefName: "Head Chef Eric",
      email: EMAIL,
      phone: PHONE,
      phoneDisplay: PHONE_DISPLAY,
      whatsappPhone: WHATSAPP_PHONE,
      whatsappUrl: WHATSAPP_URL,
      address: PICKUP_ADDRESS,
      pickupLandmark: PICKUP_LANDMARK,
      city: "Kigali, Rwanda",
      openingHours: HOURS_DEFAULT.map((item) => ({ ...item })),
      instagramHandle: "@therollingpin.rw",
      facebookUrl: "https://facebook.com/therollingpinrw",
      twitterUrl: "https://x.com/therollingpinrw",
      tiktokUrl: "https://tiktok.com/@therollingpinrw",
      googleMapsUrl: MAPS_URL_DEFAULT,
      deliveryFeeRwf: 2500,
      footerNote: "© 2026 The Rolling Pin Bakery · 785 KK 785 St, At École Les Poussins, Gikondo",
      paymentMethods: ["MoMo Pay", "MTN Mobile Money", "Airtel Money", "Bank Transfer", "Pay on Pickup"],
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
          eyebrow: "Contact & Customer Care",
          heading: "Write to The Rolling Pin Bakery.",
          body: "Reach our bakery concierge for custom cake consultations, catering, wholesale orders, or feedback.",
          imageKey: "teamGlazing",
          layout: "hero",
          visible: true,
          order: 1,
        },
      ],
      about: [
        {
          id: "about-hero",
          label: "About Hero Banner",
          eyebrow: "Our Story",
          heading: "The Art of Fine Baking in Kigali.",
          body: "The Rolling Pin Bakery is Kigali’s home for artisan breads, laminated croissants, bespoke wedding and celebration cakes, and timeless pastries baked fresh every day.",
          imageKey: "heroAssortment",
          imageAlt: "The Rolling Pin Bakery assortment",
          layout: "hero",
          visible: true,
          order: 1,
        },
        {
          id: "about-story",
          label: "Our Story & Craft",
          eyebrow: "01 · Our Story",
          heading: "Born from Early Mornings & Honest Craft",
          body: "Founded with a clear conviction—that Kigali deserves an artisan bakery matching international patisserie standards—The Rolling Pin Bakery blends classical French dough fermentation and chocolate work with warmth, hospitality, and community spirit.",
          imageKey: "braided",
          imageAlt: "Hand-braided milk loaves baked fresh daily",
          layout: "editorial-split",
          visible: true,
          order: 2,
        },
        {
          id: "about-quality",
          label: "Commitment to Quality",
          eyebrow: "Ingredients",
          heading: "Our Commitment to Quality",
          body: "We work strictly with selected stone-milled flours, cultured butter, real vanilla, fresh orchard fruits, and Belgian chocolate couverture—avoiding shortcuts and artificial improvers across every product line.",
          imageKey: "collectionBreads",
          imageAlt: "Artisan breads and sourdough loaves",
          layout: "cards",
          visible: true,
          order: 3,
        },
        {
          id: "about-craft",
          label: "Baking Craftsmanship",
          eyebrow: "Technique",
          heading: "Our Baking Craftsmanship",
          body: "From 24-hour cold-fermented sourdough and precision multi-layer butter lamination to mirror chocolate glazes and piped wedding tiers, every technique follows strict pastry-kitchen discipline.",
          imageKey: "operaProduction",
          imageAlt: "Signature layered pastry craftsmanship",
          layout: "cards",
          visible: true,
          order: 4,
        },
        {
          id: "about-founder",
          label: "Founder & Head Chef",
          eyebrow: "Founder & Head Chef",
          heading: "Chef Eric Murangwa & Craft Leadership",
          body: "Trained in classical French patisserie and plated gastronomy, Head Chef Eric guides recipe development, apprentice mentorship, and custom celebration design across The Rolling Pin Bakery.",
          imageKey: "team",
          imageAlt: "Founder Chef Eric with bakery pastry leadership",
          layout: "editorial-split",
          visible: true,
          order: 5,
        },
        {
          id: "about-team",
          label: "Our Bakery Team",
          eyebrow: "Our People",
          heading: "Our Team",
          body: "Behind every box of morning croissants, glazed donut, meat pie, or wedding cake stands a dedicated brigade of bakers, decorators, packers, and couriers working seamlessly together.",
          imageKey: "teamwork",
          imageAlt: "The Rolling Pin Bakery culinary and pastry team",
          layout: "editorial-split",
          visible: true,
          order: 6,
        },
      ],
      collections: [
        {
          id: "collections-hero",
          label: "Collections Showcase Header",
          eyebrow: "Four Signature Collections",
          heading: "Cakes, Breads, Pastries & Savouries.",
          body: "Every handcrafted collection baked daily at 785 KK 785 St, Gikondo with French lamination and East African warmth.",
          imageKey: "opera",
          layout: "hero",
          visible: true,
          order: 1,
        },
      ],
      "custom-cake": [
        {
          id: "custom-cake-hero",
          label: "Custom Cake Commissions Header",
          eyebrow: "Bespoke Celebration Cakes",
          heading: "Made for your special moments.",
          body: "Birthday cakes, multi-tier weddings, and bespoke corporate centrepieces tailored to your flavours, inscription, and celebration date.",
          imageKey: "celebration",
          layout: "hero",
          visible: true,
          order: 1,
        },
      ],
      blog: [
        {
          id: "blog-hero",
          label: "Culinary Journal & Stories Header",
          eyebrow: "Chef Eric's Journal",
          heading: "Notes from the Pastry Kitchen.",
          body: "Seasonal releases, sourdough notes, dessert architecture, and behind-the-scenes stories from The Rolling Pin Bakery.",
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
        title: "Inside the Blackberry Opera Cake: Precision Layers & Glaze",
        excerpt: "How our patisserie balances almond joconde sponge, blackberry reduction, and dark couverture ganache.",
        body: "At The Rolling Pin Bakery, every signature celebration cake begins with exact sponge aeration, bright fruit acidity, and tempered dark chocolate glaze.\n\nResting the assembled opera layers overnight under balanced weight yields clean architectural cuts for weddings, anniversaries, and executive receptions.\n\nPair with espresso or fresh orchard berries for an unforgettable centerpiece.",
        category: "Cakes & Celebrations",
        coverKey: "subBirthdayCake",
        author: "Chef Eric Murangwa",
        status: "published",
        publishedAt: "2026-11-18T09:00:00Z",
      },
      {
        id: "post-morning-viennoiserie",
        slug: "lamination-and-morning-bake-rhythm",
        title: "Cultured Butter Lamination & Our 4:30 AM Bake Rhythm",
        excerpt: "Why temperature control, patient proofing, and stone-hearth steam define our croissants and artisan loaves.",
        body: "True viennoiserie cannot be rushed. Before dawn, our bakers fold chilled butter sheets into cold-fermented dough so every croissant bakes into dozens of crisp honeycombed layers.\n\nAlongside our viennoiserie racks, white milk loaves, multiseed brown bread, and whole-wheat boules enter the deck oven so customers wake up to warm crusts across Kigali.",
        category: "Bread & Pastry",
        coverKey: "collectionBreads",
        author: "The Rolling Pin Bakery Team",
        status: "published",
        publishedAt: "2026-11-24T08:00:00Z",
      },
      {
        id: "post-vanilla-sable-guide",
        slug: "perfecting-crisp-butter-sables-and-cupcakes",
        title: "Five Baking Tips for Melt-in-the-Mouth Sablés & Cupcakes",
        excerpt: "Temperature, flour sifting, and creaming ratios from our pastry kitchen for home and studio bakers.",
        body: "Great biscuits and cupcakes depend on patient creaming rather than over-mixing. Keep salted cultured butter pliable at cool room temperature, sift dry ingredients twice, and chill your sablé dough before rolling.\n\nLook for golden edges—never overbake—to preserve a tender crumb with delicate vanilla aroma.",
        category: "Baking Tips",
        coverKey: "collectionPastries",
        author: "Chef Eric Murangwa",
        status: "published",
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
        title: "Order Your Favourite Cakes with Ease",
        subtitle: "Freshly made celebration cakes crafted with care and delivered across Kigali.",
        code: "CELEBRATE",
        discountPercent: 0,
        badge: "Custom Cakes",
        placement: "shop",
        active: true,
        bannerText: "Order your favourite celebration cakes with ease — fast & reliable delivery in Kigali",
      },
    ],
    mediaLibrary: [
      ...Object.values(bakeryPhotos).map((photo) => ({
        id: `bakery-${photo.key}`,
        name: photo.key,
        url: photo.src,
        caption: photo.caption,
        alt: photo.caption,
        source: "book" as const,
        createdAt: "2026-01-01T00:00:00Z",
      })),
      ...Object.values(photos).map((photo) => ({
        id: `book-${photo.key}`,
        name: photo.key,
        url: photo.src,
        caption: photo.caption,
        alt: photo.caption,
        source: "book" as const,
        createdAt: "2026-01-01T00:00:00Z",
      })),
    ],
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
    pageStates: Object.fromEntries(
      SITE_PAGE_CATALOG.map((p) => [
        p.key,
        {
          visible: p.key !== "about",
          published: p.key !== "about",
        },
      ]),
    ),
    adminPanelConfig: {
      suiteTitle: "Admin Suite",
      announcementBanner: "",
      hiddenModules: [],
      moduleLabels: {},
      customSections: [],
    },
    bespokeConfig: createDefaultBespokeConfig(),
    aiSettings: createDefaultAiSettings(),
    operationalSettings: {
      requireOrderConfirmationEmail: true,
      whatsappNotifications: true,
      autoPublishMinorText: false,
      maintenanceMode: false,
    },
  };
}

export function createDefaultBespokeConfig(): BespokeCakeConfig {
  return {
    occasions: [
      {
        id: "wedding",
        name: "Wedding",
        tagline: "Tiered buttercream, champagne gold leaf & custom venue transport",
        description:
          "Sculpted multi-tier wedding centrepieces finished by Chef Eric with tasting consultations and personalised Kigali venue setup.",
        imageKey: "subWeddingCake",
        isWeddingStyle: true,
        sizes: [
          {
            id: "wed-2tier",
            label: "Two-Tier Classic",
            guests: "40–60 guests",
            priceRwf: 120000,
            maxMultiplier: 1.4,
            description: "Elegant 6\" + 10\" stacked tiers with silk buttercream & floral accents.",
            imageKey: "subWeddingCake",
          },
          {
            id: "wed-3tier",
            label: "Three-Tier Signature",
            guests: "80–120 guests",
            priceRwf: 220000,
            maxMultiplier: 1.45,
            description: "Showstopping 6\" + 8\" + 12\" tiered centerpiece with custom colour palette & gold leaf.",
            imageKey: "collectionCakes",
          },
          {
            id: "wed-4tier",
            label: "Four-Tier Grand Couture",
            guests: "150–220 guests",
            priceRwf: 360000,
            maxMultiplier: 1.5,
            description: "Bespoke architectural tiering, sugar florals & dedicated transport briefing.",
            imageKey: "subWeddingCake",
          },
          {
            id: "wed-dessert-table",
            label: "Wedding Cake + Dessert Suite",
            guests: "100+ guests",
            priceRwf: 290000,
            maxMultiplier: 1.5,
            description: "Two-tier cutting cake paired with opera squares, tartlets & cupcakes.",
            imageKey: "operaPlated",
          },
        ],
      },
      {
        id: "birthday",
        name: "Birthday",
        tagline: "Celebration sponges, custom piping & joyful inscriptions",
        description:
          "Freshly baked birthday cakes crafted for kids, milestones, and intimate family tables — ready in 24–48 hours.",
        imageKey: "subBirthdayCake",
        isWeddingStyle: false,
        sizes: [
          {
            id: "bday-6",
            label: '6" Classic',
            guests: "8–10 guests",
            priceRwf: 15000,
            maxMultiplier: 1.35,
            description: "Ideal for intimate family birthdays with custom inscription plaque.",
            imageKey: "subBirthdayCake",
          },
          {
            id: "bday-10",
            label: '10" Celebration',
            guests: "16–20 guests",
            priceRwf: 20000,
            maxMultiplier: 1.35,
            description: "Our most popular birthday size with layered ganache & berry finishing.",
            imageKey: "subCustomCake",
          },
          {
            id: "bday-12",
            label: '12" Grand Party',
            guests: "25–30 guests",
            priceRwf: 25000,
            maxMultiplier: 1.4,
            description: "Generous party centerpiece with custom theme piping and topper space.",
            imageKey: "collectionCakes",
          },
          {
            id: "bday-2tier",
            label: "Two-Tier Milestone",
            guests: "35–50 guests",
            priceRwf: 65000,
            maxMultiplier: 1.45,
            description: "Double-tier sculpted birthday statement for 18th, 21st, 30th, or 50th milestones.",
            imageKey: "subWeddingCake",
          },
        ],
      },
      {
        id: "corporate",
        name: "Corporate",
        tagline: "Branded finishes, sheet cakes & office dessert boxes",
        description:
          "Clean, presentation-ready celebration cakes and pastry assortments tailored for product launches, conferences & executive milestones.",
        imageKey: "opera",
        isWeddingStyle: false,
        sizes: [
          {
            id: "corp-half-sheet",
            label: "Half-Sheet Executive",
            guests: "25–35 guests",
            priceRwf: 45000,
            maxMultiplier: 1.35,
            description: "Sharp rectangular slab finished with dark couverture glaze and logo plaque.",
            imageKey: "operaPlated",
          },
          {
            id: "corp-full-sheet",
            label: "Full-Sheet Conference",
            guests: "50–70 guests",
            priceRwf: 85000,
            maxMultiplier: 1.4,
            description: "Easy-slice event centerpiece ideal for town halls, launches & team celebrations.",
            imageKey: "opera",
          },
          {
            id: "corp-pastry-bundle",
            label: "Cake + 24 Cupcake Box",
            guests: "40+ guests",
            priceRwf: 70000,
            maxMultiplier: 1.35,
            description: "10\" branded cake accompanied by 24 individually boxed vanilla/chocolate cupcakes.",
            imageKey: "subCupcakes",
          },
          {
            id: "corp-multi",
            label: "Multi-Tier Gala Edition",
            guests: "80–120 guests",
            priceRwf: 165000,
            maxMultiplier: 1.45,
            description: "Refined multi-tier corporate showcase crafted for awards dinners & openings.",
            imageKey: "chocolateCake",
          },
        ],
      },
      {
        id: "anniversary",
        name: "Anniversary",
        tagline: "Romantic Blackberry Opera, couverture & intimate entremets",
        description:
          "Artisanal anniversary desserts designed around fine dark chocolate, roasted espresso, orchard berries, and gold-leaf elegance.",
        imageKey: "mousse",
        isWeddingStyle: false,
        sizes: [
          {
            id: "ann-petite",
            label: '6" Intimate Duo',
            guests: "4–8 guests",
            priceRwf: 18000,
            maxMultiplier: 1.35,
            description: "Refined dinner centerpiece glazed in 70% dark couverture or rose buttercream.",
            imageKey: "mousse",
          },
          {
            id: "ann-8",
            label: '8" Classic Romance',
            guests: "10–14 guests",
            priceRwf: 28000,
            maxMultiplier: 1.35,
            description: "Balanced height with fresh berries, chocolate curls & custom monogram.",
            imageKey: "opera",
          },
          {
            id: "ann-10",
            label: '10" Family Toast',
            guests: "18–24 guests",
            priceRwf: 38000,
            maxMultiplier: 1.4,
            description: "Generous anniversary layer cake ideal for silver or golden jubilee dinners.",
            imageKey: "subBirthdayCake",
          },
          {
            id: "ann-2tier",
            label: "Two-Tier Jubilee",
            guests: "35–50 guests",
            priceRwf: 95000,
            maxMultiplier: 1.45,
            description: "Refined two-tier design echoing your original wedding celebration style.",
            imageKey: "subWeddingCake",
          },
        ],
      },
    ],
    sponges: [
      {
        id: "joconde-couverture",
        name: "Almond Joconde & 70% Couverture",
        description: "Signature Blackberry Opera profile: espresso-soaked almond sponge, berry reduction & mirror glaze.",
        priceDeltaRwf: 0,
        imageKey: "opera",
      },
      {
        id: "dark-choc-espresso",
        name: "Dark Belgian Chocolate & Espresso",
        description: "Rich moist cocoa layers whipped with silky Rwandan espresso dark chocolate ganache.",
        priceDeltaRwf: 3000,
        imageKey: "chocolateCake",
      },
      {
        id: "vanilla-strawberry",
        name: "Madagascar Vanilla & Strawberry Compote",
        description: "Feather-light vanilla sponge layered with orchard strawberry compote and cultured cream.",
        priceDeltaRwf: 0,
        imageKey: "subBirthdayCake",
      },
      {
        id: "lemon-white-choc",
        name: "Lemon Velvet & White Chocolate",
        description: "Bright citrus-zested crumb balanced with velvety white chocolate ganache and crisp pearls.",
        priceDeltaRwf: 2500,
        imageKey: "subWeddingCake",
      },
      {
        id: "salted-caramel-mousse",
        name: "Salted Caramel & Shortbread Mousse",
        description: "Whipped chocolate mousse-crémeux with warm caramel ribbon and toasted shortbread crunch.",
        priceDeltaRwf: 4000,
        imageKey: "mousse",
      },
      {
        id: "classic-marble-praline",
        name: "Classic Marble & Praline Cream",
        description: "Swirled vanilla-cocoa sponge paired with lightly roasted hazelnut praline buttercream.",
        priceDeltaRwf: 1500,
        imageKey: "subCustomCake",
      },
    ],
    detailsPreviewImageKey: "subCustomCake",
    schedulePreviewImageKey: "team",
    deliveryDestinations: KIGALI_DELIVERY_DESTINATIONS,
  };
}

export function createDefaultAiSettings(): AiSettingsConfig {
  return {
    copilotEnabled: true,
    salesAssistantEnabled: true,
    copilotModel: DEFAULT_COPILOT_MODEL,
    salesModel: DEFAULT_SALES_MODEL,
    copilotPersona: DEFAULT_COPILOT_PERSONA,
    salesPersona: DEFAULT_SALES_PERSONA,
    autonomousMode: false,
    turboMode: false,
    staffCanUseCopilot: false,
    tokenBudget: 1_000_000,
    permissions: {
      cmsPages: true,
      databaseCrud: true,
      mediaStorage: true,
      adminPanelStructure: true,
      githubMainCommits: true,
      documentProcessing: true,
    },
  };
}

export function isSitePagePublic(doc: SiteDocument, keyOrRoute: string): boolean {
  const clean = keyOrRoute.replace(/^\/+/, "").split("/")[0]?.split("?")[0] || "home";
  const key = clean === "" ? "home" : clean;
  const st = doc.pageStates?.[key];
  if (!st) {
    return key !== "about";
  }
  return Boolean(st.visible && st.published);
}

export function cloneSiteDocument(doc: SiteDocument): SiteDocument {
  return JSON.parse(JSON.stringify(doc)) as SiteDocument;
}

export function mergeSiteDocumentWithDefaults(partial?: Partial<SiteDocument> | null): SiteDocument {
  const base = createDefaultSiteDocument();
  if (!partial) return base;

  const mergedBiz = { ...base.business, ...(partial.business ?? {}) };
  const rawAddr = String(mergedBiz.address ?? "");
  const isLegacyAddr =
    !rawAddr.trim() ||
    /kigali heights|boulevard de la r|blvd|avenue de l['’]école/i.test(rawAddr);
  if (isLegacyAddr) {
    mergedBiz.address = base.business.address;
    mergedBiz.pickupLandmark = base.business.pickupLandmark;
    mergedBiz.googleMapsUrl = base.business.googleMapsUrl;
  }

  const rawLandmark = String(mergedBiz.pickupLandmark ?? "");
  if (/kigali heights|boulevard|avenue de l['’]école/i.test(rawLandmark) || !rawLandmark.trim()) {
    mergedBiz.pickupLandmark = base.business.pickupLandmark;
  }

  if (Array.isArray(mergedBiz.paymentMethods)) {
    const cleanedMethods = mergedBiz.paymentMethods.filter((m) => !/apoma|chatcash/i.test(m));
    mergedBiz.paymentMethods = cleanedMethods.length > 0 ? cleanedMethods : base.business.paymentMethods;
  }
  mergedBiz.whatsappPhone = mergedBiz.whatsappPhone || base.business.whatsappPhone;
  if (!mergedBiz.whatsappUrl || mergedBiz.whatsappUrl.includes("250787333729")) {
    mergedBiz.whatsappUrl = base.business.whatsappUrl;
  }

  return {
    ...base,
    ...partial,
    business: mergedBiz,
    pages: { ...base.pages, ...(partial.pages ?? {}) },
    pageStates: { ...(base.pageStates ?? {}), ...(partial.pageStates ?? {}) },
    adminPanelConfig: {
      suiteTitle: partial.adminPanelConfig?.suiteTitle || base.adminPanelConfig?.suiteTitle || "Admin Suite",
      announcementBanner: partial.adminPanelConfig?.announcementBanner ?? base.adminPanelConfig?.announcementBanner ?? "",
      hiddenModules: Array.isArray(partial.adminPanelConfig?.hiddenModules)
        ? partial.adminPanelConfig.hiddenModules
        : (base.adminPanelConfig?.hiddenModules ?? []),
      moduleLabels: {
        ...(base.adminPanelConfig?.moduleLabels ?? {}),
        ...(partial.adminPanelConfig?.moduleLabels ?? {}),
      },
      customSections: Array.isArray(partial.adminPanelConfig?.customSections)
        ? partial.adminPanelConfig.customSections
        : (base.adminPanelConfig?.customSections ?? []),
    },
    masterBook: { ...base.masterBook, ...(partial.masterBook ?? {}) },
    bespokeConfig: (() => {
      const def = createDefaultBespokeConfig();
      const inc = partial.bespokeConfig;
      if (!inc) return def;
      return {
        occasions: Array.isArray(inc.occasions) && inc.occasions.length > 0 ? inc.occasions : def.occasions,
        sponges: Array.isArray(inc.sponges) && inc.sponges.length > 0 ? inc.sponges : def.sponges,
        detailsPreviewImageKey: inc.detailsPreviewImageKey ?? def.detailsPreviewImageKey,
        detailsPreviewImageUrl: inc.detailsPreviewImageUrl ?? def.detailsPreviewImageUrl,
        schedulePreviewImageKey: inc.schedulePreviewImageKey ?? def.schedulePreviewImageKey,
        schedulePreviewImageUrl: inc.schedulePreviewImageUrl ?? def.schedulePreviewImageUrl,
        deliveryDestinations:
          Array.isArray(inc.deliveryDestinations) && inc.deliveryDestinations.length > 0
            ? inc.deliveryDestinations
            : def.deliveryDestinations,
      };
    })(),
    aiSettings: (() => {
      const def = createDefaultAiSettings();
      const inc = partial.aiSettings;
      if (!inc) return def;
      return {
        ...def,
        ...inc,
        permissions: {
          ...def.permissions,
          ...(inc.permissions ?? {}),
        },
        tokenBudget: Number(inc.tokenBudget) > 0 ? Number(inc.tokenBudget) : def.tokenBudget,
      };
    })(),
    categorySubcategories: partial.categorySubcategories ?? base.categorySubcategories ?? {},
    operationalSettings: { ...base.operationalSettings, ...(partial.operationalSettings ?? {}) },
  };
}
