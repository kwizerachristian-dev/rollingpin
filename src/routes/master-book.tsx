import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Images } from "lucide-react";
import { PageHero } from "@/components/site/PageHero";
import { Reveal } from "@/components/site/Reveal";
import { Monogram } from "@/components/site/RecipeCard";
import { categories, categoryImage, categoryNumber, photos, recipes } from "@/data/book";

export const Route = createFileRoute("/master-book")({
  head: () => ({
    meta: [
      { title: "Master Book Gallery — Chef Eric's 2026 Recipe Book" },
      { name: "description", content: "Explore the cover, 12 chapters, photography, and page-by-page reader for Chef Eric's 2026 Master Recipe Book." },
      { property: "og:title", content: "Master Book Gallery — Chef Eric" },
      { property: "og:description", content: "The 2026 edition, its 12 chapters, photography, and complete recipe reader." },
      { property: "og:type", content: "book" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MasterBookGallery,
});

function MasterBookGallery() {
  return (
    <>
      <PageHero eyebrow="Master Book Gallery" title={<>One book. <em className="text-brass">A complete body of work.</em></>}>
        Discover the 2026 edition, its twelve chapters, original photography, and the full page-by-page reading experience.
      </PageHero>

      <section className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-24 md:grid-cols-2 md:px-10 md:pb-32">
        <Reveal variant="img-reveal" className="relative aspect-[4/3] overflow-hidden bg-cocoa">
          <img src={photos.opera.src} alt="Blackberry Opera Cake from the 2026 Master Recipe Book" className="h-full w-full object-cover" />
          <div className="absolute inset-x-0 bottom-0 bg-cocoa/85 p-6 text-cocoa-foreground backdrop-blur-sm">
            <p className="eyebrow text-brass">2026 Edition</p>
            <p className="mt-2 font-display text-3xl">Chef Eric's Master Recipe Book</p>
          </div>
        </Reveal>
        <Reveal>
          <p className="eyebrow text-brass">The collection</p>
          <h2 className="mt-4 text-5xl md:text-6xl">{recipes.length} recipes. {categories.length} chapters.</h2>
          <p className="mt-6 text-lg leading-relaxed text-muted-foreground">Cookies and doughs, sauces and glazes, sorbets and ice cream, bread, cakes, tarts, signature entremets, and four plated dessert suites — preserved as written in the source book.</p>
          <dl className="mt-8 grid grid-cols-3 gap-4 border-t hairline pt-6">
            <div><dt className="eyebrow text-muted-foreground">Edition</dt><dd className="mt-2 font-display text-4xl">2026</dd></div>
            <div><dt className="eyebrow text-muted-foreground">Recipes</dt><dd className="mt-2 font-display text-4xl">{recipes.length}</dd></div>
            <div><dt className="eyebrow text-muted-foreground">Photographs</dt><dd className="mt-2 font-display text-4xl">14</dd></div>
          </dl>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link to="/book" className="eyebrow inline-flex items-center gap-3 bg-primary px-7 py-4 text-primary-foreground hover:bg-brass hover:text-cocoa"><BookOpen className="size-4" /> Open the reader</Link>
            <Link to="/gallery" className="eyebrow inline-flex items-center gap-3 border border-foreground/30 px-7 py-4 hover:border-brass hover:text-brass"><Images className="size-4" /> Photo gallery</Link>
          </div>
        </Reveal>
      </section>

      <section className="bg-paper">
        <div className="mx-auto max-w-7xl px-5 py-24 md:px-10 md:py-32">
          <Reveal className="flex flex-wrap items-end justify-between gap-6">
            <div><p className="eyebrow text-brass">Chapter gallery</p><h2 className="mt-4 text-5xl md:text-6xl">Explore the contents.</h2></div>
            <Link to="/recipes" className="eyebrow inline-flex items-center gap-2 border-b border-brass pb-1 hover:text-brass">Search all recipes <ArrowRight className="size-4" /></Link>
          </Reveal>
          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category, index) => {
              const image = categoryImage(category.id);
              return (
                <Reveal key={category.id} delay={index * 50}>
                  <Link to="/recipes" search={{ cat: category.id }} className="group block border hairline bg-card">
                    <div className="aspect-[16/10] overflow-hidden">
                      {image ? <img src={image.src} alt={image.caption} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" /> : <Monogram text={category.name} number={categoryNumber(category.id)} />}
                    </div>
                    <div className="flex items-start gap-4 p-6">
                      <span className="eyebrow pt-1 text-brass">{categoryNumber(category.id)}</span>
                      <div className="flex-1"><h3 className="text-3xl group-hover:text-brass">{category.name}</h3><p className="eyebrow mt-2 text-muted-foreground">{category.count} {category.unit}</p></div>
                      <ArrowRight className="mt-1 size-4 text-brass" />
                    </div>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
