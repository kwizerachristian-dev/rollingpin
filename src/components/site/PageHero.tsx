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
    <section className="relative overflow-hidden border-b hairline bg-background">
      <div className="mx-auto max-w-7xl px-5 pb-12 pt-32 md:px-10 md:pb-16 md:pt-44">
        <div className="grid items-end gap-8 lg:grid-cols-[1fr_auto]">
          <div>
            <p className="eyebrow editorial-rule text-brand animate-hero-in">{eyebrow}</p>
            <h1 className="mt-5 max-w-4xl text-5xl leading-[0.94] sm:text-6xl md:text-8xl animate-hero-in [animation-delay:110ms]">
              {title}
            </h1>
            {children && (
              <div className="mt-7 max-w-2xl text-lg leading-relaxed text-muted-foreground animate-hero-in [animation-delay:210ms]">
                {children}
              </div>
            )}
          </div>
          {meta && (
            <div className="border-l-2 border-brand pl-5 text-sm text-muted-foreground animate-hero-in [animation-delay:280ms]">
              {meta}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
