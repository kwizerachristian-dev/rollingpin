import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import { Plus, Search, ShoppingBag, Sparkles, X } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { CheckoutDrawer } from "@/components/site/CheckoutDrawer";
import { CustomSectionsRenderer } from "@/components/site/CustomSections";
import {
  OvenHotBadge,
  PastryBoxFoldIcon,
  RollingPinLoader,
} from "@/components/site/SensoryMicroAnimations";
import { useCart } from "@/hooks/use-cart";
import { useSiteConfig } from "@/hooks/use-site-config";
import { buildProductCounters, enrichProducts, type CollectionSlug } from "@/lib/catalog";
import { listShopProducts } from "@/lib/catalog.functions";
import { useCurrency } from "@/lib/currency";
import { resolveSiteImage } from "@/lib/site-config";
import { cn } from "@/lib/utils";

type ShopSearch = {
  counter?: string | undefined;
  col?: string | undefined;
  q?: string | undefined;
};

interface UnifiedShopItem {
  id: string;
  slug: string;
  name: string;
  description: string;
  priceRwf: number;
  imageKey: string | null;
  imageUrl?: string | undefined;
  category: string;
  collectionSlug: CollectionSlug;
  badge: string;
  isSupabaseBacked: boolean;
  stockQuantity: number;
  sizes?: Array<{ label: string; priceDeltaRwf: number }>;
  flavours?: string[];
}

export const Route = createFileRoute("/shop/")({
  validateSearch: (search: Record<string, unknown>): ShopSearch => ({
    counter: typeof search["counter"] === "string" ? search["counter"] : undefined,
    col: typeof search["col"] === "string" ? search["col"] : undefined,
    q: typeof search["q"] === "string" ? search["q"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Bakery Boutique — The Rolling Pin Bakery & Atelier" },
      {
        name: "description",
        content:
          "Browse our live bakery catalogue of cakes, breads, pastries, treats, snacks, and savouries.",
      },
    ],
  }),
  component: UnifiedShopPage,
});

const OCCASION_CHIPS = [
  { id: "all", label: "All Occasions" },
  { id: "morning", label: "Morning Treats" },
  { id: "office", label: "Office Box" },
  { id: "birthday", label: "Birthday Ready" },
] as const;

