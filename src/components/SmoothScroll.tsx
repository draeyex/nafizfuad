import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import Lenis from "lenis";

// Routes that use the custom section-snap engine — Lenis must NOT run there.
const SNAP_ROUTES = new Set(["/", "/about", "/projects", "/awards", "/contact"]);

const SmoothScroll = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    if (SNAP_ROUTES.has(pathname)) return;

    // Respect user reduced-motion preference
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      wheelMultiplier: 1,
      touchMultiplier: 1.2,
      smoothWheel: true,
      // Do not smooth touch on mobile — native scrolling feels better
      syncTouch: false,
    });

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, [pathname]);

  return null;
};

export default SmoothScroll;
