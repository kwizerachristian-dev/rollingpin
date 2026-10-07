import type { ReactNode } from "react";

export function PageHero({ eyebrow, title, children }: { eyebrow: string; title: ReactNode; children?: ReactNode }) {
  return (
    <section className="mx-auto max-w-7xl px-5 pb-12 pt-32 md:px-10 md:pb-16 md:pt-44">
      <p className="eyebrow text-brass animate-hero-in">{eyebrow}</p>
      <h1 className="mt-5 max-w-4xl text-5xl leading-[0.95] md:text-8xl animate-hero-in [animation-delay:120ms]">{title}</h1>
      {children && <div className="mt-8 max-w-2xl text-lg text-muted-foreground animate-hero-in [animation-delay:240ms]">{children}</div>}
    </section>
  );
}