function UnifiedShopPage() {
  const { counter: searchCounter, col: searchCol, q: searchQ } = Route.useSearch();
  const initialCounter = searchCounter || "all";

  const [selectedCounter, setSelectedCounter] = useState<string>(initialCounter);
  const [selectedCollection, setSelectedCollection] = useState<CollectionSlug | "">(
    searchCounter
      ? ""
      : searchCol === "cakes" ||
          searchCol === "breads" ||
          searchCol === "pastries-treats" ||
          searchCol === "snacks-savouries"
        ? searchCol
        : "",
  );
  const [occasion, setOccasion] = useState<(typeof OCCASION_CHIPS)[number]["id"]>("all");
  const [query, setQuery] = useState(searchQ ?? "");
  const [activeItem, setActiveItem] = useState<UnifiedShopItem | null>(null);
  const [chosenSizeIdx, setChosenSizeIdx] = useState(0);
  const [chosenFlavour, setChosenFlavour] = useState<string>("");
  const [addingId, setAddingId] = useState<string | null>(null);
  const [cartOpen, setCartOpen] = useState(false);

  const cart = useCart();
  const { formatPrice } = useCurrency();
  const { doc } = useSiteConfig(false);

  const productsQuery = useQuery({
    queryKey: ["shop-products"],
    queryFn: () => listShopProducts(),
    staleTime: 60_000,
  });

  const allItems: UnifiedShopItem[] = useMemo(() => {
    return enrichProducts(productsQuery.data ?? []).map<UnifiedShopItem>((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      description: p.description,
      priceRwf: p.price_rwf,
      imageKey: p.image_key,
      imageUrl: p.imageUrl,
      category: p.category,
      collectionSlug: p.collectionSlug,
      badge: p.collectionSlug === "cakes" ? "Made Fresh" : "Baked Today",
      isSupabaseBacked: true,
      stockQuantity: p.stockCount,
      sizes: p.sizes,
      flavours: p.flavours,
    }));
  }, [productsQuery.data]);

  const counters = useMemo(
    () => buildProductCounters(enrichProducts(productsQuery.data ?? [])),
    [productsQuery.data],
  );

  const visibleItems = useMemo(() => {
    const cleanQ = query.trim().toLowerCase();
    return allItems.filter((item) => {
      if (
        selectedCounter !== "all" &&
        item.category.trim().toLocaleLowerCase() !== selectedCounter.trim().toLocaleLowerCase()
      )
        return false;
      if (selectedCollection && item.collectionSlug !== selectedCollection) return false;
      if (occasion === "morning" && !["breads", "pastries-treats"].includes(item.collectionSlug))
        return false;
      if (
        occasion === "office" &&
        !["pastries-treats", "snacks-savouries"].includes(item.collectionSlug)
      )
        return false;
      if (occasion === "birthday" && !["cakes", "pastries-treats"].includes(item.collectionSlug))
        return false;
      if (cleanQ) {
        return `${item.name} ${item.description} ${item.category}`.toLowerCase().includes(cleanQ);
      }
      return true;
    });
  }, [allItems, selectedCounter, selectedCollection, occasion, query]);

  function addItemToBox(
    item: UnifiedShopItem,
    sizeDelta = 0,
    sizeLabel?: string,
    flavour?: string,
  ) {
    cart.add(
      {
        id: item.id,
        slug: item.slug,
        name: item.name,
        description: item.description,
        category: item.category,
        price_rwf: item.priceRwf,
        image_key: item.imageKey,
        featured: false,
      },
      {
        quantity: 1,
        unitPriceRwf: item.priceRwf + sizeDelta,
        orderType: "bakery",
        isSupabaseBacked: item.isSupabaseBacked,
        sizeLabel,
        flavour,
      },
    );
    setAddingId(item.id);
    toast.success(`Added ${item.name} to your pastry box.`);
    setTimeout(() => setAddingId(null), 480);
  }

  return (
    <div className="min-h-screen bg-[#FAF6F0] pt-24 pb-20 text-[#1D120C] dark:bg-[#130D0A] dark:text-[#F7EFE6]">
      {/* Editorial Boutique Header */}
      <section className="mx-auto max-w-7xl px-5 pb-8 md:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow text-[#C68343]">The Bakery Boutique</p>
            <h1 className="mt-2 font-display text-4xl font-semibold sm:text-6xl">
              Today&apos;s{" "}
              <em className="font-normal text-[#5E172E] dark:text-[#E6B177]">Counters</em>
            </h1>
            <p className="mt-2 max-w-xl text-sm text-[#6E5648] dark:text-[#BCA89B]">
              Browse our live bakery products, organized by category and updated from our Gikondo
              kitchen.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <Link
              to="/bespoke"
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#C68343]/50 bg-[#F4E6D4] px-4 text-xs font-bold text-[#5E172E] transition hover:bg-[#C68343] hover:text-[#1D120C]"
            >
              <Sparkles className="size-3.5" /> Custom Cake
            </Link>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[#1D120C] px-4 text-xs font-bold text-[#FAF6F0] dark:bg-[#C68343] dark:text-[#130D0A]"
            >
              <ShoppingBag className="size-3.5" /> Box ({cart.count})
            </button>
          </div>
        </div>
      </section>

      {/* Sticky Glassmorphic Filter Bar with Framer Motion layoutId Segmented Pills */}
      <div className="sticky top-16 z-30 border-y border-[#E5D9CB] bg-[#FAF6F0]/88 py-3 backdrop-blur-md md:top-[72px] dark:border-[#33261F] dark:bg-[#130D0A]/88">
        <div className="mx-auto max-w-7xl space-y-2.5 px-5 md:px-10">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex flex-1 gap-1.5 overflow-x-auto no-scrollbar">
              {[{ category: "all" }, ...counters].map((ctr) => {
                const active = selectedCounter === ctr.category;
                return (
                  <button
                    key={ctr.category}
                    type="button"
                    onClick={() => {
                      setSelectedCounter(ctr.category);
                      setSelectedCollection("");
                    }}
                    className={cn(
                      "relative min-h-[38px] shrink-0 rounded-full px-4 text-xs font-semibold transition",
                      active
                        ? "text-[#FAF6F0] dark:text-[#130D0A]"
                        : "text-[#6E5648] hover:text-[#1D120C] dark:text-[#BCA89B]",
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="shop-counter-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-[#1D120C] dark:bg-[#C68343]"
                      />
                    )}
                    <span className="relative z-10">
                      {ctr.category === "all" ? "All" : ctr.category}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#6E5648]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search cakes, breads, pastries…"
                className="min-h-[40px] w-full rounded-full border border-[#E5D9CB] bg-[#FDFBF8] pl-9 pr-4 text-xs outline-none focus:border-[#C68343] dark:border-[#33261F] dark:bg-[#1B130F]"
              />
            </div>
          </div>

          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            {OCCASION_CHIPS.map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => setOccasion(chip.id)}
                className={cn(
                  "shrink-0 rounded-full border px-3 py-1 text-[0.68rem] font-semibold transition",
                  occasion === chip.id
                    ? "border-[#5E172E] bg-[#5E172E] text-[#FAF6F0]"
                    : "border-[#E5D9CB] bg-[#FDFBF8] text-[#6E5648] hover:border-[#C68343] dark:border-[#33261F] dark:bg-[#1B130F] dark:text-[#BCA89B]",
                )}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Product Grid */}
      <section className="mx-auto max-w-7xl px-5 pt-10 md:px-10">
        {productsQuery.isLoading ? (
          <RollingPinLoader />
        ) : visibleItems.length === 0 ? (
          <div className="rounded-3xl border border-[#E5D9CB] bg-[#FDFBF8] p-12 text-center dark:border-[#33261F] dark:bg-[#1B130F]">
            <p className="font-display text-2xl font-bold">No items match your filter</p>
            <button
              type="button"
              onClick={() => {
                setSelectedCounter("all");
                setSelectedCollection("");
                setOccasion("all");
                setQuery("");
              }}
              className="mt-4 rounded-full bg-[#C68343] px-5 py-2 text-xs font-bold text-[#1D120C]"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visibleItems.map((item) => {
              const img = resolveSiteImage(item.imageKey, item.imageUrl);
              const isAdding = addingId === item.id;
              return (
                <motion.article
                  layout
                  layoutId={`card-${item.id}`}
                  key={item.id}
                  data-product-id={item.id}
                  data-product-slug={item.slug}
                  className="group flex flex-col overflow-hidden rounded-3xl border border-[#E5D9CB] bg-[#FDFBF8] shadow-2xs transition hover:border-[#C68343] hover:shadow-lg dark:border-[#33261F] dark:bg-[#1B130F]"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveItem(item);
                      setChosenSizeIdx(0);
                      setChosenFlavour(item.flavours?.[0] ?? "");
                    }}
                    className="relative aspect-[4/3] w-full overflow-hidden bg-[#F2EAE0] text-left dark:bg-[#211712]"
                  >
                    {img && (
                      <img
                        src={img.src}
                        alt={item.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    )}
                    <div className="absolute left-3 top-3">
                      <OvenHotBadge label={item.badge} />
                    </div>
                  </button>

                  <div className="flex flex-1 flex-col justify-between p-4">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveItem(item);
                        setChosenSizeIdx(0);
                        setChosenFlavour(item.flavours?.[0] ?? "");
                      }}
                      className="text-left"
                    >
                      <span className="text-[0.62rem] font-semibold uppercase tracking-wider text-[#6E5648] dark:text-[#BCA89B]">
                        {item.category}
                      </span>
                      <h2 className="mt-0.5 font-display text-2xl font-bold leading-snug text-[#1D120C] group-hover:text-[#5E172E] dark:text-[#F7EFE6] dark:group-hover:text-[#E6B177]">
                        {item.name}
                      </h2>
                      <p className="mt-1 line-clamp-1 text-xs text-[#6E5648] dark:text-[#BCA89B]">
                        {item.description}
                      </p>
                      <p className="mt-1 text-[0.68rem] font-semibold text-[#6E5648] dark:text-[#BCA89B]">
                        Stock: {item.stockQuantity}
                      </p>
                    </button>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#E5D9CB]/70 pt-3 dark:border-[#33261F]">
                      <span className="font-sans text-sm font-bold tabular-nums text-[#C68343]">
                        {formatPrice(item.priceRwf)}
                      </span>
                      <button
                        type="button"
                        onClick={() => addItemToBox(item)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#1D120C] px-4 text-xs font-semibold text-[#FAF6F0] transition hover:bg-[#5E172E] active:scale-[0.96] dark:bg-[#C68343] dark:text-[#130D0A]"
                      >
                        {isAdding ? <PastryBoxFoldIcon active /> : <Plus className="size-3.5" />}
                        <span>Add</span>
                      </button>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </section>

      {/* Framer Motion Shared-Element Product Detail Modal */}
      <AnimatePresence>
        {activeItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveItem(null)}
            className="fixed inset-0 z-[80] flex items-end justify-center bg-[#130D0A]/60 p-0 backdrop-blur-xs sm:items-center sm:p-5"
          >
            <motion.div
              layoutId={`card-${activeItem.id}`}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl overflow-hidden rounded-t-3xl border border-[#E5D9CB] bg-[#FDFBF8] shadow-2xl sm:rounded-3xl dark:border-[#33261F] dark:bg-[#1B130F]"
            >
              <div className="relative aspect-[16/10] bg-[#F2EAE0] dark:bg-[#211712]">
                {(() => {
                  const img = resolveSiteImage(activeItem.imageKey, activeItem.imageUrl);
                  return img ? (
                    <img
                      src={img.src}
                      alt={activeItem.name}
                      className="h-full w-full object-cover"
                    />
                  ) : null;
                })()}
                <button
                  type="button"
                  aria-label="Close detail"
                  onClick={() => setActiveItem(null)}
                  className="absolute right-3 top-3 inline-flex size-9 items-center justify-center rounded-full bg-[#1D120C]/80 text-[#FAF6F0]"
                >
                  <X className="size-4" />
                </button>
              </div>
              <div className="space-y-4 p-6">
                <div>
                  <span className="eyebrow text-[#C68343]">{activeItem.category}</span>
                  <h3 className="mt-1 font-display text-3xl font-bold">{activeItem.name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#6E5648] dark:text-[#BCA89B]">
                    {activeItem.description}
                  </p>
                </div>

                {activeItem.sizes && activeItem.sizes.length > 1 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-[#6E5648]">Size / Box</p>
                    <div className="flex flex-wrap gap-2">
                      {activeItem.sizes.map((sz, i) => (
                        <button
                          key={sz.label}
                          type="button"
                          onClick={() => setChosenSizeIdx(i)}
                          className={cn(
                            "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition",
                            chosenSizeIdx === i
                              ? "border-[#C68343] bg-[#F4E6D4] text-[#5E172E]"
                              : "border-[#E5D9CB] dark:border-[#33261F]",
                          )}
                        >
                          {sz.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {activeItem.flavours && activeItem.flavours.length > 1 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-[#6E5648]">Flavour</p>
                    <div className="flex flex-wrap gap-2">
                      {activeItem.flavours.map((fl) => (
                        <button
                          key={fl}
                          type="button"
                          onClick={() => setChosenFlavour(fl)}
                          className={cn(
                            "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition",
                            chosenFlavour === fl
                              ? "border-[#5E172E] bg-[#5E172E] text-[#FAF6F0]"
                              : "border-[#E5D9CB] dark:border-[#33261F]",
                          )}
                        >
                          {fl}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between border-t border-[#E5D9CB] pt-4 dark:border-[#33261F]">
                  <span className="font-display text-2xl font-bold tabular-nums text-[#C68343]">
                    {formatPrice(
                      activeItem.priceRwf + (activeItem.sizes?.[chosenSizeIdx]?.priceDeltaRwf ?? 0),
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      addItemToBox(
                        activeItem,
                        activeItem.sizes?.[chosenSizeIdx]?.priceDeltaRwf ?? 0,
                        activeItem.sizes?.[chosenSizeIdx]?.label,
                        chosenFlavour || undefined,
                      );
                      setActiveItem(null);
                    }}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#1D120C] px-7 text-sm font-bold text-[#FAF6F0] hover:bg-[#5E172E] dark:bg-[#C68343] dark:text-[#130D0A]"
                  >
                    <PastryBoxFoldIcon active /> Add to Pastry Box
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <CustomSectionsRenderer sections={doc.pages.shop} />
      <CheckoutDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </div>
  );
}
