import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { PageHero } from "@/components/site/PageHero";
import { Reveal } from "@/components/site/Reveal";
import { photos } from "@/data/book";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About Chef Eric — Head of Pastry, The Pinnacle Kigali" },
      { name: "description", content: "Chef Eric, Head of Pastry at The Pinnacle Kigali, and the pastry team behind the 2026 Master Recipe Book." },
      { property: "og:title", content: "About Chef Eric — Head of Pastry" },
      { property: "og:description", content: "The pastry kitchen at The Pinnacle Kigali and its 2026 Master Recipe Book." },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: About,
});

const themes = [
  ["Pastry craftsmanship", "Sablés, pâte sucrée, pralines and ganaches built from first principles."],
  ["Recipe development", "Formulas written, refined and recorded — including alternative versions like Formula A and B."],
  ["Plated dessert presentation", "Four plated entremet suites, each composed of three components and a final assembly."],
  ["Bakery production", "Burger buns, multiseed brown bread, naan and braided loaves."],
  ["Chocolate & cake finishing", "Glazes, crémeux and the layered Blackberry Opera Cake."],
  ["Teamwork, precision, consistency", "A pastry team working to professional pastry standards."],
];

function About() {
  return (
    <>
      <PageHero eyebrow="Head of Pastry — The Pinnacle Kigali" title={<>Chef Eric</>}>
        2026 Master Recipe Book
      </PageHero>
      <section className="mx-auto grid max-w-7xl gap-6 px-5 md:grid-cols-[1.4fr_1fr] md:px-10">
        <Reveal variant="img-reveal" as="figure" className="overflow-hidden">
          <img src={photos.team.src} alt={photos.team.caption} className="w-full object-cover" />
          <figcaption className="mt-3 text-sm italic text-muted-foreground">{photos.team.caption}</figcaption>
        </Reveal>
        <Reveal variant="img-reveal" as="figure" delay={150} className="overflow-hidden">
          <img src={photos.teamwork.src} alt={photos.teamwork.caption} loading="lazy" className="w-full object-cover" />
          <figcaption className="mt-3 text-sm italic text-muted-foreground">{photos.teamwork.caption}</figcaption>
        </Reveal>
      </section>
      <section className="mx-auto max-w-7xl px-5 py-24 md:px-10 md:py-32">
        <Reveal>
          <p className="eyebrow text-brass">The work</p>
          <h2 className="mt-4 max-w-3xl text-5xl md:text-6xl">What the book shows.</h2>
        </Reveal>
        <div className="mt-14 grid border-t hairline sm:grid-cols-2 lg:grid-cols-3">
          {themes.map(([t, d], i) => (
            <Reveal key={t} delay={i * 80} className="border-b hairline p-6 pl-0 sm:pr-8">
              <span className="font-display text-xl text-brass">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-3 text-3xl">{t}</h3>
              <p className="mt-3 text-muted-foreground">{d}</p>
            </Reveal>
          ))}
        </div>
      </section>
      <section className="bg-cocoa text-cocoa-foreground">
        <div className="mx-auto grid max-w-7xl gap-5 px-5 py-24 md:grid-cols-4 md:px-10">
          {[photos.viennoiserie, photos.chocolateCake, photos.pavlova, photos.teamGlazing].map((p, i) => (
            <Reveal key={p.key} as="figure" delay={i * 100}>
              <div className="aspect-[3/4] overflow-hidden"><img src={p.src} alt={p.caption} loading="lazy" className="h-full w-full object-cover" /></div>
              <figcaption className="mt-3 text-sm italic text-cocoa-foreground/70">{p.caption}</figcaption>
            </Reveal>
          ))}
        </div>
        <div className="pb-24 text-center">
          <Link to="/recipes" className="eyebrow inline-flex items-center gap-3 bg-brass px-7 py-4 text-cocoa hover:bg-cocoa-foreground">Explore the recipes <ArrowRight className="size-4" /></Link>
        </div>
      </section>
    </>
  );
}
