import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type CursorShape = "circle" | "ring" | "dot-ring" | "square" | "blend";

export type CursorSettings = {
  /** Master toggle — when false the native OS cursor is used everywhere. */
  enabled: boolean;
  shape: CursorShape;
  /** Dot size in px. */
  dotSize: number;
  /** Follower/ring size in px. */
  ringSize: number;
  /** Ring border thickness in px. */
  ringThickness: number;
  dotColor: string;
  ringColor: string;
  /** Follower smoothing, 0.05 (lazy) → 1 (instant). */
  smoothness: number;
  /** Scale factor when hovering links/buttons. */
  hoverScale: number;
  /** Hide the native OS cursor. */
  hideNativeCursor: boolean;
  /** Difference blend mode (Lenis-style invert). */
  mixBlend: boolean;
  /** Disable on touch devices. */
  disableOnTouch: boolean;
  opacity: number;
};

export const DEFAULT_CURSOR_SETTINGS: CursorSettings = {
  enabled: true,
  shape: "dot-ring",
  dotSize: 8,
  ringSize: 36,
  ringThickness: 1,
  dotColor: "#ffffff",
  ringColor: "#ffffff",
  smoothness: 0.16,
  hoverScale: 1.8,
  hideNativeCursor: true,
  mixBlend: true,
  disableOnTouch: true,
  opacity: 1,
};

export const CURSOR_PRESETS: { name: string; description: string; values: Partial<CursorSettings> }[] = [
  {
    name: "Lenis",
    description: "Inverted dot with a soft trailing ring.",
    values: { enabled: true, shape: "dot-ring", dotSize: 8, ringSize: 36, ringThickness: 1, smoothness: 0.16, hoverScale: 1.8, mixBlend: true, dotColor: "#ffffff", ringColor: "#ffffff" },
  },
  {
    name: "Minimal dot",
    description: "Just a small precise dot.",
    values: { enabled: true, shape: "circle", dotSize: 10, smoothness: 0.35, hoverScale: 2, mixBlend: true },
  },
  {
    name: "Outline",
    description: "Thin ring only, no dot.",
    values: { enabled: true, shape: "ring", ringSize: 32, ringThickness: 1.5, smoothness: 0.2, hoverScale: 1.6, mixBlend: true },
  },
  {
    name: "Blob",
    description: "Large soft blended blob.",
    values: { enabled: true, shape: "blend", ringSize: 56, smoothness: 0.09, hoverScale: 1.4, mixBlend: true },
  },
];

export function useCursorSettings() {
  return useQuery({
    queryKey: ["site_settings", "custom_cursor"],
    queryFn: async (): Promise<CursorSettings> => {
      const { data, error } = await supabase
        .from("site_settings" as any)
        .select("value")
        .eq("key", "custom_cursor")
        .maybeSingle();
      if (error) throw error;
      const value = (data as any)?.value as Partial<CursorSettings> | undefined;
      return { ...DEFAULT_CURSOR_SETTINGS, ...(value || {}) };
    },
    staleTime: 60_000,
  });
}

export function useInvalidateCursorSettings() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["site_settings", "custom_cursor"] });
}

export async function saveCursorSettings(settings: CursorSettings) {
  const { error } = await supabase
    .from("site_settings" as any)
    .upsert({ key: "custom_cursor", value: settings as any }, { onConflict: "key" });
  if (error) throw error;
}
