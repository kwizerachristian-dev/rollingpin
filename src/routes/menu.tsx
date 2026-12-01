import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { PageHero } from "@/components/site/PageHero";
import { Reveal } from "@/components/site/Reveal";
import { photos } from "@/data/book";
import { listMenuItems } from "@/lib/catalog.functions";
import { formatRwf } from "@/lib/catalog";

const menuQueryOptions = queryOptions({
  queryKey: ["restaurant-menu"],
  queryFn: () => listMenuItems(),
  staleTime: 60_000,
});

export const Route = createFileRoute("/menu")({
  loader: ({ context }) => context.queryClient.ensureQueryData(menuQueryOptions),
  head: () => ({
    meta: [
      { title: "Restaurant Menu — The Rolling Pin Bakery" },
      { name: "description", content: "Explore breakfast, bakery selections, plated desserts, coffee, and drinks at The Rolling Pin Bakery." },
      { property: "og:title", content: "Restaurant Menu — The Rolling Pin Bakery" },
      { property: "og:description", content: "Breakfast, bakery selections, desserts, coffee, and drinks." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MenuPage,
});

const sectionOrder = ["Breakfast", "From the Bakery", "Desserts", "Coffee & Drinks"];

function MenuPage() {
  const { data: items } = useSuspenseQuery(menuQueryOptions);
  const sections = sectionOrder.map((category) => ({ category, items: items.filter((item) => item.category === category) })).filter((section) => section.items.length > 0);

  return (
    <>
      <PageHero eyebrow="Restaurant menu" title={<>From the bakery <em className="text-brass">to the table.</em></>}>
        Breakfast, fresh bakery selections, composed desserts, coffee, and drinks. Sample menu — final dishes, prices, and availability are being confirmed with the bakery.
      </PageHero>
      <section className="mx-auto grid max-w-7xl gap-14 px-5 pb-24 md:px-10 md:pb-32 lg:grid-cols-[1.2fr_0.8fr]">
        <div>
          {sections.map((section, sectionIndex) => (
            <Reveal key={section.category} className="border-t hairline py-10 first:pt-0" delay={sectionIndex * 80}>
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="text-4xl md:text-5xl">{section.category}</h2>
                <span className="eyebrow text-brass">{String(sectionIndex + 1).padStart(2, "0")}</span>
              </div>
              <ul className="mt-8 space-y-7">
                {section.items.map((item) => (
                  <li key={item.id}>
                    <div className="flex items-baseline gap-3">
                      <h3 className="font-display text-2xl">{item.name}</h3>
                      <span className="min-w-4 flex-1 border-b border-dotted border-brass/60" aria-hidden />
                      <span className="eyebrow whitespace-nowrap text-brass">{formatRwf(item.price_rwf)}</span>
                    </div>
                    <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">{item.description}</p>
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>
        <Reveal variant="img-reveal" className="lg:sticky lg:top-32 lg:self-start">
          <div className="aspect-[4/5] overflow-hidden"><img src={photos.pavlova.src} alt={photos.pavlova.caption} className="h-full w-full object-cover" /></div>
          <div className="mt-6 border-t hairline pt-6">
            <p className="font-display text-3xl">Ordering a celebration cake?</p>
            <p className="mt-3 text-muted-foreground">Browse the bakery catalogue or contact Chef Eric to discuss your selection.</p>
            <div className="mt-6 flex flex-wrap gap-4">
              <Link to="/shop" className="eyebrow inline-flex items-center gap-2 bg-primary px-6 py-3 text-primary-foreground hover:bg-brass hover:text-cocoa">Visit the shop <ArrowRight className="size-4" /></Link>
              <Link to="/contact" className="eyebrow border-b border-brass py-3 hover:text-brass">Contact us</Link>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
