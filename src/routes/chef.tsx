import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { photos, recipes } from "@/data/book";

export const Route = createFileRoute("/chef")({
  head: () => ({
    meta: [
      { title: "Meet Chef Eric — The Rolling Pin Bakery" },
      {
        name: "description",
        content: "Meet Chef Eric, the culinary personality behind The Rolling Pin Bakery.",
      },
    ],
  }),
  component: Chef,
});

function Chef() {
  return (
    <div className="pt-24">
      <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 md:grid-cols-2 md:px-10 md:py-32">
        <div className="aspect-[4/5] overflow-hidden">
          <img
            src={photos.team.src}
            alt={photos.team.caption}
            className="h-full w-full object-cover"
          />
        </div>
        <div>
          <p className="eyebrow text-brass">The culinary personality behind the bakery</p>
          <h1 className="mt-5 text-6xl leading-[0.95] md:text-8xl">Meet Chef Eric.</h1>
          <p className="mt-8 text-lg leading-relaxed text-muted-foreground">
            Chef Eric brings professional pastry experience, disciplined technique and a generous
            sense of hospitality to The Rolling Pin Bakery. His recipes and working notes remain
            part of the platform, while the bakery is the place where that craft becomes an
            experience for customers.
          </p>
          <p className="mt-5 text-lg leading-relaxed text-muted-foreground">
            From bread and viennoiserie to plated desserts and celebration cakes, his work is
            grounded in balance, texture and the belief that beautiful food should still feel
            welcoming.
          </p>
          <Link
            to="/recipes"
            className="eyebrow mt-10 inline-flex items-center gap-3 border-b border-brass pb-2 hover:text-brass"
          >
            Explore the recipe archive <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>
      <section className="bg-cocoa text-cocoa-foreground">
        <div className="mx-auto max-w-7xl px-5 py-20 md:px-10 md:py-28">
          <p className="eyebrow text-brass">A body of work</p>
          <div className="mt-6 grid gap-10 md:grid-cols-3">
            <div>
              <p className="font-display text-6xl">{recipes.length}</p>
              <p className="eyebrow mt-2 text-cocoa-foreground/65">Preserved recipes</p>
            </div>
            <div>
              <p className="font-display text-6xl">2026</p>
              <p className="eyebrow mt-2 text-cocoa-foreground/65">Master Recipe Book</p>
            </div>
            <div>
              <p className="font-display text-6xl">4</p>
              <p className="eyebrow mt-2 text-cocoa-foreground/65">Plated suites</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
