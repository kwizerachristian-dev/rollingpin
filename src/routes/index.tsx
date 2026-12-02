import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDown, ArrowRight, Clock, MapPin, Phone, Sparkles, UtensilsCrossed } from "lucide-react";
import { CustomSectionsRenderer } from "@/components/site/CustomSections";
import { RecipeCard } from "@/components/site/RecipeCard";
import { Reveal } from "@/components/site/Reveal";
import { Button } from "@/components/ui/button";
import { categories, categoryImage, galleryOrder, getRecipe, photos, recipes } from "@/data/book";
import { useSiteConfig } from "@/hooks/use-site-config";
import { formatRwf } from "@/lib/catalog";
import { resolveSiteImage, type PageSection } from "@/lib/site-config";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "The Rolling Pin Bakery — Artisan Bakery, Restaurant & Chef Eric" },
      {
        name: "description",
        content:
          "The Rolling Pin Bakery in Kigali: artisan bread, celebration cakes, restaurant dining, and Head Chef Eric's 2026 Master Recipe Book.",
      },
      { property: "og:title", content: "The Rolling Pin Bakery — Bakery, Restaurant & Culinary Atelier" },
      {
        property: "og:description",
        content: "Shop artisan bread and signature cakes, explore the restaurant menu, and discover Chef Eric's 2026 Master Recipe Book.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const selectedRecipes = [
  "chocolate-espresso-indulgence",
  "tropical-pavlova-harmony",
  "tpk-mocha-tiramisu",
  "chocolate-tart",
];

const featuredShopShowcase = [
  {
    slug: "blackberry-opera-cake",
    title: "Blackberry Opera Cake",
    category: "Cakes & Celebration",
    priceRwf: 45000,
    photo: photos.opera,
    note: "Almond joconde, blackberry ganache & dark chocolate glaze.",
  },
  {
    slug: "braided-milk-loaf",
    title: "Braided Milk Loaf",
    category: "Bread & Baguettes",
    priceRwf: 6500,
    photo: photos.braided,
    note: "Soft enriched morning loaf braided by hand daily.",
  },
  {
    slug: "viennoiserie-selection",
    title: "Viennoiserie Selection",
    category: "Pastries & Croissants",
    priceRwf: 18000,
    photo: photos.viennoiserie,
    note: "Laminated butter croissants, pain au chocolat & morning swirls.",
  },
  {
    slug: "chocolate-mousse-cremeux",
    title: "Chocolate Mousse-Crémeux",
    category: "Individual Desserts",
    priceRwf: 12000,
    photo: photos.mousse,
    note: "Salted caramel core with crisp shortbread crumbs.",
  },
];

const restaurantHighlights = [
  {
    course: "Breakfast",
    title: "Bakery Breakfast & Warm Brioche",
    description: "Farm eggs, seasonal fruit, house preserves, and freshly laminated morning pastries.",
    priceRwf: 14000,
  },
  {
    course: "Main Courses",
    title: "Atelier Brioche Burger & Lake Kivu Tilapia",
    description: "Savory kitchen plates built around our house-baked buns and blistered garlic naan.",
    priceRwf: 16500,
  },
  {
    course: "Plated Desserts",
    title: "Tropical Pavlova Harmony",
    description: "Crisp meringue, whipped vanilla chantilly, tropical fruit, and tempered chocolate shards.",
    priceRwf: 11000,
  },
  {
    course: "Hot & Cold Beverages",
    title: "Rwandan Bourbon Espresso & Passion Sparkler",
    description: "Single-origin espresso extractions, velvety cappuccinos, and chilled fruit coolers.",
    priceRwf: 4000,
  },
];

