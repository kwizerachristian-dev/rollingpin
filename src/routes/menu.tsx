import { queryOptions, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Cake, Search, ShoppingBag, Tag, X } from "lucide-react";
import { useMemo, useState } from "react";
import { BakeryBreadcrumbs } from "@/components/site/BakeryBreadcrumbs";
import { BakeryProductCard } from "@/components/site/BakeryProductCard";
import { CheckoutDrawer } from "@/components/site/CheckoutDrawer";
import { WhyChooseUsBand } from "@/components/site/WhyChooseUsBand";
import { useCart } from "@/hooks/use-cart";
import {
  BAKERY_COLLECTIONS,
  enrichProducts,
  type CollectionSlug,
} from "@/lib/catalog";
import { listShopProducts } from "@/lib/catalog.functions";
import { listPublicBannersAndPromotions } from "@/lib/commerce.functions";
import { useI18n, type TranslationKey } from "@/lib/i18n";
import { resolveSiteImage } from "@/lib/site-config";
import { cn } from "@/lib/utils";

const menuProductsQueryOptions = queryOptions({
  queryKey: ["shop-products"],
  queryFn: () => listShopProducts(),
  staleTime: 60_000,
});

type MenuSearch = { q?: string | undefined; col?: string | undefined };

export const Route = createFileRoute("/menu")({
  validateSearch: (search: Record<string, unknown>): MenuSearch => ({
    q: typeof search["q"] === "string" && search["q"] ? search["q"] : undefined,
    col: typeof search["col"] === "string" && search["col"] ? search["col"] : undefined,
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(menuProductsQueryOptions),
  head: () => ({
    meta: [
      { title: "Our Menu — Complete Bakery Catalogue | The Rolling Pin Bakery" },
      {
        name: "description",
        content:
          "Browse the complete bakery menu at The Rolling Pin Bakery: Cakes, Breads, Pastries & Treats, and Snacks & Savouries with real RWF pricing.",
      },
    ],
  }),
  component: BakeryMenuPage,
});

function BakeryMenuPage() {
  const { q, col } = Route.useSearch();
  const { data: rawProducts } = useSuspenseQuery(menuProductsQueryOptions);
  const products = useMemo(() => enrichProducts(rawProducts), [rawProducts]);

  const [query, setQuery] = useState(q ?? "");
  const [selectedCollection, setSelectedCollection] = useState<"all" | CollectionSlug>(
    (col as CollectionSlug) || "all",
  );
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>("All");
  const [sortBy, setSortBy] = useState<"featured" | "price-asc" | "price-desc" | "newest">("featured");
  const [onlyAvailable, setOnlyAvailable] = useState(true);
  const [cartOpen, setCartOpen] = useState(false);

  const cart = useCart();
  const { t } = useI18n();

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
  const menuBanners = useMemo(
    () => (campaignsData?.banners ?? []).filter((b) => b.placement === "menu" || b.placement === "shop"),
    [campaignsData?.banners],
  );

  const activeCollectionObj =
    selectedCollection === "all"
      ? null
      : BAKERY_COLLECTIONS.find((c) => c.slug === selectedCollection) ?? null;

  const subcategoryChoices = activeCollectionObj
    ? activeCollectionObj.subcategories
    : BAKERY_COLLECTIONS.flatMap((c) => c.subcategories);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCollection !== "all" && p.collectionSlug !== selectedCollection) return false;
      if (selectedSubcategory !== "All" && p.subcategoryName !== selectedSubcategory) return false;
      if (onlyAvailable && !p.available) return false;
      if (q) {
        const hay = `${p.name} ${p.description} ${p.collectionTitle} ${p.subcategoryName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === "price-asc") return [...list].sort((a, b) => a.price_rwf - b.price_rwf);
    if (sortBy === "price-desc") return [...list].sort((a, b) => b.price_rwf - a.price_rwf);
    if (sortBy === "newest") return [...list].reverse();
    return [...list].sort((a, b) => Number(b.featured) - Number(a.featured));
  }, [products, query, selectedCollection, selectedSubcategory, sortBy, onlyAvailable]);

  return (
    <div className="bg-ivory text-[#281A17] dark:bg-[#14110F] dark:text-[#FAF8F5]">
      {/* Page Header */}
      <section className="border-b border-border bg-cream/75 pt-28 pb-10 dark:border-[#2E2723] dark:bg-[#1E1916] md:pt-36 md:pb-14">
        <div className="mx-auto max-w-7xl px-5 md:px-10">
          <BakeryBreadcrumbs items={[{ label: t("nav.menu") }]} />
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <h1 className="font-display text-4xl text-[#281A17] dark:text-[#FAF8F5] sm:text-6xl">
                {t("menu.title")}
              </h1>
              <p className="mt-3 max-w-2xl text-base text-[#74645B] dark:text-[#C5BCB3] sm:text-lg">
                {t("menu.subtitle")}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/custom-cake"
                className="inline-flex items-center gap-2 rounded border border-burgundy bg-white px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-burgundy transition hover:bg-burgundy hover:text-white"
              >
                <Cake className="size-4" /> {t("collection.requestCustomCake")}
              </Link>
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="inline-flex items-center gap-2 rounded bg-burgundy px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-burgundy-dark"
              >
                <ShoppingBag className="size-4 text-gold-warm" /> {t("nav.cart")} · {cart.count}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Main 4-Collection Tabs & Filters */}
      <section className="mx-auto max-w-7xl px-5 py-10 md:px-10">
        {menuBanners.length > 0 && (
          <div className="mb-6 grid gap-4 md:grid-cols-2">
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
                      <Tag className="size-3" /> Bakery Highlight
                    </span>
                    <h2 className="mt-2 font-display text-2xl font-bold">{b.title}</h2>
                    <p className="mt-1 text-xs text-[#E7E2DA]">{b.subtitle}</p>
                    {b.cta_to && (
                      <Link
                        to={b.cta_to as "/menu"}
                        className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-[#1C1917]"
                      >
                        {b.cta_text || "Order Now"} <ArrowRight className="size-3" />
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <div className="flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none]">
          <button
            type="button"
            onClick={() => {
              setSelectedCollection("all");
              setSelectedSubcategory("All");
            }}
            className={cn(
              "shrink-0 rounded-full border px-5 py-2.5 text-xs font-semibold uppercase tracking-wider transition",
              selectedCollection === "all"
                ? "border-burgundy bg-burgundy text-white"
                : "border-border bg-white text-[#281A17] hover:border-burgundy",
            )}
          >
            {t("collection.all")}
          </button>
          {BAKERY_COLLECTIONS.map((col) => (
            <button
              key={col.slug}
              type="button"
              onClick={() => {
                setSelectedCollection(col.slug);
                setSelectedSubcategory("All");
              }}
              className={cn(
                "shrink-0 rounded-full border px-5 py-2.5 text-xs font-semibold uppercase tracking-wider transition",
                selectedCollection === col.slug
                  ? "border-burgundy bg-burgundy text-white"
                  : "border-border bg-white text-[#281A17] hover:border-burgundy",
              )}
            >
              {t(col.translationKey as TranslationKey, col.title)}
            </button>
          ))}
        </div>

        {/* Subcategory pills */}
        <div className="mt-4 flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none]">
          <button
            type="button"
            onClick={() => setSelectedSubcategory("All")}
            className={cn(
              "shrink-0 rounded border px-3.5 py-1.5 text-xs transition",
              selectedSubcategory === "All"
                ? "border-gold bg-gold/25 font-semibold text-[#281A17]"
                : "border-border bg-white text-[#74645B] hover:border-gold",
            )}
          >
            {t("collection.all")}
          </button>
          {subcategoryChoices.map((sub) => (
            <button
              key={sub.slug}
              type="button"
              onClick={() => setSelectedSubcategory(sub.name)}
              className={cn(
                "shrink-0 rounded border px-3.5 py-1.5 text-xs transition",
                selectedSubcategory === sub.name
                  ? "border-gold bg-gold/25 font-semibold text-[#281A17]"
                  : "border-border bg-white text-[#74645B] hover:border-gold",
              )}
            >
              {t(sub.translationKey as TranslationKey, sub.name)}
            </button>
          ))}
        </div>

        {/* Search & Sort Controls */}
        <div className="mt-6 flex flex-col gap-4 rounded-md border border-border bg-white p-4 md:flex-row md:items-center md:justify-between">
          <label className="flex flex-1 items-center gap-3 border-b border-border pb-2 md:border-b-0 md:pb-0">
            <Search className="size-4 text-[#8c6313]" />
            <span className="sr-only">Search menu</span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("menu.searchPlaceholder")}
              className="w-full bg-transparent text-sm outline-none placeholder:text-[#74645B]"
            />
            {query && (
              <button type="button" onClick={() => setQuery("")} aria-label="Clear search">
                <X className="size-4 text-[#74645B]" />
              </button>
            )}
          </label>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#281A17]">
              <input
                type="checkbox"
                checked={onlyAvailable}
                onChange={(e) => setOnlyAvailable(e.target.checked)}
                className="accent-burgundy"
              />
              {t("menu.availableOnly")}
            </label>

            <select
              aria-label="Sort menu items"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="rounded border border-border bg-ivory px-3 py-2 text-xs font-medium outline-none focus:border-burgundy"
            >
              <option value="featured">{t("menu.sortFeatured")}</option>
              <option value="price-asc">{t("menu.sortPriceAsc")}</option>
              <option value="price-desc">{t("menu.sortPriceDesc")}</option>
              <option value="newest">{t("menu.sortNewest")}</option>
            </select>
          </div>
        </div>

        {/* Catalogue Grid */}
        {filtered.length === 0 ? (
          <div className="mt-10 rounded-md border border-border bg-white py-16 text-center">
            <p className="font-display text-3xl text-[#281A17]">{t("menu.noResults")}</p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSelectedCollection("all");
                setSelectedSubcategory("All");
              }}
              className="mt-5 rounded bg-burgundy px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white"
            >
              {t("menu.resetFilters")}
            </button>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((product, idx) => (
              <BakeryProductCard key={product.id} product={product} index={idx} />
            ))}
          </div>
        )}
      </section>

      <WhyChooseUsBand />
      <CheckoutDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </div>
  );
}
