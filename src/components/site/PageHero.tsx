import type { ReactNode } from "react";

export function PageHero({
  eyebrow,
  title,
  meta,
  children,
}: {
  eyebrow: string;
  title: ReactNode;
  meta?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden border-b border-border bg-cream/65">
      <div className="mx-auto max-w-7xl px-5 pb-12 pt-28 md:px-10 md:pb-14 md:pt-36">
        <div className="grid items-end gap-8 lg:grid-cols-[1fr_auto]">
          <div>
            <div className="flex items-center gap-3 animate-hero-in">
              <span className="h-0.5 w-8 bg-gold" />
              <p className="eyebrow text-burgundy">{eyebrow}</p>
            </div>
            <h1 className="mt-4 max-w-4xl font-display text-4xl leading-[0.98] text-[#281A17] sm:text-6xl md:text-7xl animate-hero-in [animation-delay:90ms]">
              {title}
            </h1>
            {children && (
              <div className="mt-5 max-w-2xl text-base leading-relaxed text-[#74645B] sm:text-lg animate-hero-in [animation-delay:170ms]">
                {children}
              </div>
            )}
          </div>
          {meta && (
            <div className="border-l-2 border-gold pl-5 text-sm text-[#74645B] animate-hero-in [animation-delay:220ms]">
              {meta}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
