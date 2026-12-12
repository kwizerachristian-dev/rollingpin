import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Cake, ChevronRight, Clock, MapPin, MessageCircle, Sparkles, Tag } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { bakeryPhotos } from "@/assets/bakery";
import { BakeryProductCard } from "@/components/site/BakeryProductCard";
import { CustomSectionsRenderer } from "@/components/site/CustomSections";
import { Reveal } from "@/components/site/Reveal";
import { useSiteConfig } from "@/hooks/use-site-config";
import { BAKERY_COLLECTIONS, enrichProducts } from "@/lib/catalog";
import { listShopProducts } from "@/lib/catalog.functions";
import { listPublicBannersAndPromotions, listPublicCategories } from "@/lib/commerce.functions";
import { AVAILABILITY_BADGE, buildWhatsAppOrderUrl, PICKUP_ADDRESS, PICKUP_LANDMARK } from "@/lib/contact";
import { useI18n } from "@/lib/i18n";
import { useEditorialMotion } from "@/lib/motion";
import { resolveSiteImage } from "@/lib/site-config";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "The Rolling Pin Bakery & Atelier — Kigali, Rwanda" },
      {
        name: "description",
        content:
          "Artisan breads, French viennoiserie, signature patisserie, and custom celebration cakes prepared fresh daily at 785 KK 785 St, At École Les Poussins, Gikondo, Kigali.",
      },
    ],
  }),
  component: Home,
});

const DEFAULT_HERO_SLIDES = [
  {
    id: "hero-1",
    badge: `785 KK 785 St, Gikondo · ${AVAILABILITY_BADGE}`,
    title: "Artisan bread, patisserie, and celebration cakes crafted daily.",
    subtitle:
      "Hand-laminated croissants, fresh-baked milk loaves, Blackberry Opera cakes, and custom celebration tiers baked in Gikondo by Head Chef Eric.",
    image: bakeryPhotos.heroAssortment.src,
    alt: bakeryPhotos.heroAssortment.caption,
    ctaTo: "/menu",
    ctaText: "",
  },
  {
    id: "hero-2",
    badge: "Order Your Favourite Cakes with Ease",
    title: "Signature celebration cakes built to your guest list and story.",
    subtitle:
      "From tempered 70% dark chocolate ganache to multi-tier wedding centerpieces sculpted with precision — freshly made, delivered with care.",
    image: bakeryPhotos.collectionCakes.src,
    alt: bakeryPhotos.collectionCakes.caption,
    ctaTo: "/custom-cake",
    ctaText: "Order Your Cake",
  },
  {
    id: "hero-3",
    badge: "Fast & Reliable Delivery · Online 24/7",
    title: "Freshly baked every morning, ready to order anytime.",
    subtitle:
      "Order online 24/7 for pickup at 785 KK 785 St (At École Les Poussins, Gikondo, opposite Imvugo Niyo Ngiro Clinic) or fast courier delivery across Kigali.",
    image: bakeryPhotos.collectionPastries.src,
    alt: bakeryPhotos.collectionPastries.caption,
    ctaTo: "/menu",
    ctaText: "",
  },
];

const SHOWCASE_CATEGORY_DEFAULTS = [
  {
    title: "Cakes & Patisserie",
    sub: "Wedding, Birthday & Custom",
    slug: "cakes" as const,
    image: bakeryPhotos.collectionCakes.src,
  },
  {
    title: "Artisan Breads",
    sub: "White, Brown & Whole Wheat",
    slug: "breads" as const,
    image: bakeryPhotos.collectionBreads.src,
  },
  {
    title: "Pastries & Treats",
    sub: "Croissants, Muffins & Donuts",
    slug: "pastries-treats" as const,
    image: bakeryPhotos.collectionPastries.src,
  },
  {
    title: "Snacks & Savouries",
    sub: "Samosas, Sausage Rolls & Pies",
    slug: "snacks-savouries" as const,
    image: bakeryPhotos.collectionSnacks.src,
  },
  {
    title: "Café & Morning Menu",
    sub: "Breakfast & Specialty Coffee",
    slug: undefined,
    image: bakeryPhotos.subCroissants.src,
  },
];

