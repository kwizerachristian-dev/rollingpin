import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHero } from "@/components/site/PageHero";
import { photos } from "@/data/book";

const EMAIL = "chefericnorman@gmail.com";
const PHONE = "+250787333729";
const PHONE_DISPLAY = "+250 787 333 729";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — Chef Eric, Head of Pastry at The Pinnacle Kigali" },
      {
        name: "description",
        content:
          "Email Chef Eric at chefericnorman@gmail.com or call +250 787 333 729. Head of Pastry at The Pinnacle Kigali.",
      },
      { property: "og:title", content: "Contact — Chef Eric" },
      {
        property: "og:description",
        content: "Email chefericnorman@gmail.com or call +250 787 333 729 — Head of Pastry at The Pinnacle Kigali.",
      },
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
        Chef Eric works as Head of Pastry at The Pinnacle Kigali. Reach the kitchen directly by email or phone.
      </PageHero>
      <section className="mx-auto grid max-w-7xl gap-10 px-5 pb-28 md:grid-cols-2 md:px-10">
        <div className="space-y-8 border-t hairline pt-8">
          <div>
            <p className="eyebrow text-brass">Email</p>
            <a href={`mailto:${EMAIL}`} className="mt-2 inline-block font-display text-3xl hover:text-brass">
              {EMAIL}
            </a>
          </div>
          <div>
            <p className="eyebrow text-brass">Phone</p>
            <a href={`tel:${PHONE}`} className="mt-2 inline-block font-display text-3xl hover:text-brass">
              {PHONE_DISPLAY}
            </a>
          </div>
          <div>
            <p className="eyebrow text-brass">Name</p>
            <p className="mt-2 font-display text-3xl">Chef Eric</p>
          </div>
          <div>
            <p className="eyebrow text-brass">Role</p>
            <p className="mt-2 font-display text-3xl">Head of Pastry</p>
          </div>
          <div>
            <p className="eyebrow text-brass">Kitchen</p>
            <p className="mt-2 font-display text-3xl">The Pinnacle Kigali</p>
          </div>
          <div className="flex flex-wrap gap-4 pt-2">
            <a href={`mailto:${EMAIL}`} className="eyebrow border border-brass px-6 py-3 text-brass hover:bg-brass hover:text-cocoa">
              Email Chef Eric
            </a>
            <Link to="/recipes" className="eyebrow inline-block border-b border-brass pb-1 pt-4">
              Browse the recipes
            </Link>
          </div>
        </div>
        <img src={photos.teamGlazing.src} alt={photos.teamGlazing.caption} loading="lazy" className="aspect-[4/5] w-full object-cover" />
      </section>
    </>
  );
}
