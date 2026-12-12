import { queryOptions, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Cake, Search, ShoppingBag, Tag, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { BakeryBreadcrumbs } from "@/components/site/BakeryBreadcrumbs";
import { BakeryProductCard } from "@/components/site/BakeryProductCard";
import { CheckoutDrawer } from "@/components/site/CheckoutDrawer";
import { CustomSectionsRenderer } from "@/components/site/CustomSections";
import { WhyChooseUsBand } from "@/components/site/WhyChooseUsBand";
import { useCart } from "@/hooks/use-cart";
import { useSiteConfig } from "@/hooks/use-site-config";
import { BAKERY_COLLECTIONS, enrichProducts, type CollectionSlug } from "@/lib/catalog";
import { listShopProducts } from "@/lib/catalog.functions";
import { listPublicBannersAndPromotions } from "@/lib/commerce.functions";
import { useI18n, type TranslationKey } from "@/lib/i18n";
import { resolveSiteImage } from "@/lib/site-config";
import { cn } from "@/lib/utils";

type ShopSearch = { col?: string | undefined; basket?: string | undefined };

const productsQueryOptions = queryOptions({
  queryKey: ["shop-products"],
  queryFn: () => listShopProducts(),
  staleTime: 60_000,
});

export const Route = createFileRoute("/shop/")({
  validateSearch: (search: Record<string, unknown>): ShopSearch => ({
    col: typeof search["col"] === "string" && search["col"] ? search["col"] : undefined,
    basket: typeof search["basket"] === "string" ? search["basket"] : undefined,
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(productsQueryOptions),
  head: () => ({
    meta: [
      { title: "Bakery Shop — The Rolling Pin Bakery" },
      { name: "description", content: "Browse Cakes, Breads, Pastries & Treats, and Snacks & Savouries from The Rolling Pin Bakery." },
    ],
  }),
  component: ShopIndexPage,
});

function ShopIndexPage() {
  const { col, basket } = Route.useSearch();
  const { data: rawProducts } = useSuspenseQuery(productsQueryOptions);
  const products = useMemo(() => enrichProducts(rawProducts), [rawProducts]);

  const [query, setQuery] = useState("");
  const [selectedCollection, setSelectedCollection] = useState<"all" | CollectionSlug>(
    (col as CollectionSlug) || "all",
  );
  const [sortBy, setSortBy] = useState<"featured" | "price-asc" | "price-desc">("featured");
  const [cartOpen, setCartOpen] = useState(basket === "open");

  const cart = useCart();
  const { doc } = useSiteConfig(false);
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

  const shopBanners = useMemo(
    () => (campaignsData?.banners ?? []).filter((b) => b.placement === "shop" || b.placement === "homepage_promo"),
    [campaignsData?.banners],
  );

  useEffect(() => {
    if (basket === "open") setCartOpen(true);
  }, [basket]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCollection !== "all" && p.collectionSlug !== selectedCollection) return false;
      if (q) {
        const text = `${p.name} ${p.description} ${p.collectionTitle} ${p.subcategoryName}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
    if (sortBy === "price-asc") return [...list].sort((a, b) => a.price_rwf - b.price_rwf);
    if (sortBy === "price-desc") return [...list].sort((a, b) => b.price_rwf - a.price_rwf);
    return [...list].sort((a, b) => Number(b.featured) - Number(a.featured));
  }, [products, query, selectedCollection, sortBy]);

  return (
    <div className="bg-ivory text-[#281A17] dark:bg-[#14110F] dark:text-[#FAF8F5]">
      <section className="border-b border-border bg-cream/75 pt-28 pb-10 dark:border-[#2E2723] dark:bg-[#1E1916] md:pt-36 md:pb-14">
        <div className="mx-auto max-w-7xl px-5 md:px-10">
          <BakeryBreadcrumbs items={[{ label: t("nav.orderOnline") }]} />
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <h1 className="font-display text-4xl text-[#281A17] dark:text-[#FAF8F5] sm:text-6xl">{t("menu.title")}</h1>
              <p className="mt-3 max-w-2xl text-base text-[#74645B] dark:text-[#C5BCB3]">{t("menu.subtitle")}</p>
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
                className="inline-flex items-center gap-2 rounded bg-burgundy px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white"
              >
                <ShoppingBag className="size-4 text-gold-warm" /> {t("nav.cart")} · {cart.count}
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-12 md:px-10">
        {shopBanners.length > 0 && (
          <div className="mb-8 grid gap-4 md:grid-cols-2">
            {shopBanners.slice(0, 2).map((b) => {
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
                      <Tag className="size-3" /> {t("nav.menu")}
                    </span>
                    <h2 className="mt-2 font-display text-2xl font-bold">{b.title}</h2>
                    <p className="mt-1 text-xs text-[#E7E2DA]">{b.subtitle}</p>
                    {b.cta_to && (
                      <Link
                        to={b.cta_to as "/menu"}
                        className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-[#1C1917]"
                      >
                        {b.cta_text || "Explore"} <ArrowRight className="size-3" />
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
            onClick={() => setSelectedCollection("all")}
            className={cn(
              "shrink-0 rounded-full border px-5 py-2 text-xs font-semibold uppercase tracking-wider",
              selectedCollection === "all" ? "border-burgundy bg-burgundy text-white" : "border-border bg-white",
            )}
          >
            {t("collection.all")}
          </button>
          {BAKERY_COLLECTIONS.map((item) => (
            <button
              key={item.slug}
              type="button"
              onClick={() => setSelectedCollection(item.slug)}
              className={cn(
                "shrink-0 rounded-full border px-5 py-2 text-xs font-semibold uppercase tracking-wider",
                selectedCollection === item.slug ? "border-burgundy bg-burgundy text-white" : "border-border bg-white",
              )}
            >
              {t(item.translationKey as TranslationKey, item.title)}
            </button>
          ))}
        </div>

        <div className="mt-6 flex flex-col gap-4 rounded border border-border bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex flex-1 items-center gap-3">
            <Search className="size-4 text-[#8c6313]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("menu.searchPlaceholder")}
              className="w-full bg-transparent text-sm outline-none"
            />
            {query && (
              <button type="button" onClick={() => setQuery("")} aria-label="Clear">
                <X className="size-4" />
              </button>
            )}
          </label>
          <select
            aria-label="Sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="rounded border border-border bg-ivory px-3 py-2 text-xs"
          >
            <option value="featured">{t("menu.sortFeatured")}</option>
            <option value="price-asc">{t("menu.sortPriceAsc")}</option>
            <option value="price-desc">{t("menu.sortPriceDesc")}</option>
          </select>
        </div>

        {visible.length === 0 ? (
          <div className="mt-10 rounded border border-border bg-white py-16 text-center">
            <p className="font-display text-2xl">{t("menu.noResults")}</p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSelectedCollection("all");
              }}
              className="mt-4 rounded bg-burgundy px-5 py-2 text-xs font-semibold uppercase tracking-wider text-white"
            >
              {t("menu.resetFilters")}
            </button>
          </div>
        ) : (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {visible.map((product, index) => (
              <BakeryProductCard key={product.id} product={product} index={index} />
            ))}
          </div>
        )}
      </section>

      <CustomSectionsRenderer sections={doc.pages.shop} />
      <WhyChooseUsBand />
      <CheckoutDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </div>
  );
}