function Home() {
  const pageRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  useEditorialMotion(pageRef);

  const [slideIdx, setSlideIdx] = useState(0);
  const [finderCategory, setFinderCategory] = useState("all");
  const [finderOccasion, setFinderOccasion] = useState("daily");
  const [finderLocation, setFinderLocation] = useState("pickup-gikondo");

  const { data: rawProducts = [], isLoading: productsLoading } = useQuery({
    queryKey: ["shop-products"],
    queryFn: async () => {
      try {
        return await listShopProducts();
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

  const products = useMemo(() => enrichProducts(rawProducts), [rawProducts]);
  const featuredProducts = useMemo(() => {
    const featured = products.filter((p) => p.featured);
    return (featured.length > 0 ? featured : products).slice(0, 8);
  }, [products]);

  const { doc, getPageSections } = useSiteConfig(false);
  const { t } = useI18n();
  const customSections = getPageSections("home").filter((s) => s.custom && s.visible);
  const publishedPosts = doc.blogPosts.filter((p) => p.status === "published").slice(0, 2);

  // Merge active homepage banners uploaded by admins at the front of the hero carousel
  const heroSlides = useMemo(() => {
    const adminHeroBanners = (campaignsData?.banners ?? [])
      .filter((b) => b.placement === "homepage_hero")
      .map((b) => ({
        id: b.id,
        badge: b.cta_text || doc.business.brandName,
        title: b.title,
        subtitle: b.subtitle,
        image: resolveSiteImage(b.image_key, b.image_url)?.src || bakeryPhotos.heroAssortment.src,
        alt: b.title,
        ctaTo: b.cta_to || "/menu",
        ctaText: b.cta_text || "",
      }));
    return adminHeroBanners.length > 0 ? [...adminHeroBanners, ...DEFAULT_HERO_SLIDES] : DEFAULT_HERO_SLIDES;
  }, [campaignsData?.banners, doc.business.brandName]);

  const activePromoBanners = useMemo(
    () => (campaignsData?.banners ?? []).filter((b) => b.placement === "homepage_promo"),
    [campaignsData?.banners],
  );
  const activePromotions = useMemo(
    () => (campaignsData?.promotions ?? []).filter((p) => p.active),
    [campaignsData?.promotions],
  );

  // Sync live Supabase category images/names into Showcase cards when available
  const showcaseCards = useMemo(() => {
    if (dbCategories.length === 0) return SHOWCASE_CATEGORY_DEFAULTS;
    const mapped = dbCategories
      .filter((c) => c.visible)
      .slice(0, 4)
      .map((c) => {
        const resolved = resolveSiteImage(c.image_key, c.image_url);
        return {
          title: c.name,
          sub: (c.subcategories || []).slice(0, 3).join(", ") || c.description,
          slug: c.slug,
          image: resolved?.src || bakeryPhotos.collectionCakes.src,
        };
      });
    return [...mapped, SHOWCASE_CATEGORY_DEFAULTS[4]!].filter((c): c is NonNullable<typeof c> => Boolean(c));
  }, [dbCategories]);

  useEffect(() => {
    const id = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % heroSlides.length);
    }, 6500);
    return () => clearInterval(id);
  }, [heroSlides.length]);

  const activeSlide = heroSlides[slideIdx % heroSlides.length] ?? DEFAULT_HERO_SLIDES[0]!;

  function handleQuickFinderSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (finderOccasion === "bespoke") {
      void navigate({ to: "/custom-cake" });
      return;
    }
    void navigate({
      to: "/menu",
      search: finderCategory !== "all" ? { col: finderCategory } : {},
    });
  }

  return (
    <div ref={pageRef} className="bg-[#FAF8F5] text-[#1C1917] dark:bg-[#14110F] dark:text-[#FAF8F5]">
      {/* 1. FULL-BLEED HERO CAROUSEL */}
      <section className="relative flex min-h-[76vh] items-center overflow-hidden bg-[#1C1917] pt-24 pb-28 md:min-h-[82vh] md:pt-28 md:pb-32">
        {heroSlides.map((slide, idx) => (
          <img
            key={slide.id}
            src={slide.image}
            alt={slide.alt}
            fetchPriority={idx === 0 ? "high" : undefined}
            className={cn(
              "absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-1000",
              idx === slideIdx % heroSlides.length ? "opacity-55 animate-ken-burns" : "opacity-0 pointer-events-none",
            )}
          />
        ))}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#1C1917]/92 via-[#1C1917]/65 to-[#1C1917]/30"
        />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-5 md:px-8">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-[0.7rem] font-semibold tracking-wider text-[#FAF8F5] backdrop-blur-md">
              <MapPin className="size-3.5 text-[#D97706]" />
              {activeSlide.badge}
            </span>

            <h1 className="mt-5 font-display text-4xl font-bold leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-6xl animate-hero-in">
              {activeSlide.title}
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#E7E2DA] sm:text-lg animate-hero-in [animation-delay:80ms]">
              {activeSlide.subtitle}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3 animate-hero-in [animation-delay:140ms]">
              <Link
                to={activeSlide.ctaTo as "/menu"}
                className="inline-flex items-center gap-2 rounded-full bg-[#9A3412] px-7 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#7C2D12] active:scale-[0.98]"
              >
                {activeSlide.ctaText || t("home.hero.ctaPrimary")} <ArrowRight className="size-4" />
              </Link>
              <a
                href={buildWhatsAppOrderUrl(
                  `Hello ${doc.business.brandName}! I would like to place an order.`,
                  doc.business.whatsappPhone,
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 active:scale-[0.98]"
              >
                <MessageCircle className="size-4" /> {t("nav.whatsappOrder")}
              </a>
            </div>

            <div className="mt-10 flex max-w-xs items-center gap-2">
              {heroSlides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  aria-label={`View slide ${idx + 1}`}
                  onClick={() => setSlideIdx(idx)}
                  className="group h-1.5 flex-1 overflow-hidden rounded-full bg-white/25"
                >
                  {idx === slideIdx % heroSlides.length && (
                    <span key={slideIdx} className="block h-full w-full bg-[#D97706] animate-hero-progress" />
                  )}
                  {idx < slideIdx % heroSlides.length && <span className="block h-full w-full bg-white/75" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. OVERLAPPING QUICK CRAVING & PICKUP FINDER CARD */}
      <section className="relative z-20 mx-auto -mt-14 max-w-6xl px-4 md:px-8">
        <form
          onSubmit={handleQuickFinderSubmit}
          className="grid gap-3 rounded-3xl border border-[#E7E2DA] bg-white p-4 shadow-lg dark:border-[#2E2723] dark:bg-[#1E1916] md:grid-cols-[1fr_1fr_1fr_auto] md:items-end md:gap-4 md:p-5"
        >
          <label className="block">
            <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C] dark:text-[#A89F95]">
              Category
            </span>
            <select
              value={finderCategory}
              onChange={(e) => setFinderCategory(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3.5 py-2.5 text-sm font-medium text-[#1C1917] outline-none focus:border-[#9A3412] dark:border-[#2E2723] dark:bg-[#14110F] dark:text-[#FAF8F5]"
            >
              <option value="all">All Fresh Bakes</option>
              {BAKERY_COLLECTIONS.map((col) => (
                <option key={col.slug} value={col.slug}>
                  {col.title}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C] dark:text-[#A89F95]">
              Occasion
            </span>
            <select
              value={finderOccasion}
              onChange={(e) => setFinderOccasion(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3.5 py-2.5 text-sm font-medium text-[#1C1917] outline-none focus:border-[#9A3412] dark:border-[#2E2723] dark:bg-[#14110F] dark:text-[#FAF8F5]"
            >
              <option value="daily">Daily Craving &amp; Breakfast</option>
              <option value="cafe">Coffee &amp; Savoury Break</option>
              <option value="gift">Birthday &amp; Celebration Gift</option>
              <option value="bespoke">Wedding / Custom Celebration Cake</option>
            </select>
          </label>

          <label className="block">
            <span className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C] dark:text-[#A89F95]">
              Pickup / Delivery
            </span>
            <select
              value={finderLocation}
              onChange={(e) => setFinderLocation(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3.5 py-2.5 text-sm font-medium text-[#1C1917] outline-none focus:border-[#9A3412] dark:border-[#2E2723] dark:bg-[#14110F] dark:text-[#FAF8F5]"
            >
              <option value="pickup-gikondo">
                Pickup · {doc.business.address || PICKUP_ADDRESS} ({doc.business.pickupLandmark || PICKUP_LANDMARK})
              </option>
              <option value="delivery-kigali">Courier · Fast Kigali Delivery</option>
            </select>
          </label>

          <button
            type="submit"
            className="inline-flex h-[44px] items-center justify-center gap-2 rounded-xl bg-[#9A3412] px-6 text-sm font-semibold text-white transition hover:bg-[#7C2D12] active:scale-[0.98]"
          >
            Find Bakes <ChevronRight className="size-4" />
          </button>
        </form>
      </section>

      {/* ACTIVE PROMOTIONS & ADVERTISEMENT BANNERS */}
      {(activePromoBanners.length > 0 || activePromotions.length > 0) && (
        <section className="mx-auto max-w-7xl px-4 pt-10 md:px-8">
          <div className="grid gap-4 md:grid-cols-2">
            {activePromoBanners.map((banner) => {
              const img = resolveSiteImage(banner.image_key, banner.image_url);
              return (
                <div
                  key={banner.id}
                  className="group relative overflow-hidden rounded-3xl border border-[#E7E2DA] bg-[#1C1917] text-white shadow-sm dark:border-[#2E2723]"
                >
                  {img && (
                    <img
                      src={img.src}
                      alt={banner.title}
                      loading="lazy"
                      className="absolute inset-0 h-full w-full object-cover opacity-45 transition-transform duration-700 group-hover:scale-105"
                    />
                  )}
                  <div className="relative z-10 flex h-full flex-col justify-between p-6 md:p-8">
                    <div>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D97706] px-3 py-1 text-[0.68rem] font-semibold uppercase tracking-wider text-white">
                        <Tag className="size-3" /> Seasonal Highlight
                      </span>
                      <h3 className="mt-3 font-display text-2xl font-bold">{banner.title}</h3>
                      <p className="mt-1.5 max-w-md text-sm text-[#E7E2DA]">{banner.subtitle}</p>
                    </div>
                    <div className="mt-5">
                      <Link
                        to={(banner.cta_to || "/menu") as "/menu"}
                        className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2 text-xs font-semibold text-[#1C1917] transition hover:bg-[#FAF8F5]"
                      >
                        {banner.cta_text || "Shop Offer"} <ArrowRight className="size-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}

            {activePromotions.slice(0, activePromoBanners.length > 0 ? 1 : 2).map((promo) => (
              <div
                key={promo.id}
                className="flex flex-col justify-between rounded-3xl border border-[#D97706]/30 bg-gradient-to-br from-[#FFF7ED] to-white p-6 shadow-xs dark:border-[#2E2723] dark:from-[#261B15] dark:to-[#1E1916] md:p-8"
              >
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#9A3412] px-3 py-1 text-[0.68rem] font-semibold uppercase tracking-wider text-white">
                    {promo.badge || promo.promotion_type || "Special Offer"}
                  </span>
                  <h3 className="mt-3 font-display text-2xl font-bold text-[#1C1917] dark:text-[#FAF8F5]">
                    {promo.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-[#78716C] dark:text-[#C5BCB3]">{promo.subtitle}</p>
                </div>
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                  {promo.code && (
                    <span className="rounded-lg border border-dashed border-[#9A3412] bg-white px-3 py-1.5 font-mono text-xs font-bold text-[#9A3412] dark:bg-[#14110F]">
                      CODE: {promo.code} ({promo.discount_percent}% OFF)
                    </span>
                  )}
                  <Link
                    to={(promo.cta_to || "/menu") as "/menu"}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#9A3412] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#7C2D12]"
                  >
                    {promo.cta_text || "Order Now"} <ArrowRight className="size-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 3. CATEGORY SHOWCASE CARDS (4:3 IMAGERY) */}
      <section className="mx-auto max-w-7xl px-4 pt-14 pb-12 md:px-8 md:pt-18">
        <Reveal className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow text-[#B45309]">The Bakery Collections</p>
            <h2 className="mt-1.5 font-display text-3xl font-bold text-[#1C1917] dark:text-[#FAF8F5] sm:text-4xl">
              Crafted across five signature counters
            </h2>
          </div>
          <Link
            to="/collections"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#9A3412] hover:underline dark:text-[#F59E0B]"
          >
            View all collections <ArrowRight className="size-4" />
          </Link>
        </Reveal>

        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {showcaseCards.map((cat, idx) =>
            cat.slug ? (
              <Link
                key={cat.title}
                to="/collections/$slug"
                params={{ slug: cat.slug }}
                data-stagger-card=""
                style={{ animationDelay: `${idx * 50}ms` }}
                className="group overflow-hidden rounded-2xl border border-[#E7E2DA] bg-white shadow-xs transition hover:-translate-y-0.5 hover:border-[#B45309]/50 hover:shadow-md dark:border-[#2E2723] dark:bg-[#1E1916]"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#F4EFE8] dark:bg-[#26201C]">
                  <img
                    src={cat.image}
                    alt={cat.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                </div>
                <div className="p-4">
                  <h3 className="font-display text-base font-bold text-[#1C1917] group-hover:text-[#9A3412] dark:text-[#FAF8F5]">
                    {cat.title}
                  </h3>
                  <p className="mt-0.5 line-clamp-1 text-xs text-[#78716C] dark:text-[#A89F95]">{cat.sub}</p>
                </div>
              </Link>
            ) : (
              <Link
                key={cat.title}
                to="/menu"
                data-stagger-card=""
                style={{ animationDelay: `${idx * 50}ms` }}
                className="group overflow-hidden rounded-2xl border border-[#E7E2DA] bg-white shadow-xs transition hover:-translate-y-0.5 hover:border-[#B45309]/50 hover:shadow-md dark:border-[#2E2723] dark:bg-[#1E1916]"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#F4EFE8] dark:bg-[#26201C]">
                  <img
                    src={cat.image}
                    alt={cat.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                </div>
                <div className="p-4">
                  <h3 className="font-display text-base font-bold text-[#1C1917] group-hover:text-[#9A3412] dark:text-[#FAF8F5]">
                    {cat.title}
                  </h3>
                  <p className="mt-0.5 line-clamp-1 text-xs text-[#78716C] dark:text-[#A89F95]">{cat.sub}</p>
                </div>
              </Link>
            ),
          )}
        </div>
      </section>

      {/* 4. DAILY FRESH BAKES & SIGNATURE PATISSERIE GRID */}
      <section className="mx-auto max-w-7xl px-4 py-12 md:px-8 md:py-16">
        <Reveal className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E7E2DA] pb-5 dark:border-[#2E2723]">
          <div>
            <p className="eyebrow text-[#B45309]">Freshly Made, Delivered with Care</p>
            <h2 className="mt-1.5 font-display text-3xl font-bold text-[#1C1917] dark:text-[#FAF8F5] sm:text-4xl">
              Daily Fresh Bakes &amp; Patisserie
            </h2>
          </div>
          <Link
            to="/menu"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E2DA] bg-white px-5 py-2 text-xs font-semibold text-[#1C1917] transition hover:border-[#9A3412] hover:text-[#9A3412] dark:border-[#2E2723] dark:bg-[#1E1916] dark:text-[#FAF8F5]"
          >
            Browse full menu <ArrowRight className="size-3.5" />
          </Link>
        </Reveal>

        {productsLoading ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="overflow-hidden rounded-2xl border border-[#E7E2DA] bg-white p-4 dark:border-[#2E2723] dark:bg-[#1E1916]"
              >
                <div className="aspect-[4/3] rounded-xl animate-shimmer" />
                <div className="mt-4 h-4 w-24 rounded animate-shimmer" />
                <div className="mt-2 h-6 w-3/4 rounded animate-shimmer" />
                <div className="mt-4 h-8 w-full rounded animate-shimmer" />
              </div>
            ))}
          </div>
        ) : featuredProducts.length > 0 ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featuredProducts.map((product, idx) => (
              <BakeryProductCard key={product.id} product={product} index={idx} />
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-2xl border border-[#E7E2DA] bg-white p-10 text-center text-sm text-[#78716C] dark:border-[#2E2723] dark:bg-[#1E1916] dark:text-[#A89F95]">
            Fresh catalogue items are being refreshed from the bakery counter. Visit{" "}
            <Link to="/menu" className="font-semibold text-[#9A3412] underline">
              Our Menu
            </Link>{" "}
            or ask Winnie – Your Sales Assistant in the bottom-right corner.
          </div>
        )}
      </section>

      {/* 5. CUSTOM CAKES, CHEF ERIC'S JOURNAL/RECIPES & 24/7 PICKUP EXPERIENCE */}
      <section className="mx-auto max-w-7xl px-4 py-12 md:px-8 md:py-20">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="relative overflow-hidden rounded-3xl border border-[#E7E2DA] bg-white shadow-xs dark:border-[#2E2723] dark:bg-[#1E1916] lg:col-span-7">
            <div className="grid h-full md:grid-cols-2">
              <div className="flex flex-col justify-between p-7 md:p-9">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF7ED] px-3 py-1 text-[0.68rem] font-semibold text-[#9A3412] dark:bg-[#9A3412]/20 dark:text-[#FDBA74]">
                    <Cake className="size-3.5" /> Order Your Favourite Cakes with Ease
                  </span>
                  <h2 className="mt-4 font-display text-3xl font-bold leading-tight text-[#1C1917] dark:text-[#FAF8F5]">
                    Sculpted celebration &amp; wedding tiers.
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-[#78716C] dark:text-[#C5BCB3]">
                    Choose your tiers, sponge pairing, ganache filling, inscription plaque, and pickup at{" "}
                    {doc.business.address || PICKUP_ADDRESS} ({doc.business.pickupLandmark || PICKUP_LANDMARK}) or
                    temperature-controlled courier delivery.
                  </p>
                  <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#B45309]">
                    <Clock className="size-3.5" /> {t("brand.availability247")}
                  </p>
                </div>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    to="/custom-cake"
                    className="inline-flex items-center gap-2 rounded-full bg-[#9A3412] px-6 py-3 text-xs font-semibold text-white transition hover:bg-[#7C2D12] active:scale-[0.98]"
                  >
                    Request Custom Cake <ArrowRight className="size-3.5" />
                  </Link>
                  <a
                    href={buildWhatsAppOrderUrl(
                      `Hello ${doc.business.brandName}! I would like to discuss a custom celebration cake.`,
                      doc.business.whatsappPhone,
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-5 py-3 text-xs font-semibold text-white transition hover:opacity-95"
                  >
                    <MessageCircle className="size-3.5" /> {t("nav.whatsappOrder")}
                  </a>
                </div>
              </div>
              <div className="relative min-h-[260px] overflow-hidden bg-[#F4EFE8] dark:bg-[#26201C]">
                <img
                  src={bakeryPhotos.subWeddingCake.src}
                  alt={bakeryPhotos.subWeddingCake.caption}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-3xl border border-[#E7E2DA] bg-white p-7 shadow-xs dark:border-[#2E2723] dark:bg-[#1E1916] lg:col-span-5 md:p-9">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF7ED] px-3 py-1 text-[0.68rem] font-semibold text-[#B45309] dark:bg-[#9A3412]/20 dark:text-[#FDBA74]">
                  <Sparkles className="size-3.5" /> Chef Eric&apos;s Atelier
                </span>
                <Link to="/recipes" className="text-xs font-semibold text-[#9A3412] hover:underline dark:text-[#F59E0B]">
                  44 Recipes →
                </Link>
              </div>
              <h2 className="mt-4 font-display text-2xl font-bold text-[#1C1917] dark:text-[#FAF8F5]">
                From the Master Book &amp; Journal
              </h2>
              <div className="mt-5 space-y-4">
                {publishedPosts.map((post) => {
                  const thumb = resolveSiteImage(post.coverKey, post.coverUrl);
                  return (
                    <Link
                      key={post.id}
                      to="/blog/$slug"
                      params={{ slug: post.slug }}
                      className="group flex items-center gap-3.5 rounded-2xl border border-[#E7E2DA] bg-[#FAF8F5] p-3 transition hover:border-[#B45309]/50 hover:bg-[#FFF7ED] dark:border-[#2E2723] dark:bg-[#14110F] dark:hover:bg-[#261E19]"
                    >
                      {thumb && (
                        <img
                          src={thumb.src}
                          alt={post.title}
                          loading="lazy"
                          className="size-16 shrink-0 rounded-xl object-cover"
                        />
                      )}
                      <div className="min-w-0">
                        <span className="text-[0.62rem] font-semibold uppercase tracking-wider text-[#B45309]">
                          {post.category}
                        </span>
                        <h3 className="truncate font-display text-sm font-bold text-[#1C1917] group-hover:text-[#9A3412] dark:text-[#FAF8F5]">
                          {post.title}
                        </h3>
                        <p className="mt-0.5 truncate text-xs text-[#78716C] dark:text-[#A89F95]">{post.excerpt}</p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-[#E7E2DA] pt-4 text-xs dark:border-[#2E2723]">
              <Link
                to="/master-book"
                className="inline-flex items-center gap-1.5 font-semibold text-[#1C1917] hover:text-[#9A3412] dark:text-[#FAF8F5]"
              >
                <BookOpen className="size-4 text-[#9A3412]" /> Explore Master Book
              </Link>
              <Link to="/blog" className="font-semibold text-[#9A3412] hover:underline dark:text-[#F59E0B]">
                Read Journal →
              </Link>
            </div>
          </div>
        </div>
      </section>

      <CustomSectionsRenderer sections={customSections} />
    </div>
  );
}
