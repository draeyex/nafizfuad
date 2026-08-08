import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type EasingPreset = "expo" | "power2" | "power4" | "linear" | "elastic";

export type ScrollSettings = {
  /** Master toggle — when false the site uses native browser scrolling everywhere. */
  enabled: boolean;
  /** Lenis duration in seconds (used when syncTouch/lerp mode is "duration"). */
  duration: number;
  /** Interpolation intensity, 0.01 (very smooth/slow) → 0.2 (snappy). */
  lerp: number;
  /** Multiplies wheel delta — scroll speed. */
  wheelMultiplier: number;
  /** Multiplies touch delta on mobile. */
  touchMultiplier: number;
  easing: EasingPreset;
  /** Smooth scrolling on touch devices. */
  smoothTouch: boolean;
  /** "lerp" ignores duration and interpolates each frame; "duration" uses easing + duration. */
  mode: "lerp" | "duration";
  /** Enable Lenis only on these routes. Empty = all routes. Supports "/path" and "/path/*". */
  includePaths: string[];
  /** Always use native scrolling on these routes (wins over includePaths). */
  excludePaths: string[];
  /** Honour prefers-reduced-motion by falling back to native scrolling. */
  respectReducedMotion: boolean;
  /** Stacked section reveal: sections slide over each other while scrolling. */
  sectionFx: "off" | "stack" | "stack-dim";
  /** Apply the stacked effect on touch devices too. */
  sectionFxMobile: boolean;
};

export const DEFAULT_SCROLL_SETTINGS: ScrollSettings = {
  enabled: true,
  duration: 1.2,
  lerp: 0.1,
  wheelMultiplier: 1,
  touchMultiplier: 1.5,
  easing: "expo",
  smoothTouch: false,
  mode: "lerp",
  includePaths: [],
  excludePaths: ["/admin", "/login"],
  respectReducedMotion: true,
  sectionFx: "off",
  sectionFxMobile: false,
};

export const EASINGS: Record<EasingPreset, (t: number) => number> = {
  expo: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  power2: (t) => 1 - Math.pow(1 - t, 2),
  power4: (t) => 1 - Math.pow(1 - t, 4),
  linear: (t) => t,
  elastic: (t) =>
    t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1,
};

export const SCROLL_PRESETS: { name: string; description: string; values: Partial<ScrollSettings> }[] = [
  {
    name: "Native",
    description: "Browser default — no smoothing at all.",
    values: { enabled: false },
  },
  {
    name: "Subtle",
    description: "Barely-there smoothing, keeps scrolling responsive.",
    values: { enabled: true, mode: "lerp", lerp: 0.16, wheelMultiplier: 1, touchMultiplier: 1.5, smoothTouch: false, easing: "power2", duration: 0.8 },
  },
  {
    name: "Balanced",
    description: "Recommended. Fluid but never floaty.",
    values: { enabled: true, mode: "lerp", lerp: 0.1, wheelMultiplier: 1, touchMultiplier: 1.5, smoothTouch: false, easing: "expo", duration: 1.2 },
  },
  {
    name: "Cinematic",
    description: "Long, glidey motion for portfolio browsing.",
    values: { enabled: true, mode: "duration", duration: 1.8, lerp: 0.06, wheelMultiplier: 0.9, touchMultiplier: 1.4, smoothTouch: true, easing: "expo" },
  },
  {
    name: "Fast",
    description: "Quick and punchy, higher scroll speed.",
    values: { enabled: true, mode: "lerp", lerp: 0.14, wheelMultiplier: 1.4, touchMultiplier: 2, smoothTouch: false, easing: "power4", duration: 0.7 },
  },
];

/** Matches a pathname against a pattern list ("/x", "/x/*", "*"). */
export function pathMatches(pathname: string, patterns: string[]): boolean {
  return patterns.some((raw) => {
    const p = raw.trim();
    if (!p) return false;
    if (p === "*") return true;
    if (p.endsWith("/*")) return pathname === p.slice(0, -2) || pathname.startsWith(p.slice(0, -1));
    return pathname === p;
  });
}

export function shouldSmoothScroll(settings: ScrollSettings, pathname: string): boolean {
  if (!settings.enabled) return false;
  if (pathMatches(pathname, settings.excludePaths)) return false;
  if (settings.includePaths.length > 0 && !pathMatches(pathname, settings.includePaths)) return false;
  if (settings.respectReducedMotion && typeof window !== "undefined") {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  }
  return true;
}

export function useScrollSettings() {
  return useQuery({
    queryKey: ["site_settings", "smooth_scroll"],
    queryFn: async (): Promise<ScrollSettings> => {
      const { data, error } = await supabase
        .from("site_settings" as any)
        .select("value")
        .eq("key", "smooth_scroll")
        .maybeSingle();
      if (error) throw error;
      const value = (data as any)?.value as Partial<ScrollSettings> | undefined;
      return { ...DEFAULT_SCROLL_SETTINGS, ...(value || {}) };
    },
    staleTime: 60_000,
  });
}

export function useInvalidateScrollSettings() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["site_settings", "smooth_scroll"] });
}

export async function saveScrollSettings(settings: ScrollSettings) {
  const { error } = await supabase
    .from("site_settings" as any)
    .upsert({ key: "smooth_scroll", value: settings as any }, { onConflict: "key" });
  if (error) throw error;
}
