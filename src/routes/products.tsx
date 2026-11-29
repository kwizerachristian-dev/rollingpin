import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { bakeryCategories, bakeryHighlights } from "@/data/bakery";

export const Route = createFileRoute("/products")({
  head: () => ({
    meta: [
      { title: "Products — The Rolling Pin Bakery" },
      {
        name: "description",
        content: "Explore The Rolling Pin Bakery's bread, pastry, cakes and made-to-order work.",
      },
    ],
  }),
  component: Products,
});

function Products() {
  return (
    <div className="pt-24">
      <section className="bg-cocoa text-cocoa-foreground">
        <div className="mx-auto max-w-7xl px-5 py-24 md:px-10 md:py-32">
          <p className="eyebrow text-brass">The bakery catalogue</p>
          <h1 className="mt-5 max-w-4xl text-6xl leading-[0.95] md:text-8xl">
            Made for the table, the celebration and the everyday.
          </h1>
          <p className="mt-8 max-w-2xl text-lg leading-relaxed text-cocoa-foreground/75">
            Browse our bakery categories and explore verified work from the existing pastry
            collection. Live products, availability and pricing will be managed from the connected
            bakery catalogue as records are approved.
          </p>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-5 py-20 md:px-10 md:py-28">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {bakeryCategories.map((category, index) => (
            <Link
              key={category.id}
              to="/contact"
              className="group border hairline bg-paper p-3 transition-transform hover:-translate-y-1"
            >
              <div className="aspect-[4/3] overflow-hidden">
                <img
                  src={category.image}
                  alt=""
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
              </div>
              <div className="p-4">
                <span className="eyebrow text-brass">{String(index + 1).padStart(2, "0")}</span>
                <h2 className="mt-3 text-3xl">{category.name}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {category.description}
                </p>
                <span className="eyebrow mt-5 inline-flex items-center gap-2">
                  Enquire <ArrowRight className="size-4" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
      <section className="bg-paper">
        <div className="mx-auto max-w-7xl px-5 py-20 md:px-10 md:py-28">
          <p className="eyebrow text-brass">From the existing collection</p>
          <h2 className="mt-4 text-5xl md:text-6xl">Featured bakery work</h2>
          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {bakeryHighlights.map((item) => (
              <article key={item.name} className="group">
                <Link to={item.href}>
                  <div className="aspect-[3/4] overflow-hidden">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>
                  <p className="eyebrow mt-4 text-brass">{item.category}</p>
                  <h3 className="mt-2 text-3xl">{item.name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-3xl px-5 py-20 text-center md:py-28">
        <p className="eyebrow text-brass">Need something made for you?</p>
        <h2 className="mt-4 text-5xl md:text-6xl">Start a custom cake enquiry.</h2>
        <p className="mt-5 text-lg text-muted-foreground">
          Tell us about the occasion, servings, flavour and design you have in mind.
        </p>
        <Link
          to="/events"
          className="eyebrow mt-8 inline-flex items-center gap-3 bg-primary px-7 py-4 text-primary-foreground hover:bg-brass hover:text-cocoa"
        >
          Plan your cake <ArrowRight className="size-4" />
        </Link>
      </section>
    </div>
  );
}
