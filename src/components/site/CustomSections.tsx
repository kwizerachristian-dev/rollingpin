import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/site/Reveal";
import { resolveSiteImage, type PageSection } from "@/lib/site-config";
import { cn } from "@/lib/utils";

const POSITION_CLASSES: Record<NonNullable<PageSection["imagePosition"]>, string> = {
  center: "object-center",
  top: "object-top",
  bottom: "object-bottom",
  left: "object-left",
  right: "object-right",
};

export function CustomSectionsRenderer({ sections }: { sections: PageSection[] }) {
  const customSections = sections.filter((s) => s.custom && s.visible);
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
                        className="eyebrow inline-flex items-center gap-2 bg-brass px-6 py-3.5 text-cocoa transition hover:bg-cocoa-foreground"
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
