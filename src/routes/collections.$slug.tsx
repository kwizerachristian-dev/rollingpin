import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useMemo, useState } from "react";
import { BakeryBreadcrumbs } from "@/components/site/BakeryBreadcrumbs";
import { BakeryProductCard } from "@/components/site/BakeryProductCard";
import { WhyChooseUsBand } from "@/components/site/WhyChooseUsBand";
import {
  enrichProducts,
  getCollectionBySlug,
  type CollectionSubcategory,
} from "@/lib/catalog";
import { listShopProducts } from "@/lib/catalog.functions";
import { useI18n, type TranslationKey } from "@/lib/i18n";
import { resolveSiteImage } from "@/lib/site-config";
import { cn } from "@/lib/utils";

const productsQueryOptions = queryOptions({
  queryKey: ["shop-products"],
  queryFn: () => listShopProducts(),
  staleTime: 60_000,
});

export const Route = createFileRoute("/collections/$slug")({
  loader: ({ context, params }) => {
    const col = getCollectionBySlug(params.slug);
    if (!col) throw notFound();
    return context.queryClient.ensureQueryData(productsQueryOptions);
  },
  head: ({ params }) => {
    const col = getCollectionBySlug(params.slug);
    return {
      meta: [
        {
          title: col
            ? `${col.title} Collection — The Rolling Pin Bakery`
            : "Collection — The Rolling Pin Bakery",
        },
        {
          name: "description",
          content: col
            ? `Explore ${col.title} at The Rolling Pin Bakery in Kigali: ${col.subcategories.map((s) => s.name).join(", ")}.`
            : "Bakery collection at The Rolling Pin Bakery.",
        },
      ],
    };
  },
  component: CollectionDetailPage,
});

