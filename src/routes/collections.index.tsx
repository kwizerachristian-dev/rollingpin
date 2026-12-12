import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { BakeryBreadcrumbs } from "@/components/site/BakeryBreadcrumbs";
import { Reveal } from "@/components/site/Reveal";
import { CustomSectionsRenderer } from "@/components/site/CustomSections";
import { WhyChooseUsBand } from "@/components/site/WhyChooseUsBand";
import { useSiteConfig } from "@/hooks/use-site-config";
import { BAKERY_COLLECTIONS } from "@/lib/catalog";
import { useI18n, type TranslationKey } from "@/lib/i18n";
import { resolveSiteImage } from "@/lib/site-config";

export const Route = createFileRoute("/collections/")({
  head: () => ({
    meta: [
      { title: "Collections — Cakes, Breads, Pastries & Snacks | The Rolling Pin Bakery" },
      {
        name: "description",
        content:
          "Browse all four collections at The Rolling Pin Bakery: Cakes, Breads, Pastries & Treats, and Snacks & Savouries.",
      },
    ],
  }),
  component: CollectionsOverview,
});

function CollectionsOverview() {
  const { doc } = useSiteConfig(false);
  const { t } = useI18n();

  return (
    <div className="bg-ivory text-[#281A17]">
      <section className="border-b border-border bg-cream/70 pt-28 pb-12 md:pt-36 md:pb-16">
        <div className="mx-auto max-w-7xl px-5 md:px-10">
          <BakeryBreadcrumbs items={[{ label: t("nav.collections") }]} />
          <p className="eyebrow text-[#8c6313]">{t("home.collections.eyebrow")}</p>
          <h1 className="mt-3 font-display text-4xl text-[#281A17] sm:text-6xl">
            {t("home.collections.title")}
          </h1>
          <p className="mt-4 max-w-2xl text-base text-[#74645B] sm:text-lg">
            {t("menu.subtitle")}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-14 md:px-10 md:py-20">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
          {BAKERY_COLLECTIONS.map((col, idx) => {
            const img = resolveSiteImage(col.heroImageKey);
            return (
              <Reveal key={col.slug} delay={idx * 60}>
                <article className="group flex h-full flex-col overflow-hidden rounded-lg border border-border bg-white shadow-xs transition hover:border-gold hover:shadow-lg">
                  <Link to="/collections/$slug" params={{ slug: col.slug }} className="block aspect-[4/3] overflow-hidden bg-cream">
                    {img && (
                      <img
                        src={img.src}
                        alt={t(col.translationKey as TranslationKey, col.title)}
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    )}
                  </Link>
                  <div className="flex flex-1 flex-col p-6 md:p-8">
                    <span className="eyebrow text-[#8c6313]">0{idx + 1}</span>
                    <h2 className="mt-2 font-display text-3xl text-[#281A17]">
                      {t(col.translationKey as TranslationKey, col.title)}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-[#74645B]">
                      {t(col.descriptionKey as TranslationKey)}
                    </p>
                    <ul className="mt-4 flex flex-wrap gap-2">
                      {col.subcategories.map((sub) => (
                        <li
                          key={sub.slug}
                          className="rounded-full border border-border bg-cream/70 px-3 py-1 text-xs font-medium text-[#281A17]"
                        >
                          {t(sub.translationKey as TranslationKey, sub.name)}
                        </li>
                      ))}
                    </ul>
                    <div className="mt-6 pt-4 border-t border-border">
                      <Link
                        to="/collections/$slug"
                        params={{ slug: col.slug }}
                        className="inline-flex items-center gap-2 rounded bg-burgundy px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white transition hover:bg-burgundy-dark"
                      >
                        {t("home.collections.cta")} <ArrowRight className="size-4 text-gold-warm" />
                      </Link>
                    </div>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </section>

      <CustomSectionsRenderer sections={doc.pages.collections} />
      <WhyChooseUsBand />
    </div>
  );
}
