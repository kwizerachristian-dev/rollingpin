import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Award, Heart, Sparkles, Wheat } from "lucide-react";
import { bakeryPhotos } from "@/assets/bakery";
import { BakeryBreadcrumbs } from "@/components/site/BakeryBreadcrumbs";
import { CustomSectionsRenderer } from "@/components/site/CustomSections";
import { Reveal } from "@/components/site/Reveal";
import { photos } from "@/data/book";
import { useSiteConfig } from "@/hooks/use-site-config";
import { useI18n } from "@/lib/i18n";
import { resolveSiteImage } from "@/lib/site-config";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "Our Story — The Rolling Pin Bakery" },
      {
        name: "description",
        content:
          "Discover the story, philosophy, quality craftsmanship, bakery team, and founder Chef Eric Murangwa behind The Rolling Pin Bakery in Kigali.",
      },
    ],
  }),
  component: OurStoryPage,
});

function OurStoryPage() {
  const { getPageSections } = useSiteConfig(false);
  const { t } = useI18n();
  const aboutSections = getPageSections("about");
  const customSections = aboutSections.filter((s) => s.custom && s.visible);

  const heroSec = aboutSections.find((s) => s.id === "about-hero");
  const storySec = aboutSections.find((s) => s.id === "about-story");
  const qualitySec = aboutSections.find((s) => s.id === "about-quality");
  const craftSec = aboutSections.find((s) => s.id === "about-craft");
  const founderSec = aboutSections.find((s) => s.id === "about-founder");
  const teamSec = aboutSections.find((s) => s.id === "about-team");

  const heroImg = heroSec ? resolveSiteImage(heroSec.imageKey, heroSec.imageUrl) : { src: bakeryPhotos.heroAssortment.src, caption: "" };
  const storyImg = storySec ? resolveSiteImage(storySec.imageKey, storySec.imageUrl) : { src: photos.braided.src, caption: "" };
  const qualityImg = qualitySec ? resolveSiteImage(qualitySec.imageKey, qualitySec.imageUrl) : { src: bakeryPhotos.collectionBreads.src, caption: "" };
  const craftImg = craftSec ? resolveSiteImage(craftSec.imageKey, craftSec.imageUrl) : { src: photos.operaProduction.src, caption: "" };
  const founderImg = founderSec ? resolveSiteImage(founderSec.imageKey, founderSec.imageUrl) : { src: photos.team.src, caption: "" };
  const teamImg = teamSec ? resolveSiteImage(teamSec.imageKey, teamSec.imageUrl) : { src: photos.teamwork.src, caption: "" };

  return (
    <div className="bg-ivory text-[#281A17]">
      {/* 1. Hero introducing The Rolling Pin Bakery */}
      <section className="relative overflow-hidden bg-cream pt-28 pb-16 md:pt-36 md:pb-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 md:px-10 lg:grid-cols-12">
          <div className={heroImg ? "lg:col-span-6" : "lg:col-span-12"}>
            <BakeryBreadcrumbs items={[{ label: t("nav.ourStory") }]} />
            <p className="eyebrow text-[#8c6313]">{heroSec?.eyebrow || t("about.eyebrow")}</p>
            <h1 className="mt-3 font-display text-4xl leading-tight text-burgundy-dark sm:text-6xl">
              {heroSec?.heading || t("about.title")}
            </h1>
            <p className="mt-5 text-base leading-relaxed text-[#74645B] sm:text-lg">
              {heroSec?.body ||
                "The Rolling Pin Bakery is Kigali’s home for artisan breads, laminated croissants, bespoke wedding and celebration cakes, and timeless pastries baked fresh every day."}
            </p>
          </div>
          {heroImg && (
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-lg border border-gold/40 bg-white p-2 shadow-xl">
                <img
                  src={heroImg.src}
                  alt={heroSec?.imageAlt || "The Rolling Pin Bakery assortment"}
                  className="aspect-[16/10] w-full rounded object-cover"
                />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 2. Our Story */}
      <section className="mx-auto max-w-7xl px-5 py-16 md:px-10 md:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          {storyImg && (
            <Reveal className="overflow-hidden rounded-lg border border-border bg-white p-2 shadow-sm">
              <img
                src={storyImg.src}
                alt={storySec?.imageAlt || photos.braided.caption}
                className="aspect-[4/3] w-full rounded object-cover object-top"
              />
            </Reveal>
          )}
          <Reveal className={storyImg ? "" : "lg:col-span-2"}>
            <p className="eyebrow text-[#8c6313]">{storySec?.eyebrow || `01 · ${t("nav.ourStory")}`}</p>
            <h2 className="mt-3 font-display text-4xl text-[#281A17]">
              {storySec?.heading || "Born from Early Mornings & Honest Craft"}
            </h2>
            <p className="mt-5 text-base leading-relaxed text-[#74645B]">
              {storySec?.body ||
                "Founded with a clear conviction—that Kigali deserves an artisan bakery matching international patisserie standards—The Rolling Pin Bakery blends classical French dough fermentation and chocolate work with warmth, hospitality, and community spirit."}
            </p>
            <p className="mt-4 text-base leading-relaxed text-[#74645B]">
              Every celebration cake, loaf of brown bread, flaky croissant, and savoury snack leaves our ovens the very day it reaches your table.
            </p>
          </Reveal>
        </div>
      </section>

      {/* 3. Our Philosophy */}
      <section className="bg-burgundy py-14 text-ivory">
        <div className="mx-auto max-w-7xl px-5 md:px-10">
          <p className="eyebrow text-center text-gold-warm">Our Philosophy</p>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {[t("home.phil.1"), t("home.phil.2"), t("home.phil.3")].map((item, idx) => (
              <div key={item} className="rounded-md border border-gold/30 bg-burgundy-dark/80 p-7 text-center">
                <span className="font-display text-3xl text-gold-warm">0{idx + 1}</span>
                <h3 className="mt-2 font-display text-2xl text-ivory">{item}</h3>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Our Commitment to Quality & 5. Baking Craftsmanship */}
      <section className="mx-auto max-w-7xl px-5 py-16 md:px-10 md:py-24">
        <div className="grid gap-10 lg:grid-cols-2">
          <Reveal className="rounded-lg border border-border bg-white p-8">
            <Wheat className="size-7 text-burgundy" />
            <h2 className="mt-4 font-display text-3xl text-[#281A17]">
              {qualitySec?.heading || "Our Commitment to Quality"}
            </h2>
            <p className="mt-3 leading-relaxed text-[#74645B]">
              {qualitySec?.body ||
                "We work strictly with selected stone-milled flours, cultured butter, real vanilla, fresh orchard fruits, and Belgian chocolate couverture—avoiding shortcuts and artificial improvers across every product line."}
            </p>
            {qualityImg && (
              <img
                src={qualityImg.src}
                alt={qualitySec?.imageAlt || "Artisan breads"}
                className="mt-6 aspect-[16/10] w-full rounded object-cover"
              />
            )}
          </Reveal>

          <Reveal className="rounded-lg border border-border bg-white p-8" delay={80}>
            <Sparkles className="size-7 text-burgundy" />
            <h2 className="mt-4 font-display text-3xl text-[#281A17]">
              {craftSec?.heading || "Our Baking Craftsmanship"}
            </h2>
            <p className="mt-3 leading-relaxed text-[#74645B]">
              {craftSec?.body ||
                "From 24-hour cold-fermented sourdough and precision multi-layer butter lamination to mirror chocolate glazes and piped wedding tiers, every technique follows strict pastry-kitchen discipline."}
            </p>
            {craftImg && (
              <img
                src={craftImg.src}
                alt={craftSec?.imageAlt || "Signature layered pastry craftsmanship"}
                className="mt-6 aspect-[16/10] w-full rounded object-cover object-top"
              />
            )}
          </Reveal>
        </div>
      </section>

      {/* 6. Our Team & 7. Founder / Chef Section */}
      <section className="border-y border-border bg-cream py-16 md:py-24">
        <div className="mx-auto max-w-7xl space-y-16 px-5 md:px-10">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <Reveal className={founderImg ? "" : "lg:col-span-2"}>
              <p className="eyebrow text-[#8c6313]">{founderSec?.eyebrow || t("about.founderEyebrow")}</p>
              <h2 className="mt-3 font-display text-4xl text-[#281A17]">
                {founderSec?.heading || "Chef Eric Murangwa & Craft Leadership"}
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#74645B]">
                {founderSec?.body ||
                  "Trained in classical French patisserie and plated gastronomy, Head Chef Eric guides recipe development, apprentice mentorship, and custom celebration design across The Rolling Pin Bakery."}
              </p>
              <Link
                to="/head-chef"
                className="mt-6 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-burgundy hover:underline"
              >
                Explore Culinary Archive &amp; Recipe Book <ArrowRight className="size-4" />
              </Link>
            </Reveal>
            {founderImg && (
              <Reveal className="overflow-hidden rounded-lg border border-border bg-white p-2 shadow-sm">
                <img
                  src={founderImg.src}
                  alt={founderSec?.imageAlt || "Founder Chef Eric with bakery pastry leadership"}
                  className="aspect-[16/11] w-full rounded object-cover object-top"
                />
              </Reveal>
            )}
          </div>

          <div className="grid items-center gap-12 lg:grid-cols-2">
            {teamImg && (
              <Reveal className="order-2 overflow-hidden rounded-lg border border-border bg-white p-2 shadow-sm lg:order-1">
                <img
                  src={teamImg.src}
                  alt={teamSec?.imageAlt || "The Rolling Pin Bakery culinary and pastry team"}
                  className="aspect-[4/3] w-full rounded object-cover object-top"
                />
              </Reveal>
            )}
            <Reveal className={teamImg ? "order-1 lg:order-2" : "lg:col-span-2"}>
              <p className="eyebrow text-[#8c6313]">{teamSec?.eyebrow || "Our People"}</p>
              <h2 className="mt-3 font-display text-4xl text-[#281A17]">
                {teamSec?.heading || "Our Team"}
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#74645B]">
                {teamSec?.body ||
                  "Behind every box of morning croissants, glazed donut, meat pie, or wedding cake stands a dedicated brigade of bakers, decorators, packers, and couriers working seamlessly together."}
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 8. Our Values */}
      <section className="mx-auto max-w-7xl px-5 py-16 md:px-10">
        <p className="eyebrow text-center text-[#8c6313]">What Guides Us</p>
        <h2 className="mt-2 text-center font-display text-4xl text-[#281A17]">Our Core Values</h2>
        <div className="mt-10 grid gap-6 sm:grid-cols-3">
          {[
            { icon: Award, title: "Consistency", desc: "Exact baker’s weights and oven control so your favourite bake tastes remarkable every visit." },
            { icon: Heart, title: "Warmth", desc: "Thoughtful packaging, attentive service, and cakes tailored to life’s meaningful milestones." },
            { icon: Sparkles, title: "Artisanal Integrity", desc: "Scratch doughs, house glazes, and honest ingredients from trusted regional producers." },
          ].map((val) => {
            const Icon = val.icon;
            return (
              <div key={val.title} className="rounded-md border border-border bg-white p-6">
                <Icon className="size-6 text-burgundy" />
                <h3 className="mt-3 font-display text-2xl text-[#281A17]">{val.title}</h3>
                <p className="mt-2 text-sm text-[#74645B]">{val.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 9. Call to Action */}
      <section className="bg-burgundy py-14 text-center text-ivory">
        <div className="mx-auto max-w-3xl px-5">
          <h2 className="font-display text-3xl sm:text-5xl">Taste Craftsmanship Baked Daily</h2>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              to="/menu"
              className="rounded bg-gold px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#281A17] hover:bg-gold-warm"
            >
              {t("home.hero.ctaPrimary")}
            </Link>
            <Link
              to="/custom-cake"
              className="rounded border border-ivory/40 px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-ivory hover:bg-white hover:text-[#281A17]"
            >
              {t("home.occasions.cta")}
            </Link>
          </div>
        </div>
      </section>

      <CustomSectionsRenderer sections={customSections} />
    </div>
  );
}
