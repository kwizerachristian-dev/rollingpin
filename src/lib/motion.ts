import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, type RefObject } from "react";

let registered = false;

export function ensureGsap() {
  if (typeof window === "undefined") return false;
  if (!registered) {
    gsap.registerPlugin(ScrollTrigger);
    registered = true;
  }
  return true;
}

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return true;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Editorial GSAP motion hook for layered hero & parallax photography frames.
 * Respects `prefers-reduced-motion` and cleans up all triggers/tweens via `gsap.context`.
 */
export function useEditorialMotion(scopeRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const scope = scopeRef.current;
    if (!scope || !ensureGsap() || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      const heroFrames = gsap.utils.toArray<HTMLElement>("[data-hero-frame]");
      if (heroFrames.length > 0) {
        gsap.from(heroFrames, {
          y: 28,
          scale: 1.03,
          duration: 1.05,
          stagger: 0.14,
          ease: "power3.out",
          clearProps: "transform",
        });
      }

      const staggerCards = gsap.utils.toArray<HTMLElement>("[data-stagger-card]");
      if (staggerCards.length > 0) {
        const triggerEl = staggerCards[0]?.parentElement ?? staggerCards[0] ?? scope;
        gsap.from(staggerCards, {
          y: 18,
          opacity: 0,
          duration: 0.65,
          stagger: 0.05,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: triggerEl,
            start: "top 88%",
            once: true,
          },
        });
      }

      const parallaxEls = gsap.utils.toArray<HTMLElement>("[data-parallax]");
      for (const el of parallaxEls) {
        const speed = Number(el.dataset["parallax"] ?? "28");
        gsap.to(el, {
          y: speed,
          ease: "none",
          scrollTrigger: {
            trigger: el.closest("section") ?? el,
            start: "top bottom",
            end: "bottom top",
            scrub: 0.8,
          },
        });
      }
    }, scope);

    return () => ctx.revert();
  }, [scopeRef]);
}
