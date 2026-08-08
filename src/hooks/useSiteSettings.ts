import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type NavbarStyle = "transparent" | "dynamic" | "solid-dark" | "solid-black" | "custom";
export type NavbarLayout = "horizontal" | "vertical";
export type NavbarMenuMode = "hamburger" | "inline";
/** How the hamburger panel opens: full-width bar, or a compact anchored card. */
export type NavbarDropdownStyle = "full" | "compact";

export type NavbarSettings = {
  style: NavbarStyle;
  transparent_opacity?: number; // 0..1 background opacity for transparent/dynamic-top state
  layout?: NavbarLayout;
  menu_mode?: NavbarMenuMode; // desktop only; mobile always uses the hamburger
  dropdown_style?: NavbarDropdownStyle;
  vertical_side?: "left" | "right";
  vertical_width?: number; // px
  /** Custom colours (hex). Used when style === "custom"; text/active always apply if set. */
  bg_color?: string;
  text_color?: string;
  active_bg_color?: string;
  active_text_color?: string;
  show_border?: boolean;
};

const DEFAULT_NAVBAR: NavbarSettings = {
  style: "transparent",
  transparent_opacity: 0,
  layout: "horizontal",
  menu_mode: "hamburger",
  dropdown_style: "compact",
  vertical_side: "left",
  vertical_width: 220,
  bg_color: "#111111",
  text_color: "#ffffff",
  active_bg_color: "#ffffff",
  active_text_color: "#111111",
  show_border: true,
};

export function useNavbarSettings() {
  return useQuery({
    queryKey: ["site_settings", "navbar"],
    queryFn: async (): Promise<NavbarSettings> => {
      const { data, error } = await supabase
        .from("site_settings" as any)
        .select("value")
        .eq("key", "navbar")
        .maybeSingle();
      if (error) throw error;
      const value = (data as any)?.value as Partial<NavbarSettings> | undefined;
      return { ...DEFAULT_NAVBAR, ...(value || {}) };
    },
    staleTime: 60_000,
  });
}

export function useInvalidateNavbarSettings() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["site_settings", "navbar"] });
}

export async function saveNavbarSettings(settings: NavbarSettings) {
  const { error } = await supabase
    .from("site_settings" as any)
    .upsert({ key: "navbar", value: settings as any }, { onConflict: "key" });
  if (error) throw error;
}

export { DEFAULT_NAVBAR };
