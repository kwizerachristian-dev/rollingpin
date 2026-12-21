import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef } from "react";
import { photos } from "@/data/book";
import { ensureGsap, prefersReducedMotion } from "@/lib/motion";

const OPERA_LAYERS = [
  {
    step: "01",
    name: "Glossy 70% Mirror Glaze",
    note: "Tempered Belgian dark couverture crowned with hand-cut gold leaf & macerated blackberry.",
    tint: "rgba(29, 18, 12, 0.54)",
    text: "#FAF6F0",
    image: photos.teamGlazing.src,
    alt: "Pastry team glazing rich 70% dark chocolate couverture cakes",
  },
  {
    step: "02",
    name: "Blackberry Reduction Ganache",
    note: "Bright East African orchard acidity folded into velvety dark chocolate emulsion.",
    tint: "rgba(94, 23, 46, 0.50)",
    text: "#FAF6F0",
    image: photos.platedMousse.src,
    alt: "Velvety dark chocolate ganache and orchard berry reduction",
  },
  {
    step: "03",
    name: "Roasted Espresso Soaked Joconde",
    note: "Feather-light almond sponge brushed with single-origin Rwandan espresso syrup.",
    tint: "rgba(198, 131, 67, 0.44)",
    text: "#FAF6F0",
    image: photos.operaProduction.src,
    alt: "Layered almond joconde Opera sponge in production",
  },
  {
    step: "04",
    name: "Whipped Cultured Buttercream",
    note: "Silky pâte à bombe meringue emulsified with cultured butter for a clean melt.",
    tint: "rgba(29, 18, 12, 0.42)",
    text: "#FAF6F0",
    image: photos.mousse.src,
    alt: "Silky whipped cream, mousse and buttercream pastry finish",
  },
];

/**
 * GSAP ScrollTrigger + Lenis-compatible pinned Cake Anatomy storytelling section.
 * Dissects the flagship Blackberry Opera Cake with layered elevation scrub.
 */
export function CakeAnatomyScroll() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const scope = sectionRef.current;
    if (!scope || !ensureGsap() || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      const layerEls = gsap.utils.toArray<HTMLElement>("[data-opera-layer]");
      const callouts = gsap.utils.toArray<HTMLElement>("[data-opera-callout]");

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: scope,
          start: "top 18%",
          end: "+=65%",
          scrub: 0.65,
          pin: false,
        },
      });

      layerEls.forEach((el, idx) => {
        tl.to(
          el,
          {
            y: (idx - 1.5) * 28,
            scale: 1 - idx * 0.02,
            rotationX: 6,
            ease: "none",
          },
          0,
        );
      });

      callouts.forEach((el, idx) => {
        tl.fromTo(
          el,
          { opacity: 0.35, x: 14 },
          { opacity: 1, x: 0, duration: 0.3, ease: "power2.out" },
          idx * 0.16,
        );
      });
    }, scope);

    return () => {
      ctx.revert();
      ScrollTrigger.refresh();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      className="relative overflow-hidden border-y border-[#E5D9CB] bg-[#1D120C] py-20 text-[#FAF6F0] lg:py-28"
    >
      <div className="pointer-events-none absolute -right-32 top-0 size-96 rounded-full bg-[#5E172E]/35 blur-[120px]" />
      <div className="pointer-events-none absolute -left-24 bottom-0 size-80 rounded-full bg-[#C68343]/20 blur-[110px]" />

      <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 md:px-10 lg:grid-cols-12">
        {/* Left: Layered Cross-Section Visual */}
        <div className="lg:col-span-6">
          <p className="eyebrow text-[#C68343]">Scroll Anatomy · Chef Eric&apos;s Signature</p>
          <h2 className="mt-3 font-display text-4xl font-semibold leading-[1.06] sm:text-5xl lg:text-6xl">
            Inside the <em className="font-normal text-[#E6B177]">Blackberry Opera</em>
          </h2>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-[#D8C9BC]">
            Four precision-tempered architectures layered by hand at 4:30 AM before the morning doors open on 785 KK 785 St, Gikondo.
          </p>

          <div className="relative mt-10 aspect-[4/3] w-full max-w-md overflow-hidden rounded-3xl border border-[#C68343]/35 shadow-2xl">
            <img
              src={photos.opera.src}
              alt="Blackberry Opera Cake cross-section"
              loading="lazy"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1D120C]/75 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs">
              <span className="font-mono text-[#E6B177]">4 LAYERS · 70% COUVERTURE</span>
              <span className="rounded-full bg-[#5E172E] px-2.5 py-0.5 text-[0.65rem] font-semibold">
                Gikondo Classic
              </span>
            </div>
          </div>
        </div>

        {/* Right: Dissected Scroll-Scrubbed Layer Stack with Well-Visible Culinary Imagery */}
        <div className="space-y-4 lg:col-span-6" style={{ perspective: "900px" }}>
          {OPERA_LAYERS.map((layer) => (
            <div
              key={layer.step}
              data-opera-layer
              data-opera-callout
              style={{ color: layer.text }}
              className="group relative min-h-[126px] overflow-hidden rounded-2xl border border-white/20 shadow-xl transition-transform"
            >
              <img
                src={layer.image}
                alt={layer.alt}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover object-center transition duration-700 group-hover:scale-105"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0"
                style={{
                  background: `linear-gradient(95deg, ${layer.tint} 0%, rgba(20, 12, 8, 0.34) 68%, rgba(20, 12, 8, 0.22) 100%)`,
                }}
              />
              <div className="relative z-10 flex h-full items-start justify-between gap-4 p-5 sm:p-6">
                <div className="max-w-md drop-shadow-sm">
                  <span className="inline-block rounded-full bg-black/35 px-2.5 py-0.5 font-mono text-[0.65rem] font-semibold tracking-wider text-[#FDE68A] backdrop-blur-xs">
                    LAYER {layer.step}
                  </span>
                  <h3 className="mt-2 font-display text-2xl font-bold leading-tight text-white drop-shadow">
                    {layer.name}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#FAF6F0]/95 drop-shadow-sm">
                    {layer.note}
                  </p>
                </div>
                <span className="mt-1 size-3 shrink-0 rounded-full border border-white/75 bg-white/20" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
