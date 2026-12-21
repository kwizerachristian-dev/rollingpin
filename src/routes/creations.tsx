import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { CustomSectionsRenderer } from "@/components/site/CustomSections";
import { PageHero } from "@/components/site/PageHero";
import { Monogram } from "@/components/site/RecipeCard";
import { Reveal } from "@/components/site/Reveal";
import { dietaryTags, getRecipe, photos, recipesIn, type Recipe } from "@/data/book";
import { useSiteConfig } from "@/hooks/use-site-config";
import { resolveSiteImage } from "@/lib/site-config";

export const Route = createFileRoute("/creations")({
  head: () => ({
    meta: [
      { title: "Signature Creations — Blackberry Opera Cake & Plated Entremets | Chef Eric" },
      {
        name: "description",
        content:
          "Chef Eric's signature Blackberry Opera Cake, Chocolate Mousse-Crémeux and four plated entremet suites from The Rolling Pin Bakery.",
      },
      { property: "og:title", content: "Signature Creations — Chef Eric" },
      { property: "og:description", content: "Blackberry Opera Cake, Chocolate Mousse-Crémeux and four plated entremet suites." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Creations,
});

const components = (r: Recipe) =>
  r.blocks.filter((b) => b.type === "component").map((b) => ("text" in b ? b.text : ""));

const suiteImages: Record<string, string | undefined> = {
  "tropical-pavlova-harmony": photos.pavlova.src,
};

function Creations() {
  const { getPageSections } = useSiteConfig(false);
  const sections = getPageSections("creations");
  const hero = sections.find((s) => s.id === "creations-hero");
  const heroImg = resolveSiteImage(hero?.imageKey ?? "opera", hero?.imageUrl) ?? photos.opera;

  const opera = getRecipe("blackberry-opera-cake")!;
  const mousse = getRecipe("chocolate-mousse-cremeux-with-salted-caramel-and-shortbread-crumbs")!;
  const suites = recipesIn("plated-entremets");

  return (
    <>
      <PageHero
        eyebrow={hero?.eyebrow ?? "Signature creations"}
        title={<>{hero?.heading ?? "The flagship work."}</>}
      >
        {hero?.body}
      </PageHero>

      {/* Opera */}
      <section className="bg-cocoa text-cocoa-foreground">
        <div className="mx-auto grid max-w-7xl lg:grid-cols-2">
          <Reveal variant="img-reveal" className="aspect-[3/4] overflow-hidden lg:aspect-auto">
            <img src={heroImg.src} alt={hero?.imageAlt || "Blackberry Opera Cake"} className="h-full w-full object-cover" />
          </Reveal>
          <div className="flex flex-col justify-center px-5 py-20 md:px-14">
            <p className="eyebrow text-brass">Nº 11 · Signature creation</p>
            <h2 className="mt-5 text-6xl leading-[0.9] md:text-7xl">Blackberry Opera Cake</h2>
            <p className="mt-4 font-display text-2xl italic text-cocoa-foreground/70">{opera.yield}</p>
            <ol className="mt-10 border-t border-cocoa-foreground/15">
              {components(opera).map((c, i) => (
                <Reveal as="li" key={c} delay={i * 90} className="flex items-baseline gap-5 border-b border-cocoa-foreground/15 py-4">
                  <span className="eyebrow w-6 text-brass">{String(i + 1).padStart(2, "0")}</span>
                  <span className="font-display text-2xl">{c.replace(/^\d+\.\s*/, "")}</span>
                </Reveal>
              ))}
            </ol>
            <div className="mt-10 flex flex-wrap gap-3">
              <Link
                to="/recipes/$id"
                params={{ id: opera.id }}
                className="eyebrow inline-flex w-fit items-center gap-3 bg-brand px-7 py-4 text-white transition hover:bg-brand-hover"
              >
                Full recipe <ArrowRight className="size-4" />
              </Link>
              <Link
                to="/shop/$slug"
                params={{ slug: "blackberry-opera-cake" }}
                className="eyebrow inline-flex w-fit items-center gap-3 border border-white/35 px-7 py-4 text-white transition hover:border-white hover:bg-white hover:text-cocoa"
              >
                <ShoppingBag className="size-4" /> Order in Shop
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Mousse */}
      <section className="mx-auto grid max-w-7xl min-w-0 items-center gap-10 px-4 py-20 sm:px-5 md:px-10 md:py-32 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-12">
        <Reveal className="order-2 lg:order-1">
          <p className="eyebrow text-brass">Nº 12 · {mousse.yield}</p>
          <h2 className="mt-5 text-5xl leading-[0.95] md:text-6xl">
            Chocolate Mousse-Crémeux <em className="text-brass">with Salted Caramel & Shortbread Crumbs</em>
          </h2>
          <ol className="mt-10 grid grid-cols-2 gap-px bg-border">
            {components(mousse).map((c) => (
              <li key={c} className="bg-background p-5 font-display text-xl">
                {c}
              </li>
            ))}
          </ol>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link
              to="/recipes/$id"
              params={{ id: mousse.id }}
              className="eyebrow inline-flex items-center gap-3 bg-primary px-7 py-4 text-white transition hover:bg-brand"
            >
              Full recipe <ArrowRight className="size-4" />
            </Link>
            <Link
              to="/shop/$slug"
              params={{ slug: "chocolate-mousse-cremeux" }}
              className="eyebrow inline-flex items-center gap-3 border border-foreground/30 px-7 py-4 transition hover:border-brand hover:text-brand"
            >
              <ShoppingBag className="size-4" /> Order Entremet
            </Link>
          </div>
        </Reveal>
        <Reveal variant="img-reveal" className="order-1 aspect-square overflow-hidden lg:order-2">
          <img src={photos.mousse.src} alt={mousse.name} loading="lazy" className="h-full w-full object-cover" />
        </Reveal>
      </section>

      {/* Plated entremets */}
      <section className="bg-paper">
        <div className="mx-auto max-w-7xl px-5 py-24 md:px-10 md:py-32">
          <Reveal>
            <p className="eyebrow text-brass">Nº 10 · Plated entremets</p>
            <h2 className="mt-4 text-5xl md:text-7xl">Four plated suites</h2>
          </Reveal>
          <div className="mt-16 space-y-6">
            {suites.map((s, i) => (
              <Reveal key={s.id} delay={i * 60}>
                <Link
                  to="/recipes/$id"
                  params={{ id: s.id }}
                  className="group grid min-w-0 overflow-hidden border hairline bg-card transition hover:border-brass md:grid-cols-[280px_minmax(0,1fr)]"
                >
                  <div className="aspect-[4/3] md:aspect-auto">
                    {suiteImages[s.id] ? (
                      <img src={suiteImages[s.id]} alt={photos.pavlova.caption} loading="lazy" className="h-full w-full object-cover" />
                    ) : (
                      <Monogram text={s.name} number={`10.${i + 1}`} />
                    )}
                  </div>
                  <div className="p-7 md:p-10">
                    <div className="flex flex-wrap items-baseline justify-between gap-3">
                      <h3 className="text-4xl group-hover:text-brass">{s.name}</h3>
                      <span className="eyebrow text-muted-foreground">
                        {s.yield}
                        {dietaryTags(s).length ? ` · ${dietaryTags(s).join(" · ")}` : ""}
                      </span>
                    </div>
                    <ul className="mt-6 grid gap-3 sm:grid-cols-3">
                      {components(s).map((c) => (
                        <li key={c} className="border-t hairline pt-3 font-display text-lg">
                          {c}
                        </li>
                      ))}
                    </ul>
                    {s.chefNotes[0] && <p className="mt-6 italic text-muted-foreground">“{s.chefNotes[0]}”</p>}
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <CustomSectionsRenderer sections={sections} />
    </>
  );
}
