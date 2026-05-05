import { useEffect } from "react";
import Lenis from "lenis";

type LenisWindow = Window & { __lenis?: Lenis };

/**
 * Global Lenis smooth scrolling on the window.
 * - Single rAF loop, cleaned up on unmount
 * - Disabled if user prefers reduced motion
 * - Lets native touch scrolling stay (better on mobile)
 */
const SmoothScroll = () => {
  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const lenis = new Lenis({
      duration: 1.0,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      wheelMultiplier: 1,
      touchMultiplier: 1.2,
      smoothWheel: true,
      syncTouch: false,
      overscroll: false,
      virtualScroll: ({ event }) => {
        const sectionRoutes = new Set(["/", "/about", "/projects", "/awards", "/contact"]);
        return !sectionRoutes.has(window.location.pathname) || event.type !== "wheel";
      },
    });

    // Expose for programmatic scrollTo (e.g. nav links, URL-driven jumps)
    (window as LenisWindow).__lenis = lenis;

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      delete (window as LenisWindow).__lenis;
    };
  }, []);

  return null;
};

export default SmoothScroll;
