import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import Lenis from "lenis";
import { EASINGS, shouldSmoothScroll, useScrollSettings } from "@/hooks/useScrollSettings";

declare global {
  interface Window {
    __lenis?: Lenis | null;
  }
}

/**
 * Global Lenis smooth scrolling, fully driven by the admin panel settings.
 * Falls back to native browser scrolling when disabled, on excluded routes,
 * or when the visitor prefers reduced motion.
 */
const SmoothScroll = () => {
  const { data: settings } = useScrollSettings();
  const { pathname } = useLocation();

  useEffect(() => {
    if (!settings) return;
    if (!shouldSmoothScroll(settings, pathname)) {
      window.__lenis = null;
      return;
    }

    const lenis = new Lenis({
      duration: settings.mode === "duration" ? settings.duration : undefined,
      lerp: settings.mode === "lerp" ? settings.lerp : undefined,
      easing: EASINGS[settings.easing] || EASINGS.expo,
      wheelMultiplier: settings.wheelMultiplier,
      touchMultiplier: settings.touchMultiplier,
      syncTouch: settings.smoothTouch,
      smoothWheel: true,
      autoRaf: false,
    });

    window.__lenis = lenis;

    // Native CSS smooth scrolling fights Lenis — disable it while Lenis is active.
    const prevBehavior = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = "auto";

    let raf = 0;
    const loop = (time: number) => {
      lenis.raf(time);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    // Pause the loop when the tab is hidden to save battery/CPU.
    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) raf = requestAnimationFrame(loop);
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      cancelAnimationFrame(raf);
      document.documentElement.style.scrollBehavior = prevBehavior;
      lenis.destroy();
      window.__lenis = null;
    };
  }, [settings, pathname]);

  return null;
};

export default SmoothScroll;
