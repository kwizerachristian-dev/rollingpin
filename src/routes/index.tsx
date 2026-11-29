import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDown, ArrowRight } from "lucide-react";
import { Reveal } from "@/components/site/Reveal";
import { RecipeCard } from "@/components/site/RecipeCard";
import { Button } from "@/components/ui/button";
import { categories, categoryImage, galleryOrder, getRecipe, photos, recipes } from "@/data/book";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "The Rolling Pin Bakery — Bread, Pastry & Chef Eric's Recipes" },
      {
        name: "description",
        content:
          "Discover The Rolling Pin Bakery and explore Chef Eric's 2026 Master Recipe Book, from bread and pastries to cakes and plated desserts.",
      },
      {
        property: "og:title",
        content: "The Rolling Pin Bakery — Bread, Pastry & Chef Eric's Recipes",
      },
      {
        property: "og:description",
        content: "Bread, pastry and cakes, with Chef Eric's complete 2026 Master Recipe Book.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const selected = [
  "chocolate-espresso-indulgence",
  "tropical-pavlova-harmony",
  "tpk-mocha-tiramisu",
  "chocolate-tart",
];

function Index() {
  const opera = getRecipe("blackberry-opera-cake");
  if (!opera) return null;
  const operaComponents = opera.blocks
    .filter((b) => b.type === "component")
    .map((b) => ("text" in b ? b.text : ""));
  return (
    <>
      {/* HERO */}
      <section className="bakery-hero relative flex items-center overflow-hidden bg-cocoa text-cocoa-foreground">
        <div className="relative z-10 mx-auto w-full max-w-7xl px-5 pb-16 pt-28 md:px-10 md:pb-24 md:pt-36">
          <p className="eyebrow text-cocoa-foreground animate-hero-in">Bread · Pastry · Cakes</p>
          <h1 className="mt-6 max-w-3xl font-display text-6xl leading-[0.95] md:text-8xl animate-hero-in [animation-delay:150ms]">
            The Rolling
            <br />
            Pin Bakery
          </h1>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 animate-hero-in [animation-delay:300ms]">
            <span className="eyebrow">With Chef Eric</span>
            <span className="h-px w-10 bg-brass" />
            <span className="eyebrow">The art of baking</span>
          </div>
          <p className="mt-8 max-w-md font-display text-2xl italic text-cocoa-foreground/80 animate-hero-in [animation-delay:450ms]">
            From beautiful bread to carefully finished cakes — discover the craft behind every
            creation.
          </p>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row animate-hero-in [animation-delay:600ms]">
            <Button
              asChild
              className="eyebrow h-auto whitespace-normal bg-brass px-7 py-4 text-cocoa hover:bg-cocoa-foreground"
            >
              <Link to="/products">
                Explore our products <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="eyebrow h-auto whitespace-normal border-cocoa-foreground/50 bg-transparent px-7 py-4 text-cocoa-foreground hover:bg-cocoa-foreground hover:text-cocoa"
            >
              <Link to="/events">Order a custom cake</Link>
            </Button>
          </div>
        </div>
        <div className="absolute inset-0 overflow-hidden">
          <img
            src={photos.braided.src}
            alt={photos.braided.caption}
            className="h-full w-full object-cover object-center animate-hero-zoom"
            fetchPriority="high"
          />
          <div className="bakery-hero-shade absolute inset-0" />
          <p className="eyebrow absolute bottom-8 right-8 hidden text-cocoa-foreground/80 lg:block">
            From Chef Eric’s bakery collection
          </p>
        </div>
        <a
          href="#intro"
          aria-label="Scroll to introduction"
          className="absolute bottom-6 left-1/2 z-10 hidden -translate-x-1/2 animate-bounce text-brass md:block"
        >
          <ArrowDown className="size-5" />
        </a>
      </section>

      {/* INTRO */}
      <section
        id="intro"
        className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-24 md:grid-cols-2 md:px-10 md:py-36"
      >
        <Reveal variant="img-reveal" className="aspect-[4/3.6] overflow-hidden">
          <img
            src={photos.team.src}
            alt={photos.team.caption}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        </Reveal>
        <Reveal>
          <p className="eyebrow text-brass">About The Rolling Pin</p>
          <h2 className="mt-5 text-5xl leading-[1] md:text-6xl">
            The bakery comes first. <em className="text-brass">Chef Eric gives it character.</em>
          </h2>
          <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
            The 2026 Master Recipe Book gathers the pastry kitchen's working formulas — cookies and
            doughs, sauces and glazes, sorbets, ice cream, bread, cakes, tarts and four plated
            entremet suites — written to professional pastry standards.
          </p>
          <dl className="mt-10 grid grid-cols-3 border-t hairline pt-6">
            {[
              [String(recipes.length), "Recipes"],
              [String(categories.length), "Chapters"],
              ["4", "Plated suites"],
            ].map(([n, l]) => (
              <div key={l}>
                <dt className="eyebrow text-muted-foreground">{l}</dt>
                <dd className="mt-1 font-display text-5xl">{n}</dd>
              </div>
            ))}
          </dl>
          <Link
            to="/chef"
            className="eyebrow mt-10 inline-flex items-center gap-2 border-b border-brass pb-1 hover:text-brass"
          >
            Meet Chef Eric <ArrowRight className="size-4" />
          </Link>
        </Reveal>
      </section>

      {/* SIGNATURE */}
      <section className="bg-paper">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-24 md:px-10 md:py-32 lg:grid-cols-[1fr_1.1fr]">
          <Reveal className="lg:sticky lg:top-28 lg:self-start">
            <p className="eyebrow text-brass">Signature creation · Nº 11</p>
            <h2 className="mt-5 text-6xl leading-[0.9] md:text-8xl">
              Blackberry <em>Opera</em> Cake
            </h2>
            <p className="mt-6 eyebrow">{opera.yield}</p>
            <ol className="mt-10 space-y-0 border-t hairline">
              {operaComponents.map((c) => (
                <li
                  key={c}
                  className="flex items-baseline justify-between border-b hairline py-4 font-display text-2xl"
                >
                  {c.replace(/^\d+\.\s*/, "")}
                  <span className="eyebrow text-brass">
                    {/^\d/.test(c) ? (c.split(".")[0] ?? "").padStart(2, "0") : "—"}
                  </span>
                </li>
              ))}
            </ol>
            <Link
              to="/recipes/$id"
              params={{ id: opera.id }}
              className="eyebrow mt-10 inline-flex items-center gap-3 bg-primary px-7 py-4 text-primary-foreground hover:bg-brass hover:text-cocoa"
            >
              Read the full recipe <ArrowRight className="size-4" />
            </Link>
          </Reveal>
          <div className="grid grid-cols-2 gap-4">
            <Reveal variant="img-reveal" className="col-span-2 aspect-[3/4] overflow-hidden">
              <img
                src={photos.opera.src}
                alt="Blackberry Opera Cake"
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </Reveal>
            <Reveal variant="img-reveal" className="aspect-[3/4] overflow-hidden" delay={100}>
              <img
                src={photos.operaProduction.src}
                alt={photos.operaProduction.caption}
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </Reveal>
            <Reveal variant="img-reveal" className="aspect-[3/4] overflow-hidden" delay={200}>
              <img
                src={photos.operaPlated.src}
                alt={photos.operaPlated.caption}
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </Reveal>
          </div>
        </div>
      </section>

      {/* SELECTED */}
      <section className="mx-auto max-w-7xl px-5 py-24 md:px-10 md:py-32">
        <Reveal className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="eyebrow text-brass">Selected creations</p>
            <h2 className="mt-4 text-5xl md:text-6xl">From the pass</h2>
          </div>
          <Link
            to="/creations"
            className="eyebrow inline-flex items-center gap-2 border-b border-brass pb-1 hover:text-brass"
          >
            All creations <ArrowRight className="size-4" />
          </Link>
        </Reveal>
        <div className="mt-14 grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {selected
            .map((id) => getRecipe(id))
            .map((r) => (r ? <RecipeCard key={r.id} recipe={r} /> : null))}
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="bg-cocoa text-cocoa-foreground">
        <div className="mx-auto max-w-7xl px-5 py-24 md:px-10 md:py-32">
          <Reveal>
            <p className="eyebrow text-brass">Table of contents</p>
            <h2 className="mt-4 text-5xl md:text-7xl">Twelve chapters</h2>
          </Reveal>
          <ul className="mt-14 grid border-t border-cocoa-foreground/15 md:grid-cols-2">
            {categories.map((c, i) => {
              const img = categoryImage(c.id);
              return (
                <li
                  key={c.id}
                  className="border-b border-cocoa-foreground/15 md:odd:border-r md:odd:pr-8 md:even:pl-8"
                >
                  <Link
                    to="/recipes"
                    search={{ cat: c.id }}
                    className="group flex items-center gap-6 py-6"
                  >
                    <span className="eyebrow w-8 text-brass">{String(i + 1).padStart(2, "0")}</span>
                    <span className="flex-1 font-display text-3xl transition-transform duration-500 group-hover:translate-x-2">
                      {c.name}
                    </span>
                    <span className="eyebrow text-cocoa-foreground/60">
                      {c.count} {c.unit}
                    </span>
                    {img && (
                      <img
                        src={img.src}
                        alt=""
                        loading="lazy"
                        className="hidden size-14 object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100 md:block"
                      />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* TEAM */}
      <section className="mx-auto grid max-w-7xl gap-6 px-5 py-24 md:grid-cols-3 md:px-10 md:py-32">
        <Reveal className="md:col-span-3 md:mb-6">
          <p className="eyebrow text-brass">Pastry team & bakery production</p>
          <h2 className="mt-4 max-w-3xl text-5xl md:text-6xl">Teamwork behind the production.</h2>
        </Reveal>
        {[photos.teamGlazing, photos.teamwork, photos.braided].map((p, i) => (
          <Reveal key={p.key} as="figure" delay={i * 120}>
            <div className="aspect-[3/4] overflow-hidden">
              <img
                src={p.src}
                alt={p.caption}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-[1.5s] hover:scale-105"
              />
            </div>
            <figcaption className="mt-3 text-sm italic text-muted-foreground">
              {p.caption}
            </figcaption>
          </Reveal>
        ))}
      </section>

      {/* BOOK INTRO */}
      <section className="bg-paper">
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 py-24 md:grid-cols-2 md:px-10 md:py-32">
          <Reveal className="mx-auto w-full max-w-sm">
            <div className="relative aspect-[3/4] bg-cocoa p-8 text-cocoa-foreground shadow-[20px_30px_60px_-20px] shadow-cocoa/40 transition-transform duration-700 hover:-rotate-2">
              <div className="absolute inset-4 border border-brass/50" />
              <div className="relative flex h-full flex-col items-center justify-between py-6 text-center">
                <span className="eyebrow text-brass">The Pinnacle Pastry</span>
                <div>
                  <p className="font-display text-4xl leading-tight">
                    Master
                    <br />
                    Recipe Book
                  </p>
                  <p className="eyebrow mt-4 text-[0.6rem] text-cocoa-foreground/70">
                    Chef Eric • Head of Pastry • 2026
                  </p>
                </div>
                <span className="font-display italic text-cocoa-foreground/60">2026 Edition</span>
              </div>
            </div>
          </Reveal>
          <Reveal>
            <p className="eyebrow text-brass">Recipe Book Mode</p>
            <h2 className="mt-4 text-5xl md:text-6xl">Open the book, page by page.</h2>
            <p className="mt-6 text-lg text-muted-foreground">
              Turn through every chapter like the printed edition — with a table of contents,
              progress, search and print-ready pages. Or browse the library freely.
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Link
                to="/book"
                className="eyebrow inline-flex items-center gap-3 bg-primary px-7 py-4 text-primary-foreground hover:bg-brass hover:text-cocoa"
              >
                Open the book <ArrowRight className="size-4" />
              </Link>
              <Link
                to="/recipes"
                className="eyebrow inline-flex items-center gap-3 border border-foreground/30 px-7 py-4 hover:border-brass hover:text-brass"
              >
                Browse the library
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* GALLERY PREVIEW */}
      <section className="py-24 md:py-32">
        <Reveal className="mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-6 px-5 md:px-10">
          <h2 className="text-5xl md:text-6xl">From the pastry kitchen</h2>
          <Link
            to="/gallery"
            className="eyebrow inline-flex items-center gap-2 border-b border-brass pb-1 hover:text-brass"
          >
            Full gallery <ArrowRight className="size-4" />
          </Link>
        </Reveal>
        <div className="mt-12 flex gap-4 overflow-x-auto px-5 pb-4 md:px-10 [scrollbar-width:thin]">
          {galleryOrder.slice(0, 9).map((p) => (
            <Link
              key={p.key}
              to="/gallery"
              className="h-[420px] shrink-0 overflow-hidden"
              aria-label={p.caption}
            >
              <img
                src={p.src}
                alt={p.caption}
                loading="lazy"
                className="h-full w-auto object-cover transition-transform duration-[1.2s] hover:scale-105"
              />
            </Link>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="relative overflow-hidden bg-cocoa text-cocoa-foreground">
        <img
          src={photos.mousse.src}
          alt=""
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover opacity-25"
        />
        <div className="relative mx-auto max-w-4xl px-5 py-32 text-center md:py-44">
          <Reveal>
            <p className="eyebrow text-brass">Crafted with passion</p>
            <h2 className="mt-6 text-5xl leading-[0.95] md:text-8xl">
              The complete recipe archive
            </h2>
            <div className="mt-12 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                to="/recipes"
                className="eyebrow inline-flex items-center justify-center gap-3 bg-brass px-7 py-4 text-cocoa hover:bg-cocoa-foreground"
              >
                Search all recipes <ArrowRight className="size-4" />
              </Link>
              <Link
                to="/book"
                className="eyebrow inline-flex items-center justify-center gap-3 border border-cocoa-foreground/30 px-7 py-4 hover:border-brass hover:text-brass"
              >
                Master Book mode
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
