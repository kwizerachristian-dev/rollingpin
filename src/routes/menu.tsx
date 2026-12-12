import { queryOptions, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BookOpen,
  Cake,
  Coffee,
  Download,
  MapPin,
  MessageCircle,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Tag,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { BakeryBreadcrumbs } from "@/components/site/BakeryBreadcrumbs";
import { BakeryLogo } from "@/components/site/BakeryLogo";
import { CheckoutDrawer } from "@/components/site/CheckoutDrawer";
import { CustomSectionsRenderer } from "@/components/site/CustomSections";
import { WhyChooseUsBand } from "@/components/site/WhyChooseUsBand";
import { useCart } from "@/hooks/use-cart";
import { useSiteConfig } from "@/hooks/use-site-config";
import {
  BAKERY_COLLECTIONS,
  enrichProducts,
  type EnrichedProduct,
} from "@/lib/catalog";
import { listMenuItems, listShopProducts } from "@/lib/catalog.functions";
import { listPublicBannersAndPromotions, listPublicCategories } from "@/lib/commerce.functions";
import {
  AVAILABILITY_BADGE,
  buildWhatsAppOrderUrl,
  PHONE_DISPLAY,
  PICKUP_ADDRESS,
  PICKUP_LANDMARK,
} from "@/lib/contact";
import { useCurrency } from "@/lib/currency";
import { useI18n, type TranslationKey } from "@/lib/i18n";
import { resolveSiteImage } from "@/lib/site-config";
import { cn } from "@/lib/utils";

const menuProductsQueryOptions = queryOptions({
  queryKey: ["shop-products"],
  queryFn: () => listShopProducts(),
  staleTime: 60_000,
});

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"] as const;

type MenuSearch = { q?: string | undefined; col?: string | undefined };

export const Route = createFileRoute("/menu")({
  validateSearch: (search: Record<string, unknown>): MenuSearch => ({
    q: typeof search["q"] === "string" && search["q"] ? search["q"] : undefined,
    col: typeof search["col"] === "string" && search["col"] ? search["col"] : undefined,
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(menuProductsQueryOptions),
  head: () => ({
    meta: [
      { title: "The Menu — Artisanal Patisserie & Bakehouse | The Rolling Pin Bakery" },
      {
        name: "description",
        content:
          "Explore the complete editorial menu of The Rolling Pin Bakery in Kigali — Cakes, Artisan Breads, Pastries & Treats, and Snacks & Savouries.",
      },
    ],
  }),
  component: BakeryMenuPage,
});

interface EditorialChapter {
  slug: string;
  title: string;
  description: string;
  coverSrc?: string | undefined;
  subcategories: string[];
  items: EnrichedProduct[];
}

function BakeryMenuPage() {
  const { q, col } = Route.useSearch();
  const { data: rawProducts } = useSuspenseQuery(menuProductsQueryOptions);
  const products = useMemo(() => enrichProducts(rawProducts), [rawProducts]);

  const { data: dbCategories = [] } = useQuery({
    queryKey: ["public-categories"],
    queryFn: async () => {
      try {
        return await listPublicCategories();
      } catch {
        return [];
      }
    },
    staleTime: 60_000,
  });

  const { data: cafeMenuItems = [] } = useQuery({
    queryKey: ["restaurant-menu"],
    queryFn: async () => {
      try {
        return await listMenuItems();
      } catch {
        return [];
      }
    },
    staleTime: 60_000,
  });

  const { data: campaignsData } = useQuery({
    queryKey: ["public-campaigns"],
    queryFn: async () => {
      try {
        return await listPublicBannersAndPromotions();
      } catch {
        return { banners: [], promotions: [] };
      }
    },
    staleTime: 60_000,
  });

  const [viewMode, setViewMode] = useState<"classic" | "online">("classic");
  const [query, setQuery] = useState(q ?? "");
  const [cartOpen, setCartOpen] = useState(false);

  const cart = useCart();
  const { doc } = useSiteConfig(false);
  const { formatPrice } = useCurrency();
  const { t } = useI18n();

  const address = doc.business.address || PICKUP_ADDRESS;
  const landmark = doc.business.pickupLandmark || PICKUP_LANDMARK;
  const whatsappPhone = doc.business.whatsappPhone || "+250783354419";

  const menuBanners = useMemo(
    () => (campaignsData?.banners ?? []).filter((b) => b.placement === "menu" || b.placement === "shop"),
    [campaignsData?.banners],
  );

  // Scroll cleanly to requested ?col=... chapter when routed from homepage finder
  useEffect(() => {
    if (!col) return;
    const target = document.getElementById(`chapter-${col}`);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [col]);

  const qLower = query.trim().toLowerCase();

  const chapters = useMemo<EditorialChapter[]>(() => {
    const matchesSearch = (p: { name: string; description: string; subcategoryName: string; category: string }) => {
      if (!qLower) return true;
      const hay = `${p.name} ${p.description} ${p.subcategoryName} ${p.category}`.toLowerCase();
      return hay.includes(qLower);
    };

    const result: EditorialChapter[] = [];
    const consumedIds = new Set<string>();

    // Use live Supabase categories when present, merged seamlessly with canonical collection metadata
    const activeDbCats = dbCategories.filter((c) => c.visible);
    if (activeDbCats.length > 0) {
      for (const dbCat of activeDbCats) {
        const canonical = BAKERY_COLLECTIONS.find((c) => c.slug === dbCat.slug);
        const matchingProducts = products.filter((p) => {
          const sameBySlug = p.collectionSlug === dbCat.slug;
          const sameByName = p.category.toLowerCase() === dbCat.name.toLowerCase();
          return (sameBySlug || sameByName) && matchesSearch(p);
        });
        for (const mp of matchingProducts) consumedIds.add(mp.id);
        const img = resolveSiteImage(dbCat.image_key || canonical?.heroImageKey, dbCat.image_url);
        if (matchingProducts.length > 0 || !qLower) {
          result.push({
            slug: dbCat.slug,
            title: dbCat.name,
            description:
              dbCat.description ||
              (canonical ? t(canonical.descriptionKey as TranslationKey) : ""),
            coverSrc: img?.src,
            subcategories: dbCat.subcategories.length > 0
              ? dbCat.subcategories
              : (canonical?.subcategories.map((s) => s.name) ?? []),
            items: matchingProducts,
          });
        }
      }
    } else {
      for (const colObj of BAKERY_COLLECTIONS) {
        const matchingProducts = products.filter(
          (p) => p.collectionSlug === colObj.slug && matchesSearch(p),
        );
        for (const mp of matchingProducts) consumedIds.add(mp.id);
        const img = resolveSiteImage(colObj.heroImageKey);
        if (matchingProducts.length > 0 || !qLower) {
          result.push({
            slug: colObj.slug,
            title: colObj.title,
            description: t(colObj.descriptionKey as TranslationKey),
            coverSrc: img?.src,
            subcategories: colObj.subcategories.map((s) => s.name),
            items: matchingProducts,
          });
        }
      }
    }

    // Any remaining uncategorized live products
    const extras = products.filter((p) => !consumedIds.has(p.id) && matchesSearch(p));
    if (extras.length > 0) {
      result.push({
        slug: "house-specials",
        title: "Atelier Specials",
        description: "Freshly introduced bakes directly from Chef Eric's counter.",
        subcategories: [],
        items: extras,
      });
    }

    // Include live Café Menu dishes from `menu_items` table if not duplicated in `products`
    const productSlugs = new Set(products.map((p) => p.slug));
    const liveCafeDishes = enrichProducts(
      cafeMenuItems
        .filter((m) => !productSlugs.has(m.slug))
        .filter((m) =>
          !qLower || `${m.name} ${m.description} ${m.category}`.toLowerCase().includes(qLower),
        )
        .map((m) => ({
          id: m.id,
          slug: m.slug,
          name: m.name,
          description: m.description,
          category: m.category,
          price_rwf: m.price_rwf,
          stock_quantity: 20,
          image_key: "subCroissants",
          image_url: null,
          featured: false,
        })),
    ).map((d) => ({ ...d, isSupabaseBacked: false }));

    if (liveCafeDishes.length > 0) {
      result.push({
        slug: "cafe-kitchen",
        title: "Atelier Café & Morning Plates",
        description: "Warm plated breakfasts, brewed single-origin coffees, and daily café pours.",
        coverSrc: resolveSiteImage("subCroissants")?.src,
        subcategories: Array.from(new Set(liveCafeDishes.map((d) => d.category))),
        items: liveCafeDishes,
      });
    }

    return result;
  }, [dbCategories, products, cafeMenuItems, qLower, t]);

  function handleDownloadPdf() {
    toast.info("Opening print-ready menu — select 'Save as PDF' to download.");
    setTimeout(() => {
      window.print();
    }, 150);
  }

  function handleQuickAddToBag(item: EnrichedProduct) {
    cart.add(item, {
      orderType: item.customizable ? "custom_cake" : "bakery",
      isSupabaseBacked: item.isSupabaseBacked,
    });
    toast.success(`${item.name} added to bag.`);
  }

  return (
    <div className="bg-[#FAF8F5] text-[#1C1917] dark:bg-[#14110F] dark:text-[#FAF8F5]">
      {/* PRINT-ONLY LUXURY MENU MASTHEAD FOR PDF EXPORT */}
      <header className="only-print mb-6 border-b-2 border-[#9A3412] pb-4 text-center">
        <div className="mx-auto flex items-center justify-center gap-3">
          <BakeryLogo surface="light" className="h-14 w-20" />
          <div className="text-left">
            <h1 className="font-display text-2xl font-bold uppercase tracking-wider text-[#1C1917]">
              {doc.business.brandName}
            </h1>
            <p className="text-xs text-[#78716C]">
              Artisan Bakery, Patisserie &amp; Bespoke Cakes · {AVAILABILITY_BADGE}
            </p>
          </div>
        </div>
        <p className="mt-2 text-[0.72rem] text-[#1C1917]">
          {address} — {landmark} · WhatsApp Orders: {whatsappPhone} · {PHONE_DISPLAY}
        </p>
      </header>

      {/* SCREEN MASTHEAD & CONTROLS */}
      <section className="no-print border-b border-[#E7E2DA] bg-[#F4EFE8]/70 pt-28 pb-10 dark:border-[#2E2723] dark:bg-[#1C1714] md:pt-36 md:pb-12">
        <div className="mx-auto max-w-5xl px-5 md:px-8">
          <BakeryBreadcrumbs items={[{ label: t("nav.menu") }]} />

          <div className="mt-4 text-center">
            <p className="eyebrow text-[#B45309]">La Carte · The Rolling Pin Bakery</p>
            <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-[#1C1917] dark:text-[#FAF8F5] sm:text-6xl">
              {t("menu.title")}
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[#78716C] dark:text-[#C5BCB3] sm:text-base">
              {t("menu.subtitle")}
            </p>
            <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#78716C] dark:text-[#A89F95]">
              <MapPin className="size-3.5 text-[#9A3412]" />
              <span>
                {address} · {landmark}
              </span>
            </p>
          </div>

          {/* TWO-MODE TOGGLE & PDF DOWNLOAD BAR */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {/* Prominent Orange Viewing Mode Toggle */}
            <button
              type="button"
              onClick={() => setViewMode((m) => (m === "classic" ? "online" : "classic"))}
              className="inline-flex items-center gap-2 rounded-full bg-[#EA580C] px-7 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-md transition hover:bg-[#C2410C] active:scale-[0.98]"
            >
              {viewMode === "classic" ? (
                <>
                  <ShoppingBag className="size-4" /> Order Online
                </>
              ) : (
                <>
                  <BookOpen className="size-4" /> View Classic Menu
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-2 rounded-full border border-[#E7E2DA] bg-white px-6 py-3 text-xs font-semibold uppercase tracking-wider text-[#1C1917] shadow-2xs transition hover:border-[#9A3412] hover:text-[#9A3412] dark:border-[#332C27] dark:bg-[#1E1A17] dark:text-[#FAF8F5]"
            >
              <Download className="size-4 text-[#9A3412]" /> Download Menu PDF
            </button>

            {viewMode === "online" && (
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="inline-flex items-center gap-2 rounded-full border border-[#9A3412] bg-[#FFF7ED] px-5 py-3 text-xs font-semibold text-[#9A3412] transition hover:bg-[#9A3412] hover:text-white dark:bg-[#2C1E15] dark:text-[#FDBA74]"
              >
                <ShoppingBag className="size-4" /> {t("nav.bag")} · {cart.count}
              </button>
            )}
          </div>

          {/* Discreet Search + Editorial Chapter Jump Links */}
          <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-[#E7E2DA] pt-5 dark:border-[#2E2723] md:flex-row">
            <div className="flex flex-wrap justify-center gap-2">
              {chapters.map((ch, idx) => (
                <a
                  key={ch.slug}
                  href={`#chapter-${ch.slug}`}
                  className="rounded-full border border-[#E7E2DA] bg-white/80 px-3.5 py-1.5 text-xs font-medium text-[#1C1917] transition hover:border-[#9A3412] hover:text-[#9A3412] dark:border-[#332C27] dark:bg-[#1E1A17] dark:text-[#FAF8F5]"
                >
                  <span className="mr-1 font-mono text-[0.65rem] text-[#B45309]">{ROMAN[idx] ?? idx + 1}.</span>
                  {ch.title}
                </a>
              ))}
            </div>

            <label className="flex w-full items-center gap-2 rounded-full border border-[#E7E2DA] bg-white px-3.5 py-1.5 md:w-64 dark:border-[#332C27] dark:bg-[#1E1A17]">
              <Search className="size-3.5 text-[#B45309]" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("menu.searchPlaceholder")}
                className="w-full bg-transparent text-xs outline-none placeholder:text-[#78716C]"
              />
              {query && (
                <button type="button" onClick={() => setQuery("")} aria-label="Clear search">
                  <X className="size-3.5 text-[#78716C]" />
                </button>
              )}
            </label>
          </div>
        </div>
      </section>

      {/* ACTIVE MENU CAMPAIGN BANNERS */}
      {menuBanners.length > 0 && (
        <section className="no-print mx-auto max-w-5xl px-5 pt-8 md:px-8">
          <div className="grid gap-4 md:grid-cols-2">
            {menuBanners.slice(0, 2).map((b) => {
              const img = resolveSiteImage(b.image_key, b.image_url);
              return (
                <div
                  key={b.id}
                  className="relative overflow-hidden rounded-2xl border border-[#E7E2DA] bg-[#1C1917] p-6 text-white dark:border-[#2E2723]"
                >
                  {img && (
                    <img
                      src={img.src}
                      alt={b.title}
                      className="absolute inset-0 h-full w-full object-cover opacity-40"
                    />
                  )}
                  <div className="relative z-10">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#D97706] px-2.5 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wider text-white">
                      <Tag className="size-3" /> Seasonal Feature
                    </span>
                    <h2 className="mt-2 font-display text-2xl font-bold">{b.title}</h2>
                    <p className="mt-1 text-xs text-[#E7E2DA]">{b.subtitle}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* CONTINUOUS EDITORIAL MENU FOLIO */}
      <main className="mx-auto max-w-5xl px-5 py-12 md:px-8 md:py-16">
        <div className="space-y-16 rounded-3xl border border-[#E7E2DA] bg-white px-6 py-10 shadow-xs dark:border-[#2E2723] dark:bg-[#1A1614] md:px-14 md:py-14">
          {chapters.length === 0 ? (
            <div className="py-12 text-center">
              <p className="font-display text-2xl text-[#1C1917] dark:text-[#FAF8F5]">{t("menu.noResults")}</p>
              <button
                type="button"
                onClick={() => setQuery("")}
                className="mt-4 rounded-full bg-[#9A3412] px-5 py-2 text-xs font-semibold text-white"
              >
                {t("menu.resetFilters")}
              </button>
            </div>
          ) : (
            chapters.map((chapter, idx) => (
              <section
                key={chapter.slug}
                id={`chapter-${chapter.slug}`}
                className={cn(idx > 0 && "border-t border-[#E7E2DA] pt-12 dark:border-[#2E2723]")}
              >
                {/* Chapter Heading */}
                <div className="print-keep-with-next flex flex-col gap-5 border-b border-[#E7E2DA] pb-6 dark:border-[#2E2723] md:flex-row md:items-end md:justify-between">
                  <div className="max-w-2xl">
                    <p className="eyebrow text-[#B45309]">
                      Chapter {ROMAN[idx] ?? idx + 1}
                    </p>
                    <h2 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-[#1C1917] dark:text-[#FAF8F5] sm:text-4xl">
                      {chapter.title}
                    </h2>
                    {chapter.description && (
                      <p className="mt-2 text-sm leading-relaxed text-[#78716C] dark:text-[#C5BCB3]">
                        {chapter.description}
                      </p>
                    )}
                    {chapter.subcategories.length > 0 && (
                      <p className="mt-2.5 text-xs font-medium tracking-wide text-[#9A3412] dark:text-[#FDBA74]">
                        {chapter.subcategories.join("  ·  ")}
                      </p>
                    )}
                  </div>

                  {chapter.coverSrc && (
                    <div className="h-20 w-32 shrink-0 overflow-hidden rounded-xl border border-[#E7E2DA] bg-[#F4EFE8] dark:border-[#2E2723]">
                      <img
                        src={chapter.coverSrc}
                        alt={chapter.title}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}
                </div>

                {/* Editorial Two-Column Menu Entries */}
                {chapter.items.length === 0 ? (
                  <p className="py-6 text-sm italic text-[#78716C]">
                    Custom consultation creations available upon request.
                  </p>
                ) : (
                  <ul className="mt-8 grid gap-x-12 gap-y-7 md:grid-cols-2">
                    {chapter.items.map((item) => {
                      const img = resolveSiteImage(item.image_key, item.imageUrl);
                      const isCafeOnly = chapter.slug === "cafe-kitchen";
                      return (
                        <li
                          key={item.id}
                          className="print-avoid-break group flex items-start gap-4 border-b border-dashed border-[#E7E2DA] pb-6 dark:border-[#2E2723]"
                        >
                          {img && (
                            isCafeOnly ? (
                              <div className="size-16 shrink-0 overflow-hidden rounded-xl border border-[#E7E2DA] bg-[#F4EFE8] dark:border-[#2E2723]">
                                <img
                                  src={img.src}
                                  alt={item.name}
                                  loading="lazy"
                                  className="h-full w-full object-cover"
                                />
                              </div>
                            ) : (
                              <Link
                                to="/shop/$slug"
                                params={{ slug: item.slug }}
                                className="size-16 shrink-0 overflow-hidden rounded-xl border border-[#E7E2DA] bg-[#F4EFE8] dark:border-[#2E2723]"
                              >
                                <img
                                  src={img.src}
                                  alt={item.name}
                                  loading="lazy"
                                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                />
                              </Link>
                            )
                          )}

                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline justify-between gap-3">
                              {isCafeOnly ? (
                                <h3 className="font-display text-lg font-bold text-[#1C1917] dark:text-[#FAF8F5]">
                                  {item.name}
                                </h3>
                              ) : (
                                <Link
                                  to="/shop/$slug"
                                  params={{ slug: item.slug }}
                                  className="font-display text-lg font-bold text-[#1C1917] transition group-hover:text-[#9A3412] dark:text-[#FAF8F5] dark:group-hover:text-[#FDBA74]"
                                >
                                  {item.name}
                                </Link>
                              )}

                              <span className="shrink-0 font-mono text-sm font-bold tabular-nums text-[#9A3412] dark:text-[#FDBA74]">
                                {item.price_rwf > 0 ? formatPrice(item.price_rwf) : "Custom Quote"}
                              </span>
                            </div>

                            <div className="mt-0.5 flex flex-wrap items-center gap-2">
                              <span className="text-[0.65rem] font-semibold uppercase tracking-wider text-[#B45309]">
                                {item.subcategoryName}
                              </span>
                              {item.stockCount <= 0 && (
                                <span className="rounded-full bg-red-100 px-2 py-0.5 text-[0.6rem] font-semibold text-red-700">
                                  Sold Out
                                </span>
                              )}
                            </div>

                            <p className="mt-1.5 text-xs leading-relaxed text-[#78716C] dark:text-[#C5BCB3]">
                              {item.description}
                            </p>

                            {/* Subtly linked product page or Ordering Controls in Order Online Mode */}
                            {viewMode === "classic" ? (
                              !isCafeOnly && (
                                <Link
                                  to="/shop/$slug"
                                  params={{ slug: item.slug }}
                                  className="no-print mt-2 inline-flex items-center gap-1 text-[0.7rem] font-semibold text-[#78716C] hover:text-[#9A3412] dark:text-[#A89F95]"
                                >
                                  Details <ArrowRight className="size-3" />
                                </Link>
                              )
                            ) : (
                              <div className="print-hide-ordering mt-3 flex flex-wrap items-center gap-2">
                                {item.stockCount > 0 && item.price_rwf > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => handleQuickAddToBag(item)}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-[#9A3412] px-3.5 py-1.5 text-[0.7rem] font-semibold text-white transition hover:bg-[#7C2D12] active:scale-[0.98]"
                                  >
                                    <Plus className="size-3" /> Add to Bag
                                  </button>
                                )}
                                {item.customizable && (
                                  <Link
                                    to="/custom-cake"
                                    className="inline-flex items-center gap-1 rounded-full border border-[#E7E2DA] px-3 py-1.5 text-[0.7rem] font-semibold text-[#1C1917] hover:border-[#9A3412] dark:border-[#332C27] dark:text-[#FAF8F5]"
                                  >
                                    <Cake className="size-3 text-[#9A3412]" /> Customize
                                  </Link>
                                )}
                                {!isCafeOnly && (
                                  <Link
                                    to="/shop/$slug"
                                    params={{ slug: item.slug }}
                                    className="text-[0.7rem] font-semibold text-[#9A3412] hover:underline dark:text-[#FDBA74]"
                                  >
                                    Product Page →
                                  </Link>
                                )}
                              </div>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            ))
          )}

          {/* Editorial Signature Footer inside the physical menu sheet */}
          <div className="border-t border-[#E7E2DA] pt-8 text-center dark:border-[#2E2723]">
            <p className="inline-flex items-center gap-2 font-display text-sm font-semibold text-[#1C1917] dark:text-[#FAF8F5]">
              <Coffee className="size-4 text-[#9A3412]" />
              {doc.business.brandName} · {address} · {landmark}
            </p>
            <p className="mt-1 text-xs text-[#78716C] dark:text-[#A89F95]">
              <Sparkles className="mr-1 inline size-3 text-[#B45309]" />
              {AVAILABILITY_BADGE} · WhatsApp Ordering: {whatsappPhone}
            </p>
            <div className="no-print mt-4 flex flex-wrap justify-center gap-3">
              <a
                href={buildWhatsAppOrderUrl(
                  `Hello ${doc.business.brandName}! I am viewing your menu and would like to order.`,
                  whatsappPhone,
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#25D366] px-5 py-2 text-xs font-semibold text-white hover:opacity-95"
              >
                <MessageCircle className="size-3.5" /> {t("nav.whatsappOrder")}
              </a>
              <Link
                to="/custom-cake"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#9A3412] px-5 py-2 text-xs font-semibold text-[#9A3412] hover:bg-[#9A3412] hover:text-white dark:border-[#FDBA74] dark:text-[#FDBA74]"
              >
                <Cake className="size-3.5" /> {t("collection.requestCustomCake")}
              </Link>
            </div>
          </div>
        </div>
      </main>

      {/* PRINT-ONLY FOOTER FOR MULTI-PAGE PDF */}
      <footer className="only-print mt-4 border-t border-[#E7E2DA] pt-3 text-center text-[0.65rem] text-[#78716C]">
        The Rolling Pin Bakery · https://therollingpin.rw/menu · {address} ({landmark}) · {whatsappPhone}
      </footer>

      <div className="no-print">
        <CustomSectionsRenderer sections={doc.pages.menu} />
        <WhyChooseUsBand />
      </div>
      {viewMode === "online" && (
        <CheckoutDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
      )}
    </div>
  );
}
