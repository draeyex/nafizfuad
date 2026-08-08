import { useEffect, useRef } from "react";
import { useCursorSettings, type CursorSettings } from "@/hooks/useCursorSettings";

const HOVER_SELECTOR = 'a, button, [role="button"], input, textarea, select, label, summary, [data-cursor-hover]';

/** Lenis-style custom cursor, fully configurable from the admin panel. */
const CustomCursor = () => {
  const { data: settings } = useCursorSettings();
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!settings?.enabled) return;
    if (typeof window === "undefined") return;
    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    if (settings.disableOnTouch && isTouch) return;

    const dot = dotRef.current;
    const ring = ringRef.current;

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let ringX = mouseX;
    let ringY = mouseY;
    let hoverScale = 1;
    let targetScale = 1;
    let visible = false;

    const onMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!visible) {
        visible = true;
        ringX = mouseX;
        ringY = mouseY;
        if (dot) dot.style.opacity = String(settings.opacity);
        if (ring) ring.style.opacity = String(settings.opacity);
      }
      const target = e.target as HTMLElement | null;
      targetScale = target?.closest?.(HOVER_SELECTOR) ? settings.hoverScale : 1;
    };
    const onLeave = () => {
      visible = false;
      if (dot) dot.style.opacity = "0";
      if (ring) ring.style.opacity = "0";
    };

    let raf = 0;
    const loop = () => {
      const s = Math.min(1, Math.max(0.02, settings.smoothness));
      ringX += (mouseX - ringX) * s;
      ringY += (mouseY - ringY) * s;
      hoverScale += (targetScale - hoverScale) * 0.15;
      if (dot) dot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%)`;
      if (ring) ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%) scale(${hoverScale})`;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    window.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);

    const prevCursor = document.documentElement.style.cursor;
    if (settings.hideNativeCursor) document.documentElement.style.cursor = "none";

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeave);
      document.documentElement.style.cursor = prevCursor;
    };
  }, [settings]);

  if (!settings?.enabled) return null;
  if (typeof window !== "undefined" && settings.disableOnTouch && window.matchMedia("(pointer: coarse)").matches) return null;

  const s: CursorSettings = settings;
  const showDot = s.shape === "dot-ring" || s.shape === "circle" || s.shape === "square" || s.shape === "blend";
  const showRing = s.shape === "dot-ring" || s.shape === "ring" || s.shape === "blend";
  const blend = s.mixBlend ? ("difference" as const) : ("normal" as const);

  return (
    <>
      {showDot && (
        <div
          ref={dotRef}
          aria-hidden
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            zIndex: 9999,
            pointerEvents: "none",
            opacity: 0,
            width: s.shape === "blend" ? 0 : s.dotSize,
            height: s.shape === "blend" ? 0 : s.dotSize,
            borderRadius: s.shape === "square" ? 2 : "50%",
            background: s.dotColor,
            mixBlendMode: blend,
            willChange: "transform",
          }}
        />
      )}
      {showRing && (
        <div
          ref={ringRef}
          aria-hidden
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            zIndex: 9998,
            pointerEvents: "none",
            opacity: 0,
            width: s.ringSize,
            height: s.ringSize,
            borderRadius: s.shape === "square" ? 4 : "50%",
            border: s.shape === "blend" ? "none" : `${s.ringThickness}px solid ${s.ringColor}`,
            background: s.shape === "blend" ? s.ringColor : "transparent",
            mixBlendMode: blend,
            willChange: "transform",
            transition: "width 0.2s, height 0.2s",
          }}
        />
      )}
    </>
  );
};

export default CustomCursor;
