import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Images } from "lucide-react";
import { CustomSectionsRenderer } from "@/components/site/CustomSections";
import { PageHero } from "@/components/site/PageHero";
import { Monogram } from "@/components/site/RecipeCard";
import { Reveal } from "@/components/site/Reveal";
import { categories, categoryImage, categoryNumber, photos, recipes } from "@/data/book";
import { useSiteConfig } from "@/hooks/use-site-config";
import { resolveSiteImage } from "@/lib/site-config";

export const Route = createFileRoute("/master-book")({
  head: () => ({
    meta: [
      { title: "Master Book Gallery — Chef Eric's 2026 Recipe Book" },
      {
        name: "description",
        content:
          "Explore the cover, 12 chapters, photography, and page-by-page reader for Chef Eric's 2026 Master Recipe Book.",
      },
      { property: "og:title", content: "Master Book Gallery — Chef Eric" },
      { property: "og:description", content: "The 2026 edition, its 12 chapters, photography, and complete recipe reader." },
      { property: "og:type", content: "book" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MasterBookGallery,
});

function MasterBookGallery() {
  const { doc, getPageSections } = useSiteConfig(false);
  const sections = getPageSections("master-book");
  const hero = sections.find((s) => s.id === "book-hero");
  const coverImg =
    resolveSiteImage(doc.masterBook.coverImageKey, doc.masterBook.coverImageUrl) ?? photos.opera;

  return (
    <>
      <PageHero
        eyebrow={hero?.eyebrow ?? "Master Book Gallery"}
        title={<>{hero?.heading ?? "One book. A complete body of work."}</>}
      >
        {hero?.body ??
          "Discover the 2026 edition, its twelve chapters, original photography, and the full page-by-page reading experience."}
      </PageHero>

      <section className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-12 md:grid-cols-2 md:px-10 md:pb-28">
        <Reveal variant="img-reveal" className="relative aspect-[4/3] overflow-hidden bg-cocoa">
          <img
            src={coverImg.src}
            alt={doc.masterBook.coverCaption || "Chef Eric's Master Recipe Book cover"}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-x-0 bottom-0 border-t border-brand/60 bg-black/85 p-6 text-cocoa-foreground backdrop-blur-sm">
            <p className="eyebrow text-brass">{doc.masterBook.editionYear} Edition</p>
            <p className="mt-2 font-display text-3xl">{doc.masterBook.editionTitle}</p>
          </div>
        </Reveal>
        <Reveal>
          <p className="eyebrow editorial-rule text-brand">The collection</p>
          <h2 className="mt-4 text-5xl md:text-6xl">
            {recipes.length + doc.customRecipes.length} recipes. {categories.length} chapters.
          </h2>
          <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
            {doc.masterBook.description}
          </p>
          <dl className="mt-8 grid grid-cols-3 gap-4 border-t hairline pt-6">
            <div>
              <dt className="eyebrow text-muted-foreground">Edition</dt>
              <dd className="mt-2 font-display text-4xl tabular-nums">{doc.masterBook.editionYear}</dd>
            </div>
            <div>
              <dt className="eyebrow text-muted-foreground">Recipes</dt>
              <dd className="mt-2 font-display text-4xl tabular-nums">{recipes.length + doc.customRecipes.length}</dd>
            </div>
            <div>
              <dt className="eyebrow text-muted-foreground">Photographs</dt>
              <dd className="mt-2 font-display text-4xl tabular-nums">{doc.mediaLibrary.length}</dd>
            </div>
          </dl>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link
              to="/book"
              className="eyebrow inline-flex items-center gap-3 bg-primary px-7 py-4 text-white transition hover:bg-brand"
            >
              <BookOpen className="size-4" /> Open the reader
            </Link>
            <Link
              to="/gallery"
              className="eyebrow inline-flex items-center gap-3 border border-foreground/30 px-7 py-4 transition hover:border-brand hover:text-brand"
            >
              <Images className="size-4" /> Photo gallery
            </Link>
          </div>
        </Reveal>
      </section>

      {doc.masterBook.editions.length > 0 && (
        <section className="mx-auto max-w-7xl px-5 pb-20 md:px-10">
          <div className="border-t hairline pt-12">
            <p className="eyebrow text-brass">Editions & Monographs</p>
            <div className="mt-6 grid gap-6 md:grid-cols-2">
              {doc.masterBook.editions.map((ed) => (
                <div key={ed.id} className="border hairline bg-card p-6">
                  <div className="flex items-center justify-between gap-3">
                    <span className="eyebrow text-brass">{ed.year}</span>
                    <span className="border border-brass/40 px-2.5 py-0.5 text-xs text-brass">{ed.status}</span>
                  </div>
                  <h3 className="mt-3 text-3xl">{ed.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{ed.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="bg-paper">
        <div className="mx-auto max-w-7xl px-5 py-24 md:px-10 md:py-32">
          <Reveal className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="eyebrow text-brass">Chapter gallery</p>
              <h2 className="mt-4 text-5xl md:text-6xl">Explore the contents.</h2>
            </div>
            <Link to="/recipes" className="eyebrow inline-flex items-center gap-2 border-b border-brass pb-1 hover:text-brass">
              Search all recipes <ArrowRight className="size-4" />
            </Link>
          </Reveal>
          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category, index) => {
              const image = categoryImage(category.id);
              return (
                <Reveal key={category.id} delay={index * 50}>
                  <Link to="/recipes" search={{ cat: category.id }} className="group block border hairline bg-card">
                    <div className="aspect-[16/10] overflow-hidden">
                      {image ? (
                        <img
                          src={image.src}
                          alt={image.caption}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                      ) : (
                        <Monogram text={category.name} number={categoryNumber(category.id)} />
                      )}
                    </div>
                    <div className="flex items-start gap-4 p-6">
                      <span className="eyebrow pt-1 text-brass">{categoryNumber(category.id)}</span>
                      <div className="flex-1">
                        <h3 className="text-3xl group-hover:text-brass">{category.name}</h3>
                        <p className="eyebrow mt-2 text-muted-foreground">
                          {category.count} {category.unit}
                        </p>
                      </div>
                      <ArrowRight className="mt-1 size-4 text-brass" />
                    </div>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      <CustomSectionsRenderer sections={sections} />
    </>
  );
}
