import { Link, useLocation } from "@tanstack/react-router";
import { ArrowRight, EyeOff } from "lucide-react";
import type { ReactNode } from "react";
import { Reveal } from "@/components/site/Reveal";
import { useSiteConfig } from "@/hooks/use-site-config";
import { isSitePagePublic, resolveSiteImage, type PageSection } from "@/lib/site-config";
import { cn } from "@/lib/utils";

const PUBLIC_GUARDABLE_PREFIXES = [
  "/about",
  "/collections",
  "/shop",
  "/menu",
  "/custom-cake",
  "/head-chef",
  "/creations",
  "/recipes",
  "/master-book",
  "/book",
  "/gallery",
  "/blog",
  "/contact",
  "/cart",
];

/**
 * Blocks direct public viewing of any website page that an Administrator has
 * hidden or unpublished in Settings -> Website Pages Manager.
 */
export function PublishedRouteGate({ children }: { children: ReactNode }) {
  const pathname = useLocation({ select: (l) => l.pathname });
  const { doc } = useSiteConfig(false);

  const matched = PUBLIC_GUARDABLE_PREFIXES.find(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  if (matched && !isSitePagePublic(doc, matched)) {
    return (
      <div className="mx-auto max-w-xl px-5 py-36 text-center">
        <span className="mx-auto inline-flex size-12 items-center justify-center rounded-full bg-[#FFF7ED] text-[#9A3412]">
          <EyeOff className="size-5" />
        </span>
        <p className="mt-4 text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-[#B45309]">
          Page Unpublished
        </p>
        <h1 className="mt-2 font-display text-4xl font-bold text-[#1C1917] dark:text-[#FAF8F5]">
          This page is currently unavailable
        </h1>
        <p className="mt-3 text-sm text-[#78716C] dark:text-[#A89F95]">
          Explore our daily menu, celebration cakes, and bakery collections in the meantime.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            to="/"
            className="rounded-full bg-[#9A3412] px-6 py-2.5 text-xs font-semibold text-white transition hover:bg-[#7C2D12]"
          >
            Back to Home
          </Link>
          {isSitePagePublic(doc, "/menu") && (
            <Link
              to="/menu"
              className="rounded-full border border-[#E7E2DA] bg-white px-6 py-2.5 text-xs font-semibold text-[#1C1917] hover:border-[#9A3412]"
            >
              View Menu
            </Link>
          )}
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

const POSITION_CLASSES: Record<NonNullable<PageSection["imagePosition"]>, string> = {
  center: "object-center",
  top: "object-top",
  bottom: "object-bottom",
  left: "object-left",
  right: "object-right",
};

export function CustomSectionsRenderer({ sections }: { sections: PageSection[] }) {
  const customSections = sections.filter(
    (s) =>
      s.custom &&
      s.visible &&
      !/admin page management|manage website pages/i.test(`${s.label} ${s.heading}`),
  );
  if (customSections.length === 0) return null;

  return (
    <>
      {customSections.map((section, idx) => {
        const img = resolveSiteImage(section.imageKey, section.imageUrl);
        const posClass = POSITION_CLASSES[section.imagePosition ?? "center"];
        const isDark = section.layout === "feature-band" || section.layout === "banner";

        return (
          <section
            key={section.id}
            data-section-id={section.id}
            className={cn(
              isDark ? "bg-cocoa text-cocoa-foreground" : idx % 2 === 0 ? "bg-paper" : "bg-background",
            )}
          >
            <div
              className={cn(
                "mx-auto max-w-7xl px-5 py-20 md:px-10 md:py-28",
                img && section.layout !== "banner" ? "grid items-center gap-12 lg:grid-cols-2" : "",
              )}
            >
              <Reveal>
                <p className="eyebrow text-brass">{section.eyebrow}</p>
                <h2 className="mt-4 text-4xl leading-tight md:text-6xl">{section.heading}</h2>
                {section.subheading && (
                  <p className="mt-3 font-display text-2xl italic text-brass">{section.subheading}</p>
                )}
                <p className={cn("mt-5 max-w-2xl text-lg leading-relaxed", isDark ? "text-cocoa-foreground/80" : "text-muted-foreground")}>
                  {section.body}
                </p>
                {(section.primaryCtaLabel || section.secondaryCtaLabel) && (
                  <div className="mt-8 flex flex-wrap gap-3">
                    {section.primaryCtaLabel && section.primaryCtaTo && (
                      <Link
                        to={section.primaryCtaTo}
                        className="eyebrow inline-flex items-center gap-2 bg-brand px-6 py-3.5 text-white transition hover:bg-brand-hover"
                      >
                        {section.primaryCtaLabel} <ArrowRight className="size-4" />
                      </Link>
                    )}
                    {section.secondaryCtaLabel && section.secondaryCtaTo && (
                      <Link
                        to={section.secondaryCtaTo}
                        className={cn(
                          "eyebrow inline-flex items-center gap-2 border px-6 py-3.5 transition",
                          isDark
                            ? "border-cocoa-foreground/30 text-cocoa-foreground hover:border-brass hover:text-brass"
                            : "border-foreground/30 hover:border-brass hover:text-brass",
                        )}
                      >
                        {section.secondaryCtaLabel}
                      </Link>
                    )}
                  </div>
                )}
              </Reveal>
              {img && section.layout !== "banner" && (
                <Reveal variant="img-reveal" className="overflow-hidden">
                  <div className="aspect-[4/3] overflow-hidden">
                    <img
                      src={img.src}
                      alt={section.imageAlt || img.caption || section.heading}
                      loading="lazy"
                      className={cn("h-full w-full object-cover", posClass)}
                    />
                  </div>
                  {(section.imageCaption || img.caption) && (
                    <p className={cn("mt-3 text-xs italic", isDark ? "text-cocoa-foreground/65" : "text-muted-foreground")}>
                      {section.imageCaption || img.caption}
                    </p>
                  )}
                </Reveal>
              )}
            </div>
          </section>
        );
      })}
    </>
  );
}
