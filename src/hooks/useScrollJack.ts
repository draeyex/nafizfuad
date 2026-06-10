import { useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";

/**
 * Scroll-jack between a fixed sequence of routes.
 * One downward scroll past the threshold navigates to the next route.
 * One upward scroll past the threshold navigates to the previous route.
 *
 * Only active on the routes listed in `sequence`.
 */
export function useScrollJack(sequence: string[]) {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const idx = sequence.indexOf(location.pathname);
    if (idx === -1) return;

    let locked = false;
    let accum = 0;
    const threshold = 80;
    const cooldownMs = 900;

    const go = (toIdx: number) => {
      if (toIdx < 0 || toIdx >= sequence.length) return;
      if (locked) return;
      locked = true;
      navigate(sequence[toIdx]);
      window.setTimeout(() => {
        locked = false;
        accum = 0;
      }, cooldownMs);
    };

    const onWheel = (e: WheelEvent) => {
      if (locked) {
        e.preventDefault();
        return;
      }
      const atTop = window.scrollY <= 2;
      const atBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 2;

      const down = e.deltaY > 0;
      const up = e.deltaY < 0;

      if (down && atBottom) {
        accum += e.deltaY;
        if (accum > threshold) go(idx + 1);
        e.preventDefault();
      } else if (up && atTop) {
        accum += e.deltaY;
        if (accum < -threshold) go(idx - 1);
        e.preventDefault();
      } else {
        accum = 0;
      }
    };

    let touchStartY = 0;
    const onTouchStart = (e: TouchEvent) => {
      touchStartY = e.touches[0].clientY;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (locked) return;
      const dy = touchStartY - e.touches[0].clientY;
      const atTop = window.scrollY <= 2;
      const atBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 2;
      if (dy > threshold && atBottom) go(idx + 1);
      else if (dy < -threshold && atTop) go(idx - 1);
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });

    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
    };
  }, [location.pathname, navigate, sequence]);
}
