import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, ChefHat, Utensils } from "lucide-react";
import { CustomSectionsRenderer } from "@/components/site/CustomSections";
import { PageHero } from "@/components/site/PageHero";
import { Reveal } from "@/components/site/Reveal";
import { categories, photos, recipes } from "@/data/book";
import { useSiteConfig } from "@/hooks/use-site-config";
import { resolveSiteImage } from "@/lib/site-config";

export const Route = createFileRoute("/head-chef")({
  head: () => ({
    meta: [
      { title: "Head Chef Eric — The Rolling Pin Bakery" },
      {
        name: "description",
        content:
          "Meet Head Chef Eric and discover the pastry craft, recipe development, bakery production, and teamwork behind The Rolling Pin Bakery.",
      },
      { property: "og:title", content: "Head Chef Eric — The Rolling Pin Bakery" },
      { property: "og:description", content: "Chef Eric's professional profile, pastry craft, and 2026 Master Recipe Book." },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HeadChef,
});

const themes = [
  ["Pastry craftsmanship", "Sablés, pâte sucrée, pralines and ganaches built from first principles."],
  ["Recipe development", "Formulas written, refined and recorded — including alternative versions like Formula A and B."],
  ["Plated dessert presentation", "Four plated entremet suites, each composed of three components and a final assembly."],
  ["Bakery production", "Burger buns, multiseed brown bread, naan and braided loaves."],
  ["Chocolate & cake finishing", "Glazes, crémeux and the layered Blackberry Opera Cake."],
  ["Teamwork, precision, consistency", "A pastry team working to professional pastry standards."],
];

function HeadChef() {
  const { doc, getPageSections } = useSiteConfig(false);
  const sections = getPageSections("head-chef");
  const hero = sections.find((s) => s.id === "chef-hero");
  const heroImg = resolveSiteImage(hero?.imageKey ?? "team", hero?.imageUrl) ?? photos.team;

  return (
    <>
      <PageHero
        eyebrow={hero?.eyebrow ?? "Head Chef · The Rolling Pin Bakery"}
        title={<>{hero?.heading ?? "Chef Eric"}</>}
        meta={
          <div className="space-y-1">
            <p className="eyebrow text-brand">Culinary Atelier</p>
            <p className="font-display text-2xl tabular-nums text-foreground">
              {recipes.length + doc.customRecipes.length} Master Formulas · {categories.length} Chapters
            </p>
          </div>
        }
      >
        {hero?.body ??
          "A professional pastry identity shaped by precise recipes, thoughtful presentation, bakery production, and teamwork."}
      </PageHero>

      <section className="mx-auto grid max-w-7xl min-w-0 gap-6 px-4 pt-12 sm:px-5 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] md:px-10">
        <Reveal variant="img-reveal" as="figure" className="overflow-hidden bg-paper">
          <img
            src={heroImg.src}
            alt={hero?.imageAlt || heroImg.caption}
            className="aspect-[16/11] w-full object-cover object-top"
          />
          <figcaption className="mt-3 text-sm italic text-muted-foreground">
            {hero?.imageCaption || photos.team.caption}
          </figcaption>
        </Reveal>
        <Reveal variant="img-reveal" as="figure" delay={150} className="overflow-hidden bg-paper">
          <img
            src={photos.teamwork.src}
            alt={photos.teamwork.caption}
            loading="lazy"
            className="aspect-[4/5] w-full object-cover object-top"
          />
          <figcaption className="mt-3 text-sm italic text-muted-foreground">{photos.teamwork.caption}</figcaption>
        </Reveal>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 md:px-10">
        <div className="grid gap-4 border-y hairline py-8 sm:grid-cols-3">
          <Link to="/creations" className="group flex items-center justify-between border hairline bg-card p-6 transition hover:border-brass">
            <div>
              <ChefHat className="size-5 text-brass" />
              <p className="mt-3 font-display text-3xl group-hover:text-brass">Signature Creations</p>
              <p className="mt-1 text-sm text-muted-foreground">Blackberry Opera Cake & Plated Suites</p>
            </div>
            <ArrowRight className="size-4 text-brass" />
          </Link>
          <Link to="/recipes" className="group flex items-center justify-between border hairline bg-card p-6 transition hover:border-brass">
            <div>
              <Utensils className="size-5 text-brass" />
              <p className="mt-3 font-display text-3xl group-hover:text-brass">Recipe Library</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {recipes.length + doc.customRecipes.length} formulas across {categories.length} chapters
              </p>
            </div>
            <ArrowRight className="size-4 text-brass" />
          </Link>
          <Link to="/master-book" className="group flex items-center justify-between border hairline bg-card p-6 transition hover:border-brass">
            <div>
              <BookOpen className="size-5 text-brass" />
              <p className="mt-3 font-display text-3xl group-hover:text-brass">Master Book Gallery</p>
              <p className="mt-1 text-sm text-muted-foreground">{doc.masterBook.editionYear} Edition & Reader</p>
            </div>
            <ArrowRight className="size-4 text-brass" />
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 md:px-10 md:py-24">
        <Reveal>
          <p className="eyebrow text-brass">The work</p>
          <h2 className="mt-4 max-w-3xl text-5xl md:text-6xl">What the book shows.</h2>
        </Reveal>
        <div className="mt-14 grid border-t hairline sm:grid-cols-2 lg:grid-cols-3">
          {themes.map(([title, description], index) => (
            <Reveal key={title} delay={index * 80} className="border-b hairline p-6 pl-0 sm:pr-8">
              <span className="font-display text-xl text-brass">{String(index + 1).padStart(2, "0")}</span>
              <h3 className="mt-3 text-3xl">{title}</h3>
              <p className="mt-3 text-muted-foreground">{description}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="bg-cocoa text-cocoa-foreground">
        <div className="mx-auto grid max-w-7xl gap-5 px-5 py-24 md:grid-cols-4 md:px-10">
          {[photos.viennoiserie, photos.chocolateCake, photos.pavlova, photos.teamGlazing].map((photo, index) => (
            <Reveal key={photo.key} as="figure" delay={index * 100}>
              <div className="aspect-[3/4] overflow-hidden">
                <img src={photo.src} alt={photo.caption} loading="lazy" className="h-full w-full object-cover object-top" />
              </div>
              <figcaption className="mt-3 text-sm italic text-cocoa-foreground/70">{photo.caption}</figcaption>
            </Reveal>
          ))}
        </div>
        <div className="flex flex-wrap justify-center gap-3 pb-24">
          <Link
            to="/creations"
            className="eyebrow inline-flex items-center gap-3 bg-brand px-7 py-4 text-white transition hover:bg-brand-hover"
          >
            Explore creations <ArrowRight className="size-4" />
          </Link>
          <Link
            to="/recipes"
            className="eyebrow inline-flex items-center gap-3 border border-white/35 px-7 py-4 text-white transition hover:border-white hover:bg-white hover:text-cocoa"
          >
            Recipe library
          </Link>
          <Link
            to="/blog"
            className="eyebrow inline-flex items-center gap-3 border border-white/35 px-7 py-4 text-white transition hover:border-white hover:bg-white hover:text-cocoa"
          >
            Chef’s Journal
          </Link>
        </div>
      </section>

      <CustomSectionsRenderer sections={sections} />
    </>
  );
}
