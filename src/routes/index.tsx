import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Clock, MapPin, MessageCircle, Plus, Sparkles } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { bakeryPhotos } from "@/assets/bakery";
import { CakeAnatomyScroll } from "@/components/site/CakeAnatomyScroll";
import { CustomSectionsRenderer } from "@/components/site/CustomSections";
import { SensoryHeroShader } from "@/components/site/SensoryHeroShader";
import { OvenHotBadge, PastryBoxFoldIcon } from "@/components/site/SensoryMicroAnimations";
import { useCart } from "@/hooks/use-cart";
import { useSiteConfig } from "@/hooks/use-site-config";
import { enrichProducts, resolveShopCounter, type ShopCounterSlug } from "@/lib/catalog";
import { listShopProducts } from "@/lib/catalog.functions";
import {
  buildWhatsAppOrderUrl,
  MAPS_URL_DEFAULT,
  PICKUP_ADDRESS,
  PICKUP_LANDMARK,
} from "@/lib/contact";
import { useCurrency } from "@/lib/currency";
import { useEditorialMotion } from "@/lib/motion";
import { resolveSiteImage } from "@/lib/site-config";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "The Rolling Pin Bakery & Atelier — Kigali, Rwanda" },
      {
        name: "description",
        content:
          "Parisian haute patisserie meets warm Kigali craft. Hand-laminated croissants, Blackberry Opera cake, artisan breads & custom celebration tiers at 785 KK 785 St, Gikondo.",
      },
    ],
  }),
  component: SensoryHome,
});

const FIVE_COUNTERS: Array<{
  title: string;
  italic: string;
  sub: string;
  counter: ShopCounterSlug;
  image: string;
}> = [
  {
    title: "Viennoiserie &",
    italic: "Breads",
    sub: "Cultured-butter croissants, pain chocolat & hearth loaves",
    counter: "viennoiserie",
    image: bakeryPhotos.collectionBreads.src,
  },
  {
    title: "Patisserie &",
    italic: "Tarts",
    sub: "Glazed strawberry, dark couverture & mixed fruit tarts",
    counter: "tarts-pies",
    image: bakeryPhotos.collectionPastries.src,
  },
  {
    title: "Celebration",
    italic: "Cakes",
    sub: "Birthday, chocolate, marble & sculpted multi-tier centrepieces",
    counter: "cakes",
    image: bakeryPhotos.collectionCakes.src,
  },
  {
    title: "Savouries &",
    italic: "Snacks",
    sub: "Flaky sausage rolls, spiced samosas & warm meat pies",
    counter: "savouries",
    image: bakeryPhotos.collectionSnacks.src,
  },
  {
    title: "Atelier",
    italic: "Café",
    sub: "Single-origin espresso, cappuccino, hot cocoa & morning plates",
    counter: "cafe",
    image: bakeryPhotos.subCroissants.src,
  },
];