const testimonials = [
  {
    quote:
      "The Blackberry Opera Cake stole our anniversary dinner. Every layer held its clean cut, and the balance between dark chocolate and bright blackberry was unforgettable.",
    author: "Clarisse U.",
    context: "Celebration Cake Client · Kigali",
  },
  {
    quote:
      "Saturday mornings at The Rolling Pin feel like stepping into a Parisian patisserie—warm braided loaves, crisp croissants, and a quiet cappuccino on the terrace.",
    author: "Marc-Antoine R.",
    context: "Weekend Dining Guest",
  },
  {
    quote:
      "Chef Eric's precision shows in every formula. Having both the restaurant table and the Master Recipe Book makes The Rolling Pin unlike anywhere else in the city.",
    author: "Diane K.",
    context: "Pastry Enthusiast & Home Baker",
  },
];

function Index() {
  const { doc, getPageSections } = useSiteConfig(false);
  const sections = getPageSections("home");
  const sectionMap = new Map<string, PageSection>(sections.map((s) => [s.id, s]));

  const opera = getRecipe("blackberry-opera-cake");
  const operaComponents = opera
    ? opera.blocks.filter((b) => b.type === "component").map((b) => ("text" in b ? b.text : ""))
    : [];

  const activePromo = doc.promotions.find((p) => p.active && p.placement === "homepage");

  const hero = sectionMap.get("home-hero");
  const heroImg = resolveSiteImage(hero?.imageKey ?? "braided", hero?.imageUrl) ?? photos.braided;

  const renderSectionById = (sec: PageSection) => {
    if (!sec.visible) return null;
    if (sec.custom) return null; // rendered via CustomSectionsRenderer in order below

    switch (sec.id) {
      case "home-hero":
        return (
          <section
            key={sec.id}
            data-section-id={sec.id}
            className="bakery-hero relative flex items-center overflow-hidden bg-cocoa text-cocoa-foreground"
          >
            <div className="relative z-10 mx-auto w-full max-w-7xl px-5 pb-16 pt-28 md:px-10 md:pb-24 md:pt-36">
              {activePromo && (
                <Link
                  to="/shop"
                  className="mb-6 inline-flex items-center gap-2 rounded-full border border-brass/50 bg-cocoa/60 px-4 py-1.5 text-xs text-brass backdrop-blur-md transition hover:bg-brass hover:text-cocoa animate-hero-in"
                >
                  <Sparkles className="size-3.5" />
                  <span>{activePromo.bannerText}</span>
                </Link>
              )}
              <p className="eyebrow text-cocoa-foreground/90 animate-hero-in">{sec.eyebrow}</p>
              <h1 className="mt-5 max-w-3xl font-display text-5xl leading-[0.95] sm:text-6xl md:text-8xl animate-hero-in [animation-delay:120ms]">
                {sec.heading}
              </h1>
              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 animate-hero-in [animation-delay:240ms]">
                <span className="eyebrow text-brass">{sec.subheading || "With Head Chef Eric"}</span>
                <span className="h-px w-10 bg-brass/70" />
                <span className="eyebrow text-cocoa-foreground/85">{doc.business.city}</span>
              </div>
              <p className="mt-7 max-w-xl font-display text-xl italic leading-relaxed text-cocoa-foreground/85 sm:text-2xl animate-hero-in [animation-delay:360ms]">
                {sec.body}
              </p>
              <div className="mt-10 flex flex-col gap-3 sm:flex-row animate-hero-in [animation-delay:480ms]">
                <Button
                  asChild
                  className="eyebrow h-auto whitespace-normal bg-brass px-8 py-4 text-cocoa hover:bg-cocoa-foreground"
                >
                  <Link to={sec.primaryCtaTo || "/shop"}>
                    {sec.primaryCtaLabel || "Shop the Bakery"} <ArrowRight className="size-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="eyebrow h-auto whitespace-normal border-cocoa-foreground/50 bg-cocoa/35 px-8 py-4 text-cocoa-foreground backdrop-blur-sm hover:bg-cocoa-foreground hover:text-cocoa"
                >
                  <Link to={sec.secondaryCtaTo || "/menu"}>
                    {sec.secondaryCtaLabel || "Explore Restaurant Menu"} <UtensilsCrossed className="size-4" />
                  </Link>
                </Button>
              </div>
            </div>
            <div className="absolute inset-0 overflow-hidden">
              <img
                src={heroImg.src}
                alt={sec.imageAlt || heroImg.caption}
                className="h-full w-full object-cover object-center animate-hero-zoom"
                fetchPriority="high"
              />
              <div className="bakery-hero-shade absolute inset-0" />
              <p className="eyebrow absolute bottom-8 right-8 hidden text-cocoa-foreground/80 lg:block">
                {sec.imageCaption || "From Chef Eric’s bakery & dining atelier"}
              </p>
            </div>
            <a
              href="#home-featured-bakery"
              aria-label="Scroll to featured creations"
              className="absolute bottom-6 left-1/2 z-10 hidden -translate-x-1/2 animate-bounce text-brass md:block"
            >
              <ArrowDown className="size-5" />
            </a>
          </section>
        );

      case "home-featured-bakery":
        return (
          <section key={sec.id} id="home-featured-bakery" data-section-id={sec.id} className="mx-auto max-w-7xl px-5 py-24 md:px-10 md:py-32">
            <Reveal className="flex flex-wrap items-end justify-between gap-6">
              <div className="max-w-2xl">
                <p className="eyebrow text-brass">{sec.eyebrow}</p>
                <h2 className="mt-4 text-4xl leading-tight sm:text-5xl md:text-6xl">{sec.heading}</h2>
                <p className="mt-4 text-lg text-muted-foreground">{sec.body}</p>
              </div>
              <Link
                to={sec.primaryCtaTo || "/shop"}
                className="eyebrow inline-flex items-center gap-2 border-b border-brass pb-1 hover:text-brass"
              >
                {sec.primaryCtaLabel || "Browse Bakery Shop"} <ArrowRight className="size-4" />
              </Link>
            </Reveal>
            <div className="mt-14 grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
              {featuredShopShowcase.map((item, idx) => (
                <Reveal key={item.slug} delay={idx * 70} className="group flex flex-col">
                  <Link to="/shop/$slug" params={{ slug: item.slug }} className="block">
                    <div className="aspect-[4/5] overflow-hidden bg-paper">
                      <img
                        src={item.photo.src}
                        alt={item.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    </div>
                    <p className="eyebrow mt-5 text-brass">{item.category}</p>
                    <h3 className="mt-2 text-2xl transition-colors group-hover:text-brass">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.note}</p>
                    <p className="mt-4 border-t hairline pt-3 font-display text-xl text-foreground">
                      {formatRwf(item.priceRwf)}
                    </p>
                  </Link>
                </Reveal>
              ))}
            </div>
          </section>
        );

      case "home-signature-cakes": {
        const sigImg = resolveSiteImage(sec.imageKey ?? "opera", sec.imageUrl) ?? photos.opera;
        return (
          <section key={sec.id} data-section-id={sec.id} className="bg-paper">
            <div className="mx-auto grid max-w-7xl gap-12 px-5 py-24 md:px-10 md:py-32 lg:grid-cols-[1fr_1.1fr]">
              <Reveal className="lg:sticky lg:top-28 lg:self-start">
                <p className="eyebrow text-brass">{sec.eyebrow}</p>
                <h2 className="mt-5 text-5xl leading-[0.95] sm:text-6xl md:text-7xl">{sec.heading}</h2>
                <p className="mt-6 text-lg leading-relaxed text-muted-foreground">{sec.body}</p>
                {opera && <p className="mt-6 eyebrow text-foreground/80">{opera.yield}</p>}
                {operaComponents.length > 0 && (
                  <ol className="mt-8 space-y-0 border-t hairline">
                    {operaComponents.map((c) => (
                      <li key={c} className="flex items-baseline justify-between border-b hairline py-4 font-display text-2xl">
                        {c.replace(/^\d+\.\s*/, "")}
                        <span className="eyebrow text-brass">
                          {/^\d/.test(c) ? (c.split(".")[0] ?? "").padStart(2, "0") : "—"}
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
                <div className="mt-10 flex flex-wrap gap-3">
                  <Link
                    to={sec.primaryCtaTo || "/creations"}
                    className="eyebrow inline-flex items-center gap-3 bg-primary px-7 py-4 text-primary-foreground hover:bg-brass hover:text-cocoa"
                  >
                    {sec.primaryCtaLabel || "Explore Creations"} <ArrowRight className="size-4" />
                  </Link>
                  <Link
                    to={sec.secondaryCtaTo || "/shop"}
                    className="eyebrow inline-flex items-center gap-3 border border-foreground/30 px-7 py-4 hover:border-brass hover:text-brass"
                  >
                    {sec.secondaryCtaLabel || "Order Custom Cake"}
                  </Link>
                </div>
              </Reveal>
              <div className="grid grid-cols-2 gap-4">
                <Reveal variant="img-reveal" className="col-span-2 aspect-[3/4] overflow-hidden">
                  <img src={sigImg.src} alt={sec.imageAlt || "Blackberry Opera Cake"} loading="lazy" className="h-full w-full object-cover" />
                </Reveal>
                <Reveal variant="img-reveal" className="aspect-[3/4] overflow-hidden" delay={100}>
                  <img src={photos.operaProduction.src} alt={photos.operaProduction.caption} loading="lazy" className="h-full w-full object-cover" />
                </Reveal>
                <Reveal variant="img-reveal" className="aspect-[3/4] overflow-hidden" delay={200}>
                  <img src={photos.operaPlated.src} alt={photos.operaPlated.caption} loading="lazy" className="h-full w-full object-cover" />
                </Reveal>
              </div>
            </div>
          </section>
        );
      }

      case "home-restaurant": {
        const restImg = resolveSiteImage(sec.imageKey ?? "pavlova", sec.imageUrl) ?? photos.pavlova;
        return (
          <section key={sec.id} data-section-id={sec.id} className="bg-cocoa text-cocoa-foreground">
            <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-24 md:px-10 md:py-32 lg:grid-cols-[1.15fr_0.85fr]">
              <Reveal>
                <p className="eyebrow text-brass">{sec.eyebrow}</p>
                <h2 className="mt-4 text-4xl leading-tight sm:text-5xl md:text-6xl">{sec.heading}</h2>
                <p className="mt-5 max-w-xl text-lg text-cocoa-foreground/80">{sec.body}</p>
                <div className="mt-10 divide-y divide-cocoa-foreground/15 border-y border-cocoa-foreground/15">
                  {restaurantHighlights.map((item) => (
                    <div key={item.title} className="py-5">
                      <div className="flex items-baseline justify-between gap-4">
                        <div>
                          <span className="eyebrow text-brass">{item.course}</span>
                          <h3 className="mt-1 font-display text-2xl">{item.title}</h3>
                        </div>
                        <span className="eyebrow whitespace-nowrap text-cocoa-foreground/90">
                          From {formatRwf(item.priceRwf)}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-cocoa-foreground/70">{item.description}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-10 flex flex-wrap gap-3">
                  <Link
                    to={sec.primaryCtaTo || "/menu"}
                    className="eyebrow inline-flex items-center gap-3 bg-brass px-7 py-4 text-cocoa hover:bg-cocoa-foreground"
                  >
                    {sec.primaryCtaLabel || "View Full Menu & Reserve"} <ArrowRight className="size-4" />
                  </Link>
                  <Link
                    to="/contact"
                    className="eyebrow inline-flex items-center gap-3 border border-cocoa-foreground/30 px-7 py-4 hover:border-brass hover:text-brass"
                  >
                    Book a Table
                  </Link>
                </div>
              </Reveal>
              <Reveal variant="img-reveal" className="aspect-[4/5] overflow-hidden">
                <img src={restImg.src} alt={sec.imageAlt || restImg.caption} loading="lazy" className="h-full w-full object-cover" />
              </Reveal>
            </div>
          </section>
        );
      }

      case "home-chef": {
        const chefImg = resolveSiteImage(sec.imageKey ?? "team", sec.imageUrl) ?? photos.team;
        return (
          <section key={sec.id} id="intro" data-section-id={sec.id} className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-24 md:grid-cols-2 md:px-10 md:py-32">
            <Reveal variant="img-reveal" className="aspect-[4/3.6] overflow-hidden">
              <img src={chefImg.src} alt={sec.imageAlt || chefImg.caption} loading="lazy" className="h-full w-full object-cover" />
            </Reveal>
            <Reveal>
              <p className="eyebrow text-brass">{sec.eyebrow}</p>
              <h2 className="mt-5 text-4xl leading-[1.02] sm:text-5xl md:text-6xl">
                {sec.heading}
              </h2>
              <p className="mt-6 text-lg leading-relaxed text-muted-foreground">{sec.body}</p>
              <dl className="mt-10 grid grid-cols-3 border-t hairline pt-6">
                {[
                  [String(recipes.length + doc.customRecipes.length), "Recipes"],
                  [String(categories.length), "Chapters"],
                  ["4", "Plated suites"],
                ].map(([n, l]) => (
                  <div key={l}>
                    <dt className="eyebrow text-muted-foreground">{l}</dt>
                    <dd className="mt-1 font-display text-4xl sm:text-5xl">{n}</dd>
                  </div>
                ))}
              </dl>
              <Link
                to={sec.primaryCtaTo || "/head-chef"}
                className="eyebrow mt-10 inline-flex items-center gap-2 border-b border-brass pb-1 hover:text-brass"
              >
                {sec.primaryCtaLabel || "Meet Head Chef Eric"} <ArrowRight className="size-4" />
              </Link>
            </Reveal>
          </section>
        );
      }

      case "home-recipes":
        return (
          <section key={sec.id} data-section-id={sec.id} className="bg-paper">
            <div className="mx-auto max-w-7xl px-5 py-24 md:px-10 md:py-32">
              <Reveal className="flex flex-wrap items-end justify-between gap-6">
                <div className="max-w-2xl">
                  <p className="eyebrow text-brass">{sec.eyebrow}</p>
                  <h2 className="mt-4 text-4xl sm:text-5xl md:text-6xl">{sec.heading}</h2>
                  <p className="mt-4 text-muted-foreground">{sec.body}</p>
                </div>
                <Link
                  to={sec.primaryCtaTo || "/recipes"}
                  className="eyebrow inline-flex items-center gap-2 border-b border-brass pb-1 hover:text-brass"
                >
                  {sec.primaryCtaLabel || "Search All Recipes"} <ArrowRight className="size-4" />
                </Link>
              </Reveal>
              <div className="mt-14 grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
                {selectedRecipes
                  .map((id) => getRecipe(id))
                  .map((r) => (r ? <RecipeCard key={r.id} recipe={r} /> : null))}
              </div>
              <div className="mt-16 border-t hairline pt-10">
                <p className="eyebrow text-brass">Twelve chapters</p>
                <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {categories.slice(0, 8).map((c, idx) => {
                    const img = categoryImage(c.id);
                    return (
                      <Link
                        key={c.id}
                        to="/recipes"
                        search={{ cat: c.id }}
                        className="group flex items-center justify-between border hairline bg-card px-4 py-3 transition hover:border-brass"
                      >
                        <div>
                          <span className="eyebrow text-[0.6rem] text-brass">{String(idx + 1).padStart(2, "0")}</span>
                          <p className="font-display text-xl group-hover:text-brass">{c.name}</p>
                        </div>
                        {img ? (
                          <img src={img.src} alt="" loading="lazy" className="size-10 object-cover" />
                        ) : (
                          <span className="eyebrow text-muted-foreground">{c.count}</span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
        );

      case "home-master-book": {
        const bookCoverImg = resolveSiteImage(doc.masterBook.coverImageKey, doc.masterBook.coverImageUrl) ?? photos.opera;
        return (
          <section key={sec.id} data-section-id={sec.id} className="mx-auto max-w-7xl px-5 py-24 md:px-10 md:py-32">
            <div className="grid items-center gap-14 md:grid-cols-2">
              <Reveal className="mx-auto w-full max-w-sm">
                <div className="relative aspect-[3/4] overflow-hidden bg-cocoa p-8 text-cocoa-foreground shadow-[20px_30px_60px_-20px] shadow-cocoa/40 transition-transform duration-700 hover:-rotate-2">
                  <img src={bookCoverImg.src} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-25" />
                  <div className="absolute inset-4 border border-brass/60" />
                  <div className="relative flex h-full flex-col items-center justify-between py-6 text-center">
                    <span className="eyebrow text-brass">{doc.business.brandName}</span>
                    <div>
                      <p className="font-display text-4xl leading-tight">{doc.masterBook.editionTitle}</p>
                      <p className="eyebrow mt-4 text-[0.6rem] text-cocoa-foreground/80">
                        {doc.business.chefName} · {doc.masterBook.editionYear}
                      </p>
                    </div>
                    <span className="font-display italic text-cocoa-foreground/80">
                      {doc.masterBook.editionYear} Edition
                    </span>
                  </div>
                </div>
              </Reveal>
              <Reveal>
                <p className="eyebrow text-brass">{sec.eyebrow}</p>
                <h2 className="mt-4 text-4xl sm:text-5xl md:text-6xl">{sec.heading}</h2>
                <p className="mt-6 text-lg leading-relaxed text-muted-foreground">{sec.body}</p>
                <div className="mt-10 flex flex-wrap gap-3">
                  <Link
                    to={sec.primaryCtaTo || "/master-book"}
                    className="eyebrow inline-flex items-center gap-3 bg-primary px-7 py-4 text-primary-foreground hover:bg-brass hover:text-cocoa"
                  >
                    {sec.primaryCtaLabel || "Master Book Gallery"} <ArrowRight className="size-4" />
                  </Link>
                  <Link
                    to={sec.secondaryCtaTo || "/book"}
                    className="eyebrow inline-flex items-center gap-3 border border-foreground/30 px-7 py-4 hover:border-brass hover:text-brass"
                  >
                    {sec.secondaryCtaLabel || "Open Page Reader"}
                  </Link>
                </div>
              </Reveal>
            </div>
            <div className="mt-20">
              <div className="flex items-end justify-between gap-4">
                <p className="eyebrow text-brass">From the pastry kitchen</p>
                <Link to="/gallery" className="eyebrow border-b border-brass pb-1 hover:text-brass">
                  Full photo gallery
                </Link>
              </div>
              <div className="mt-8 flex gap-4 overflow-x-auto pb-4 [scrollbar-width:thin]">
                {galleryOrder.slice(0, 8).map((p) => (
                  <Link key={p.key} to="/gallery" className="h-[320px] shrink-0 overflow-hidden sm:h-[380px]" aria-label={p.caption}>
                    <img
                      src={p.src}
                      alt={p.caption}
                      loading="lazy"
                      className="h-full w-auto object-cover transition-transform duration-[1.2s] hover:scale-105"
                    />
                  </Link>
                ))}
              </div>
            </div>
          </section>
        );
      }

      case "home-testimonials":
        return (
          <section key={sec.id} data-section-id={sec.id} className="bg-paper">
            <div className="mx-auto max-w-7xl px-5 py-24 md:px-10 md:py-32">
              <Reveal className="max-w-2xl">
                <p className="eyebrow text-brass">{sec.eyebrow}</p>
                <h2 className="mt-4 text-4xl sm:text-5xl md:text-6xl">{sec.heading}</h2>
                <p className="mt-4 text-muted-foreground">{sec.body}</p>
              </Reveal>
              <div className="mt-14 grid gap-6 md:grid-cols-3">
                {testimonials.map((t, idx) => (
                  <Reveal key={t.author} delay={idx * 90} className="flex flex-col justify-between border hairline bg-card p-8">
                    <p className="font-display text-2xl italic leading-relaxed text-foreground/90">
                      “{t.quote}”
                    </p>
                    <div className="mt-8 border-t hairline pt-4">
                      <p className="font-display text-xl">{t.author}</p>
                      <p className="eyebrow mt-1 text-[0.65rem] text-brass">{t.context}</p>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>
        );

      case "home-contact": {
        const contactImg = resolveSiteImage(sec.imageKey ?? "teamwork", sec.imageUrl) ?? photos.teamwork;
        return (
          <section key={sec.id} data-section-id={sec.id} className="relative overflow-hidden bg-cocoa text-cocoa-foreground">
            <img src={contactImg.src} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-20" />
            <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 py-24 md:px-10 md:py-32 lg:grid-cols-2">
              <Reveal>
                <p className="eyebrow text-brass">{sec.eyebrow}</p>
                <h2 className="mt-4 text-4xl leading-tight sm:text-5xl md:text-6xl">{sec.heading}</h2>
                <p className="mt-5 max-w-xl text-lg text-cocoa-foreground/80">{sec.body}</p>
                <div className="mt-10 flex flex-wrap gap-3">
                  <Link
                    to={sec.primaryCtaTo || "/contact"}
                    className="eyebrow inline-flex items-center gap-3 bg-brass px-7 py-4 text-cocoa hover:bg-cocoa-foreground"
                  >
                    {sec.primaryCtaLabel || "Contact & Enquiries"} <ArrowRight className="size-4" />
                  </Link>
                  <Link
                    to="/shop"
                    className="eyebrow inline-flex items-center gap-3 border border-cocoa-foreground/30 px-7 py-4 hover:border-brass hover:text-brass"
                  >
                    Order Online
                  </Link>
                </div>
              </Reveal>
              <Reveal className="border border-cocoa-foreground/20 bg-cocoa/80 p-8 backdrop-blur-md">
                <div className="space-y-6">
                  <div className="flex items-start gap-4">
                    <MapPin className="mt-1 size-5 shrink-0 text-brass" />
                    <div>
                      <p className="eyebrow text-brass">Location</p>
                      <p className="mt-1 font-display text-2xl">{doc.business.address}</p>
                      <p className="text-sm text-cocoa-foreground/70">{doc.business.city}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4 border-t border-cocoa-foreground/15 pt-5">
                    <Clock className="mt-1 size-5 shrink-0 text-brass" />
                    <div>
                      <p className="eyebrow text-brass">Opening Hours</p>
                      <ul className="mt-2 space-y-1 text-sm text-cocoa-foreground/85">
                        {doc.business.openingHours.map((slot) => (
                          <li key={slot.days} className="flex justify-between gap-8">
                            <span>{slot.days}</span>
                            <span className="text-brass">{slot.hours}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <div className="flex items-start gap-4 border-t border-cocoa-foreground/15 pt-5">
                    <Phone className="mt-1 size-5 shrink-0 text-brass" />
                    <div className="space-y-1">
                      <p className="eyebrow text-brass">Direct Line & Email</p>
                      <a href={`tel:${doc.business.phone}`} className="block font-display text-2xl hover:text-brass">
                        {doc.business.phoneDisplay}
                      </a>
                      <a href={`mailto:${doc.business.email}`} className="block text-sm text-cocoa-foreground/75 hover:text-brass">
                        {doc.business.email}
                      </a>
                    </div>
                  </div>
                </div>
              </Reveal>
            </div>
          </section>
        );
      }

      default:
        return null;
    }
  };

  return (
    <>
      {sections.map((sec) =>
        sec.custom ? <CustomSectionsRenderer key={sec.id} sections={[sec]} /> : renderSectionById(sec),
      )}
    </>
  );
}