function CollectionDetailPage() {
  const { slug } = Route.useParams();
  const collection = getCollectionBySlug(slug);
  if (!collection) throw notFound();

  const { data: rawProducts } = useSuspenseQuery(productsQueryOptions);
  const { t } = useI18n();
  const [selectedSub, setSelectedSub] = useState<string>("All");

  const heroPhoto = resolveSiteImage(collection.heroImageKey);
  const collectionTitle = t(collection.translationKey as TranslationKey, collection.title);

  const collectionProducts = useMemo(() => {
    const enriched = enrichProducts(rawProducts).filter(
      (p) => p.collectionSlug === collection.slug,
    );
    if (selectedSub === "All") return enriched;
    return enriched.filter((p) => p.subcategoryName === selectedSub);
  }, [rawProducts, collection.slug, selectedSub]);

  const handleSelectSub = (sub: CollectionSubcategory) => {
    setSelectedSub(sub.name);
    document.getElementById("collection-products")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="bg-ivory text-[#281A17]">
      {/* 2 & 3. Photographic Hero Banner + Breadcrumbs */}
      <section className="relative overflow-hidden bg-burgundy-dark pt-24 text-ivory md:pt-28">
        {heroPhoto && (
          <img
            src={heroPhoto.src}
            alt={collectionTitle}
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />
        )}
        <div className="relative mx-auto max-w-7xl px-5 py-12 md:px-10 md:py-20">
          <BakeryBreadcrumbs
            onDark
            items={[
              { label: t("nav.collections"), to: "/collections" },
              { label: collectionTitle },
            ]}
          />
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="eyebrow text-gold-warm">{t("nav.collections")}</p>
              <h1 className="mt-3 font-display text-4xl uppercase tracking-tight sm:text-6xl">
                {collectionTitle}
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-ivory/85 sm:text-lg">
                {t(collection.descriptionKey as TranslationKey)}
              </p>
            </div>
            {heroPhoto && (
              <div className="lg:col-span-5">
                <div className="overflow-hidden rounded-lg border border-gold/40 bg-white/10 p-1.5 backdrop-blur-xs">
                  <img
                    src={heroPhoto.src}
                    alt={collectionTitle}
                    className="aspect-[4/3] w-full rounded object-cover"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 5 & 6. Subcategory Filters + Subcategory Cards (2 cols mobile, 3 cols desktop) */}
      <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-5 md:px-10 md:pt-16">
        <div className="flex flex-wrap items-center gap-2 border-b border-border pb-6">
          <button
            type="button"
            onClick={() => setSelectedSub("All")}
            className={cn(
              "rounded-full border px-4 py-2 text-xs font-semibold uppercase tracking-wider transition",
              selectedSub === "All"
                ? "border-burgundy bg-burgundy text-white"
                : "border-border bg-white text-[#281A17] hover:border-burgundy",
            )}
          >
            {t("collection.all")} {collectionTitle}
          </button>
          {collection.subcategories.map((sub) => (
            <button
              key={sub.slug}
              type="button"
              onClick={() => setSelectedSub(sub.name)}
              className={cn(
                "rounded-full border px-4 py-2 text-xs font-semibold uppercase tracking-wider transition",
                selectedSub === sub.name
                  ? "border-burgundy bg-burgundy text-white"
                  : "border-border bg-white text-[#281A17] hover:border-burgundy",
              )}
            >
              {t(sub.translationKey as TranslationKey, sub.name)}
            </button>
          ))}
        </div>

        <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6">
          {collection.subcategories.map((sub) => {
            const subImg = resolveSiteImage(sub.imageKey);
            return (
              <article
                key={sub.slug}
                className="group flex flex-col overflow-hidden rounded-md border border-border bg-white shadow-2xs transition hover:border-gold hover:shadow-md"
              >
                <div className="aspect-[4/3] overflow-hidden bg-cream">
                  {subImg && (
                    <img
                      src={subImg.src}
                      alt={t(sub.translationKey as TranslationKey, sub.name)}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  )}
                </div>
                <div className="flex flex-1 flex-col p-4 sm:p-5">
                  <h2 className="font-display text-lg font-semibold text-[#281A17] sm:text-2xl">
                    {t(sub.translationKey as TranslationKey, sub.name)}
                  </h2>
                  <p className="mt-2 flex-1 text-xs leading-relaxed text-[#74645B] sm:text-sm">
                    {t(sub.descriptionKey as TranslationKey)}
                  </p>
                  <div className="mt-4 pt-3 border-t border-border">
                    {sub.isCustomAction ? (
                      <Link
                        to="/custom-cake"
                        className="inline-flex items-center gap-1.5 rounded bg-gold px-4 py-2 text-[0.68rem] font-semibold uppercase tracking-wider text-[#281A17] transition hover:bg-gold-warm"
                      >
                        {t("collection.requestCustomCake")} <ArrowRight className="size-3.5" />
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSelectSub(sub)}
                        className="inline-flex items-center gap-1.5 rounded bg-burgundy px-4 py-2 text-[0.68rem] font-semibold uppercase tracking-wider text-white transition hover:bg-burgundy-dark"
                      >
                        {t("collection.viewProducts")} <ArrowRight className="size-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 7. Real Database Product Listings */}
      <section id="collection-products" className="mx-auto max-w-7xl px-5 py-14 md:px-10 md:py-20">
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-border pb-4">
          <h2 className="font-display text-3xl text-[#281A17]">
            {selectedSub === "All" ? collectionTitle : selectedSub}
          </h2>
          <Link
            to="/menu"
            className="text-xs font-semibold uppercase tracking-wider text-burgundy hover:underline"
          >
            {t("home.featured.viewAll")} →
          </Link>
        </div>

        {collectionProducts.length === 0 ? (
          <div className="mt-8 rounded-md border border-border bg-white p-10 text-center">
            <p className="font-display text-2xl text-[#281A17]">{t("collection.empty")}</p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              {selectedSub !== "All" && (
                <button
                  type="button"
                  onClick={() => setSelectedSub("All")}
                  className="rounded border border-burgundy px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-burgundy"
                >
                  {t("collection.all")} {collectionTitle}
                </button>
              )}
              <Link
                to={collection.slug === "cakes" ? "/custom-cake" : "/menu"}
                className="rounded bg-burgundy px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white"
              >
                {collection.slug === "cakes"
                  ? t("collection.requestCustomCake")
                  : t("home.featured.viewAll")}
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {collectionProducts.map((product, idx) => (
              <BakeryProductCard key={product.id} product={product} index={idx} />
            ))}
          </div>
        )}
      </section>

      {/* 8. Promotional Banner */}
      <section className="bg-burgundy py-14 text-center text-ivory md:py-20">
        <div className="mx-auto max-w-4xl px-5 md:px-10">
          <p className="font-script text-3xl text-gold-warm">The Rolling Pin Bakery</p>
          <h2 className="mt-2 font-display text-3xl sm:text-5xl">
            {t(collection.promoTitleKey as TranslationKey)}
          </h2>
          <Link
            to={collection.promoCtaTo}
            className="mt-7 inline-flex items-center gap-2 rounded bg-gold px-8 py-4 text-xs font-semibold uppercase tracking-[0.2em] text-[#281A17] transition hover:bg-gold-warm"
          >
            {t(collection.promoCtaKey as TranslationKey)} <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>

      {/* 9. Brand Benefits */}
      <WhyChooseUsBand />
    </div>
  );
}
