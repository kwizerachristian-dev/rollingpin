import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHero } from "@/components/site/PageHero";
import { photos } from "@/data/book";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — Chef Eric, Head of Pastry at The Pinnacle Kigali" },
      { name: "description", content: "Chef Eric is Head of Pastry at The Pinnacle Kigali." },
      { property: "og:title", content: "Contact — Chef Eric" },
      { property: "og:description", content: "Chef Eric, Head of Pastry at The Pinnacle Kigali." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Contact,
});

function Contact() {
  return (
    <>
      <PageHero eyebrow="Contact" title={<>Chef Eric <em className="text-brass">at The Pinnacle Kigali.</em></>}>
        Chef Eric works as Head of Pastry at The Pinnacle Kigali. Direct contact details are not published in the Master Recipe Book.
      </PageHero>
      <section className="mx-auto grid max-w-7xl gap-10 px-5 pb-28 md:grid-cols-2 md:px-10">
        <div className="space-y-8 border-t hairline pt-8">
          <div><p className="eyebrow text-brass">Name</p><p className="mt-2 font-display text-3xl">Chef Eric</p></div>
          <div><p className="eyebrow text-brass">Role</p><p className="mt-2 font-display text-3xl">Head of Pastry</p></div>
          <div><p className="eyebrow text-brass">Kitchen</p><p className="mt-2 font-display text-3xl">The Pinnacle Kigali</p></div>
          <Link to="/recipes" className="eyebrow inline-block border-b border-brass pb-1">Browse the recipes</Link>
        </div>
        <img src={photos.teamGlazing.src} alt={photos.teamGlazing.caption} loading="lazy" className="aspect-[4/5] w-full object-cover" />
      </section>
    </>
  );
}
