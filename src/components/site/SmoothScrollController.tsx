import { useLocation } from "@tanstack/react-router";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { useEffect } from "react";
import { ensureGsap, prefersReducedMotion } from "@/lib/motion";

/**
 * Buttery Lenis momentum scrolling synced directly with GSAP.ticker & ScrollTrigger.
 * Disabled automatically on /admin so operational tables & modals stay native & snappy.
 */
export function SmoothScrollController() {
  const pathname = useLocation({ select: (l) => l.pathname });
  const isAdmin = pathname.startsWith("/admin");

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      typeof window.ResizeObserver !== "function" ||
      isAdmin ||
      prefersReducedMotion()
    ) {
      return;
    }
    ensureGsap();

    const lenis = new Lenis({
      duration: 1.05,
      smoothWheel: true,
      touchMultiplier: 1.4,
    });

    lenis.on("scroll", ScrollTrigger.update);
    const update = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(update);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(update);
      lenis.destroy();
    };
  }, [isAdmin]);

  return null;
}
