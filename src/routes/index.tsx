import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Sparkles } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { bakeryPhotos } from "@/assets/bakery";
import { BakeryProductCard } from "@/components/site/BakeryProductCard";
import { CustomSectionsRenderer } from "@/components/site/CustomSections";
import { Reveal } from "@/components/site/Reveal";
import { WhyChooseUsBand } from "@/components/site/WhyChooseUsBand";
import { useSiteConfig } from "@/hooks/use-site-config";
import { BAKERY_COLLECTIONS, enrichProducts } from "@/lib/catalog";
import { listShopProducts, submitContactEnquiry } from "@/lib/catalog.functions";
import { useI18n, type TranslationKey } from "@/lib/i18n";
import { useEditorialMotion } from "@/lib/motion";
import { resolveSiteImage } from "@/lib/site-config";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "The Rolling Pin Bakery — Artisan Bakery, Cakes & Pâtisserie in Kigali" },
      {
        name: "description",
        content:
          "Discover artisan breads, handcrafted pastries, and celebration cakes at The Rolling Pin Bakery in Kigali. Order online for delivery or pickup.",
      },
      { property: "og:title", content: "The Rolling Pin Bakery — The Art of Fine Baking" },
      {
        property: "og:description",
        content: "Cakes, Breads, Pastries & Treats, and Snacks & Savouries crafted fresh daily in Kigali.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const pageRef = useRef<HTMLDivElement>(null);
  useEditorialMotion(pageRef);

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
    retry: false,
  });
  const products = useMemo(() => enrichProducts(rawProducts), [rawProducts]);
  const featuredProducts = useMemo(() => {
    const featured = products.filter((p) => p.featured);
    return (featured.length > 0 ? featured : products).slice(0, 4);
  }, [products]);

  const { doc, getPageSections } = useSiteConfig(false);
  const { t } = useI18n();
  const subscribeFn = useServerFn(submitContactEnquiry);
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterBusy, setNewsletterBusy] = useState(false);
  const [newsletterDone, setNewsletterDone] = useState(false);

  const customSections = getPageSections("home").filter((s) => s.custom && s.visible);
  const publishedPosts = doc.blogPosts.filter((p) => p.status === "published").slice(0, 3);

  async function handleNewsletter(event: React.FormEvent) {
    event.preventDefault();
    const cleaned = newsletterEmail.trim();
    if (!cleaned || newsletterBusy) return;
    setNewsletterBusy(true);
    try {
      await subscribeFn({
        data: {
          name: "Newsletter Subscriber",
          email: cleaned,
          phone: "",
          subject: "Newsletter Subscription",
          message: "Subscribed from The Rolling Pin Bakery homepage.",
          company: "",
        },
      });
      setNewsletterDone(true);
      setNewsletterEmail("");
      toast.success(t("home.newsletter.success"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save subscription.");
    } finally {
      setNewsletterBusy(false);
    }
  }

  return (
    <div ref={pageRef} className="bg-ivory text-[#281A17]">
      {/* SECTION 1: PREMIUM SPLIT HERO BANNER */}
      <section className="relative overflow-hidden bg-cream pt-24 pb-14 md:pt-32 md:pb-20">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 md:px-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-6">
            <div className="flex items-center gap-3 animate-hero-in">
              <span className="h-0.5 w-10 bg-gold" />
              <p className="eyebrow text-burgundy">{t("home.hero.kicker")}</p>
            </div>

            <h1 className="mt-4 font-display text-4xl leading-[1.02] tracking-tight text-burgundy-dark sm:text-6xl xl:text-[4.2rem] animate-hero-in [animation-delay:90ms]">
              {t("home.hero.title")}
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-[#74645B] sm:text-lg animate-hero-in [animation-delay:170ms]">
              {t("home.hero.subtitle")}
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center animate-hero-in [animation-delay:240ms]">
              <Link
                to="/menu"
                className="inline-flex items-center justify-center gap-2.5 rounded bg-burgundy px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-white transition hover:bg-burgundy-dark"
              >
                {t("home.hero.ctaPrimary")} <ArrowRight className="size-4 text-gold-warm" />
              </Link>
              <a
                href="#our-collections"
                className="inline-flex items-center justify-center gap-2 rounded border border-burgundy/35 bg-white px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-burgundy transition hover:border-burgundy hover:bg-burgundy hover:text-white"
              >
                {t("home.hero.ctaSecondary")}
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div
              data-hero-frame=""
              className="relative overflow-hidden rounded-lg border border-gold/40 bg-white p-2 shadow-xl"
            >
              <div className="aspect-[16/10] overflow-hidden rounded">
                <img
                  src={bakeryPhotos.heroAssortment.src}
                  alt={bakeryPhotos.heroAssortment.caption}
                  className="h-full w-full object-cover"
                  fetchPriority="high"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: BRAND PHILOSOPHY STRIP */}
      <section className="border-y border-gold/30 bg-burgundy py-4 text-ivory">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-10 gap-y-2 px-5 text-center md:justify-between md:px-10">
          {[t("home.phil.1"), t("home.phil.2"), t("home.phil.3")].map((phrase, idx) => (
            <div key={phrase} className="flex items-center gap-3">
              <span className="text-xs text-gold-warm">✦</span>
              <span className="font-display text-lg tracking-wide sm:text-xl">{phrase}</span>
              {idx < 2 && <span className="hidden text-gold/40 md:inline">|</span>}
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 3: OUR COLLECTIONS — STRICTLY 4 MAIN COLLECTIONS (2x2 MOBILE / 4-UP DESKTOP) */}
      <section id="our-collections" className="mx-auto max-w-7xl px-4 py-16 sm:px-5 md:px-10 md:py-24">
        <Reveal className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
          <div>
            <p className="eyebrow text-[#8c6313]">{t("home.collections.eyebrow")}</p>
            <h2 className="mt-2 font-display text-3xl text-[#281A17] sm:text-5xl">
              {t("home.collections.title")}
            </h2>
          </div>
          <Link
            to="/collections"
            className="text-xs font-semibold uppercase tracking-[0.18em] text-burgundy underline decoration-gold underline-offset-4 hover:text-burgundy-dark"
          >
            {t("nav.allCollections")} →
          </Link>
        </Reveal>

        {/* Exactly 2 columns x 2 rows on mobile/tablet, 4 columns on desktop */}
        <div className="mt-10 grid grid-cols-2 gap-3.5 sm:gap-6 lg:grid-cols-4">
          {BAKERY_COLLECTIONS.map((col, idx) => {
            const img = resolveSiteImage(col.heroImageKey);
            return (
              <Reveal key={col.slug} delay={idx * 60}>
                <Link
                  to="/collections/$slug"
                  params={{ slug: col.slug }}
                  className="group flex h-full flex-col overflow-hidden rounded-md border border-border bg-white shadow-xs transition duration-300 hover:-translate-y-1 hover:border-gold hover:shadow-lg"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-cream">
                    {img && (
                      <img
                        src={img.src}
                        alt={t(col.translationKey as TranslationKey, col.title)}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-3.5 sm:p-5">
                    <h3 className="font-display text-lg font-semibold text-[#281A17] group-hover:text-burgundy sm:text-2xl">
                      {t(col.translationKey as TranslationKey, col.title)}
                    </h3>
                    <ul className="mt-2 flex-1 space-y-0.5 text-[0.72rem] text-[#74645B] sm:text-xs">
                      {col.subcategories.map((sub) => (
                        <li key={sub.slug} className="truncate">
                          · {t(sub.translationKey as TranslationKey, sub.name)}
                        </li>
                      ))}
                    </ul>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-burgundy group-hover:text-[#8c6313] sm:text-xs">
                      {t("home.collections.cta")} <ArrowRight className="size-3.5" />
                    </span>
                  </div>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* SECTION 4: FEATURED PRODUCTS (REAL DATABASE CATALOGUE) */}
      <section className="border-t border-border bg-white py-16 md:py-24">
        <div className="mx-auto max-w-7xl px-5 md:px-10">
          <Reveal className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
            <div>
              <p className="eyebrow text-[#8c6313]">{t("home.featured.eyebrow")}</p>
              <h2 className="mt-2 font-display text-3xl text-[#281A17] sm:text-5xl">
                {t("home.featured.title")}
              </h2>
            </div>
            <Link
              to="/menu"
              className="inline-flex items-center gap-2 rounded border border-burgundy px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-burgundy transition hover:bg-burgundy hover:text-white"
            >
              {t("home.featured.viewAll")} <ArrowRight className="size-3.5" />
            </Link>
          </Reveal>

          {featuredProducts.length > 0 ? (
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {featuredProducts.map((product, idx) => (
                <BakeryProductCard key={product.id} product={product} index={idx} />
              ))}
            </div>
          ) : (
            <div className="mt-10 rounded-md border border-border bg-ivory p-10 text-center">
              <p className="font-display text-2xl text-[#281A17]">{t("collection.empty")}</p>
              <Link
                to="/menu"
                className="mt-5 inline-flex items-center gap-2 rounded bg-burgundy px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-white"
              >
                {t("home.featured.viewAll")}
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* SECTION 5: SPECIAL OCCASIONS PROMOTIONAL SECTION (BURGUNDY) */}
      <section className="bg-burgundy py-16 text-ivory md:py-24">
        <div className="mx-auto max-w-7xl px-5 md:px-10">
          <div className="grid items-end gap-8 lg:grid-cols-[1.2fr_0.8fr]">
            <div>
              <p className="eyebrow flex items-center gap-2 text-gold-warm">
                <Sparkles className="size-4" /> {t("home.occasions.eyebrow")}
              </p>
              <h2 className="mt-3 font-display text-4xl leading-tight sm:text-5xl md:text-6xl">
                {t("home.occasions.title")}
              </h2>
              <p className="mt-3 font-script text-3xl text-gold-warm">Handcrafted for memories</p>
            </div>
            <div className="lg:text-right">
              <p className="text-sm leading-relaxed text-ivory/80 sm:text-base">
                {t("home.occasions.subtitle")}
              </p>
              <Link
                to="/custom-cake"
                className="mt-6 inline-flex items-center gap-2 rounded bg-gold px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#281A17] transition hover:bg-gold-warm"
              >
                {t("home.occasions.cta")} <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>

          <div className="mt-12 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              { title: t("sub.birthday-celebration-cakes"), img: bakeryPhotos.subBirthdayCake.src },
              { title: t("sub.wedding-cakes"), img: bakeryPhotos.subWeddingCake.src },
              { title: t("home.occasions.card.corporate"), img: bakeryPhotos.subCustomCake.src },
              { title: t("home.occasions.card.desserts"), img: bakeryPhotos.collectionCakes.src },
            ].map((card) => (
              <Link
                key={card.title}
                to="/custom-cake"
                className="group overflow-hidden rounded-md border border-gold/25 bg-burgundy-dark"
              >
                <div className="aspect-[4/3] overflow-hidden">
                  <img
                    src={card.img}
                    alt={card.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                </div>
                <p className="p-3.5 font-display text-lg text-ivory group-hover:text-gold-warm sm:p-4 sm:text-xl">
                  {card.title}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 6: WHY CHOOSE US */}
      <WhyChooseUsBand />

      {/* SECTION 7: LATEST FROM OUR BLOG (3 RECENT ARTICLES) */}
      <section className="mx-auto max-w-7xl px-5 py-16 md:px-10 md:py-24">
        <Reveal className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
          <div>
            <p className="eyebrow text-[#8c6313]">{t("home.blog.eyebrow")}</p>
            <h2 className="mt-2 font-display text-3xl text-[#281A17] sm:text-5xl">
              {t("home.blog.title")}
            </h2>
          </div>
          <Link
            to="/blog"
            className="text-xs font-semibold uppercase tracking-[0.18em] text-burgundy underline decoration-gold underline-offset-4 hover:text-burgundy-dark"
          >
            {t("home.blog.viewAll")} →
          </Link>
        </Reveal>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {publishedPosts.map((post) => {
            const cover = resolveSiteImage(post.coverKey, post.coverUrl);
            return (
              <article
                key={post.id}
                className="group flex flex-col overflow-hidden rounded-md border border-border bg-white shadow-2xs transition hover:border-gold hover:shadow-md"
              >
                {cover && (
                  <Link to="/blog/$slug" params={{ slug: post.slug }} className="block aspect-[16/10] overflow-hidden bg-cream">
                    <img
                      src={cover.src}
                      alt={post.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  </Link>
                )}
                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#74645B]">
                    <span className="font-semibold uppercase tracking-wider text-burgundy">{post.category}</span>
                    <span>
                      {new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" }).format(new Date(post.publishedAt))}
                    </span>
                  </div>
                  <Link to="/blog/$slug" params={{ slug: post.slug }} className="mt-3 block">
                    <h3 className="font-display text-2xl leading-snug text-[#281A17] group-hover:text-burgundy">
                      {post.title}
                    </h3>
                  </Link>
                  <p className="mt-2.5 flex-1 text-sm leading-relaxed text-[#74645B]">{post.excerpt}</p>
                  <Link
                    to="/blog/$slug"
                    params={{ slug: post.slug }}
                    className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-burgundy hover:text-[#8c6313]"
                  >
                    {t("home.blog.readMore")} <ArrowRight className="size-3.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* SECTION 8: NEWSLETTER SUBSCRIPTION */}
      <section className="border-t border-border bg-cream py-16">
        <div className="mx-auto max-w-3xl px-5 text-center md:px-10">
          <p className="eyebrow text-[#8c6313]">{t("home.newsletter.eyebrow")}</p>
          <h2 className="mt-2 font-display text-3xl text-[#281A17] sm:text-4xl">{t("home.newsletter.title")}</h2>
          {newsletterDone ? (
            <p className="mt-6 rounded-md border border-gold/50 bg-white px-6 py-4 text-sm text-burgundy">
              {t("home.newsletter.success")}
            </p>
          ) : (
            <form onSubmit={handleNewsletter} className="mx-auto mt-7 flex max-w-lg flex-col gap-3 sm:flex-row">
              <label htmlFor="home-newsletter-email" className="sr-only">
                {t("home.newsletter.placeholder")}
              </label>
              <input
                id="home-newsletter-email"
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder={t("home.newsletter.placeholder")}
                className="flex-1 rounded border border-border bg-white px-4 py-3 text-sm outline-none focus:border-burgundy"
              />
              <button
                type="submit"
                className="rounded bg-burgundy px-7 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-white transition hover:bg-burgundy-dark"
              >
                {t("home.newsletter.cta")}
              </button>
            </form>
          )}
        </div>
      </section>

      <CustomSectionsRenderer sections={customSections} />
    </div>
  );
}