function SensoryHome() {
  const pageRef = useRef<HTMLDivElement>(null);
  useEditorialMotion(pageRef);

  const cart = useCart();
  const { formatPrice } = useCurrency();
  const { doc, getPageSections } = useSiteConfig(false);
  const customSections = getPageSections("home").filter((s) => s.custom && s.visible);
  const [addingId, setAddingId] = useState<string | null>(null);

  const { data: rawProducts = [] } = useQuery({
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

  const products = useMemo(() => enrichProducts(rawProducts), [rawProducts]);
  const hearthItems = useMemo(() => {
    const base = products.slice(0, 10);
    return base.length > 0 ? [...base, ...base] : [];
  }, [products]);

  function handleQuickAdd(product: (typeof products)[number]) {
    cart.add(product, {
      quantity: 1,
      orderType: "bakery",
      isSupabaseBacked: product.isSupabaseBacked,
    });
    setAddingId(product.id);
    toast.success(`Added ${product.name} to your pastry box.`);
    setTimeout(() => setAddingId(null), 500);
  }

  const address = doc.business.address || PICKUP_ADDRESS;
  const landmark = doc.business.pickupLandmark || PICKUP_LANDMARK;
  const mapUrl = doc.business.googleMapsUrl || MAPS_URL_DEFAULT;

  return (
    <div ref={pageRef} className="min-h-screen overflow-x-clip bg-[#FAF6F0] text-[#1D120C] dark:bg-[#130D0A] dark:text-[#F7EFE6]">
      {/* ABOVE-THE-FOLD SENSORY HERO with GPU GLSL Steam & Couverture Glaze Shader */}
      <section className="relative flex min-h-[86svh] w-full items-end overflow-hidden bg-[#1D120C] pt-28 pb-16 text-[#FAF6F0] md:items-center md:pb-20">
        <img
          src={bakeryPhotos.heroAssortment.src}
          alt="Macro photograph of laminated croissants, dark couverture cakes, and warm artisan loaves"
          className="animate-ken-burns absolute inset-0 z-0 h-full w-full object-cover object-center opacity-70"
        />
        <div className="absolute inset-0 z-[1] bg-gradient-to-t from-[#1D120C] via-[#1D120C]/60 to-[#1D120C]/35 md:bg-gradient-to-r md:from-[#1D120C]/92 md:via-[#1D120C]/58 md:to-transparent" />
        <SensoryHeroShader />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-5 md:px-10">
          <div data-hero-frame className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#C68343]/50 bg-[#1D120C]/70 px-3.5 py-1.5 text-[0.7rem] font-semibold tracking-wide text-[#FAF6F0] backdrop-blur-md">
              <span className="size-2 animate-pulse rounded-full bg-[#2D6A4F]" />
              4:30 AM Bake Batch Live · Fast Kigali Courier
            </span>

            <h1 className="mt-5 font-display text-5xl font-semibold leading-[0.98] tracking-tight sm:text-6xl lg:text-[5.1rem]">
              Parisian craft,{" "}
              <em className="font-normal text-[#E6B177]">warm Kigali</em> ovens.
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-relaxed text-[#E7D8CA] sm:text-base">
              Hand-laminated croissants, glossy Blackberry Opera cake, and stone-hearth loaves finished every dawn at{" "}
              <strong className="font-semibold text-[#FAF6F0]">{address}</strong>.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/shop"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#C68343] px-7 text-sm font-bold text-[#1D120C] shadow-lg transition hover:bg-[#d99b56] active:scale-[0.98]"
              >
                Explore Today&apos;s Bakes <ArrowRight className="size-4" />
              </Link>
              <Link
                to="/bespoke"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-[#FAF6F0]/40 bg-[#1D120C]/50 px-7 text-sm font-semibold text-[#FAF6F0] backdrop-blur-sm transition hover:border-[#C68343] hover:text-[#E6B177]"
              >
                <Sparkles className="size-4 text-[#C68343]" /> Build a Custom Cake
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#D8C9BC]">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="size-3.5 text-[#C68343]" /> Online &amp; WhatsApp 24/7
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-3.5 text-[#C68343]" /> Counter Pickup 07:00 – 21:00 Daily
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* HOOK 1: "Fresh From the Stone Hearth" Live Marquee Ribbon */}
      {hearthItems.length > 0 && (
        <section className="overflow-hidden border-b border-[#E5D9CB] bg-[#F2EAE0] py-5 dark:border-[#33261F] dark:bg-[#1B130F]">
          <div className="mx-auto mb-3 flex max-w-7xl items-center justify-between px-5 md:px-10">
            <OvenHotBadge label="Fresh From the Stone Hearth" />
            <Link to="/shop" className="text-xs font-semibold text-[#5E172E] hover:underline dark:text-[#E6B177]">
              Full Boutique →
            </Link>
          </div>
          <div className="overflow-hidden">
            <div className="animate-hearth-marquee gap-4 px-4">
              {hearthItems.map((product, i) => {
                const img = resolveSiteImage(product.image_key, product.imageUrl);
                const isAdding = addingId === product.id;
                return (
                  <div
                    key={`${product.id}-${i}`}
                    className="flex shrink-0 items-center gap-3 rounded-full border border-[#E5D9CB] bg-[#FDFBF8] py-1.5 pl-1.5 pr-3 shadow-2xs dark:border-[#33261F] dark:bg-[#130D0A]"
                  >
                    {img && (
                      <img
                        src={img.src}
                        alt={product.name}
                        loading="lazy"
                        className="size-10 rounded-full object-cover"
                      />
                    )}
                    <div className="leading-tight">
                      <p className="text-xs font-bold text-[#1D120C] dark:text-[#F7EFE6]">{product.name}</p>
                      <p className="font-mono text-[0.65rem] font-semibold tabular-nums text-[#C68343]">
                        {formatPrice(product.price_rwf)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleQuickAdd(product)}
                      aria-label={`Add ${product.name} to box`}
                      className="inline-flex size-8 items-center justify-center rounded-full bg-[#1D120C] text-[#FAF6F0] transition hover:bg-[#5E172E] dark:bg-[#C68343] dark:text-[#130D0A]"
                    >
                      {isAdding ? <PastryBoxFoldIcon active /> : <Plus className="size-3.5" />}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* HOOK 2: Interactive Scroll-Scrubbed Cake Anatomy (GSAP + Lenis) */}
      <CakeAnatomyScroll />

      {/* HOOK 3: The 5 Signature Counters */}
      <section className="mx-auto max-w-7xl px-5 py-16 md:px-10 md:py-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow text-[#C68343]">Explore the Boutique</p>
            <h2 className="mt-2 font-display text-4xl font-semibold text-[#1D120C] sm:text-5xl dark:text-[#F7EFE6]">
              Five Signature <em className="font-normal text-[#5E172E] dark:text-[#E6B177]">Counters</em>
            </h2>
          </div>
          <Link to="/shop" className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5E172E] hover:underline dark:text-[#E6B177]">
            Browse All Counters →
          </Link>
        </div>

        <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {FIVE_COUNTERS.map((ctr) => (
            <Link
              key={ctr.counter}
              to="/shop"
              search={{ counter: ctr.counter }}
              data-stagger-card
              className="group relative flex min-h-[280px] flex-col justify-end overflow-hidden rounded-3xl border border-[#E5D9CB] bg-[#1D120C] p-5 text-[#FAF6F0] shadow-xs transition duration-300 hover:-translate-y-1 hover:border-[#C68343] hover:shadow-xl dark:border-[#33261F]"
            >
              <img
                src={ctr.image}
                alt={`${ctr.title} ${ctr.italic}`}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover opacity-75 transition duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1D120C] via-[#1D120C]/45 to-transparent" />
              <div className="relative z-10">
                <h3 className="font-display text-2xl font-bold leading-tight">
                  {ctr.title} <em className="font-normal text-[#E6B177]">{ctr.italic}</em>
                </h3>
                <p className="mt-1.5 text-[0.72rem] leading-snug text-[#E7D8CA]">{ctr.sub}</p>
              </div>
            </Link>
          ))}
        </div>

        {/* Highlighted Quick Counter Preview */}
        {products.length > 0 && (
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {products.slice(0, 4).map((p) => {
              const img = resolveSiteImage(p.image_key, p.imageUrl);
              const counter = resolveShopCounter(p.category, p.slug, p.name);
              return (
                <article
                  key={p.id}
                  data-stagger-card
                  data-product-id={p.id}
                  data-product-slug={p.slug}
                  className="group overflow-hidden rounded-3xl border border-[#E5D9CB] bg-[#FDFBF8] shadow-2xs transition hover:border-[#C68343] dark:border-[#33261F] dark:bg-[#1B130F]"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-[#F2EAE0] dark:bg-[#211712]">
                    {img && (
                      <img
                        src={img.src}
                        alt={p.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    )}
                    <div className="absolute left-3 top-3">
                      <OvenHotBadge label={counter === "cakes" ? "Signature" : "Baked Today"} />
                    </div>
                  </div>
                  <div className="p-4">
                    <h3 className="font-display text-xl font-bold text-[#1D120C] dark:text-[#F7EFE6]">{p.name}</h3>
                    <p className="mt-0.5 line-clamp-1 text-xs text-[#6E5648] dark:text-[#BCA89B]">{p.description}</p>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span className="font-sans text-sm font-bold tabular-nums text-[#C68343]">
                        {formatPrice(p.price_rwf)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleQuickAdd(p)}
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-full bg-[#1D120C] px-4 text-xs font-semibold text-[#FAF6F0] transition hover:bg-[#5E172E] dark:bg-[#C68343] dark:text-[#130D0A]"
                      >
                        <Plus className="size-3.5" /> Add
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* HOOK 4: Bespoke Celebration Banner & Gikondo Studio Concierge */}
      <section className="mx-auto max-w-7xl px-5 pb-20 md:px-10">
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="relative overflow-hidden rounded-3xl border border-[#E5D9CB] bg-[#5E172E] p-8 text-[#FAF6F0] shadow-xl lg:col-span-7 md:p-12">
            <img
              src={bakeryPhotos.subWeddingCake.src}
              alt="Custom sculpted celebration cake"
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover opacity-28"
            />
            <div className="relative z-10 max-w-lg">
              <p className="eyebrow text-[#E6B177]">Bespoke Cake Commissions</p>
              <h2 className="mt-3 font-display text-4xl font-semibold leading-tight sm:text-5xl">
                Designed for your <em className="font-normal text-[#E6B177]">finest moments</em>
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#F2E6DA]">
                Configure tiers, sponge flavours, 70% dark couverture fillings, custom inscriptions, and temperature-controlled Kigali delivery in under two minutes.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  to="/bespoke"
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#C68343] px-6 text-xs font-bold uppercase tracking-wider text-[#1D120C] transition hover:bg-[#d99b56]"
                >
                  Open Cake Configurator <ArrowRight className="size-4" />
                </Link>
                <a
                  href={buildWhatsAppOrderUrl(
                    "Hello The Rolling Pin! I would like to discuss a bespoke cake.",
                    doc.business.whatsappPhone,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-full border border-[#FAF6F0]/40 px-5 text-xs font-semibold text-[#FAF6F0] hover:border-[#C68343]"
                >
                  <MessageCircle className="size-4" /> WhatsApp Concierge
                </a>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-3xl border border-[#E5D9CB] bg-[#F2EAE0] p-8 lg:col-span-5 dark:border-[#33261F] dark:bg-[#1B130F]">
            <div>
              <p className="eyebrow text-[#C68343]">The Gikondo Atelier</p>
              <h2 className="mt-2 font-display text-3xl font-bold text-[#1D120C] dark:text-[#F7EFE6]">
                Visit Chef Eric&apos;s <em className="font-normal">Counter</em>
              </h2>
              <p className="mt-3 text-sm text-[#6E5648] dark:text-[#BCA89B]">
                <strong className="text-[#1D120C] dark:text-[#F7EFE6]">{address}</strong> — {landmark}.
              </p>
              <div className="mt-5 space-y-2 rounded-2xl border border-[#E5D9CB] bg-[#FAF6F0] p-4 text-xs dark:border-[#33261F] dark:bg-[#130D0A]">
                <div className="flex justify-between">
                  <span className="text-[#6E5648]">Online &amp; WhatsApp</span>
                  <span className="font-mono font-bold text-[#2D6A4F]">24/7 Open</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6E5648]">Counter Pickup</span>
                  <span className="font-mono font-bold text-[#1D120C] dark:text-[#F7EFE6]">07:00 – 21:00</span>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-2.5">
              <a
                href={mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[#1D120C] px-5 text-xs font-semibold text-[#FAF6F0] dark:bg-[#C68343] dark:text-[#130D0A]"
              >
                <MapPin className="size-3.5" /> Google Maps Directions
              </a>
              <Link
                to="/atelier"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#E5D9CB] bg-[#FDFBF8] px-5 text-xs font-semibold text-[#1D120C] hover:border-[#C68343] dark:border-[#33261F] dark:bg-[#130D0A] dark:text-[#F7EFE6]"
              >
                Story, Journal &amp; Book →
              </Link>
            </div>
          </div>
        </div>
      </section>

      <CustomSectionsRenderer sections={customSections} />
    </div>
  );
}
