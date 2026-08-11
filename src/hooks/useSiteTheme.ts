import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/**
 * Site-wide theme / typography settings, stored in `site_settings` under the
 * key `theme`. Everything here is rendered into CSS custom properties on
 * :root by <ThemeProvider />, so a change instantly affects every page,
 * section, grid and card without touching code.
 */

export type SiteTheme = {
  /** Key of the applied preset, or "custom" once anything is fine-tuned. */
  preset?: string;

  // Typography
  font_display: string;
  font_body: string;
  font_hero: string;
  base_font_size: number; // px, drives rem scale for the whole site
  heading_scale: number; // multiplier applied to heading sizes
  heading_weight: number;
  body_weight: number;
  heading_tracking: number; // em
  body_tracking: number; // em
  body_line_height: number;
  heading_line_height: number;
  heading_uppercase: boolean;
  heading_italic: boolean;

  // Colour (HSL triplets, e.g. "0 0% 8%")
  color_background: string;
  color_foreground: string;
  color_muted_foreground: string;
  color_primary: string;
  color_accent: string;
  color_border: string;
  color_card: string;

  // Shape & layout — grids and cards
  radius: number; // rem
  card_radius: number; // rem
  card_border_width: number; // px
  card_padding: number; // rem
  grid_gap: number; // rem
  section_spacing: number; // rem
  card_shadow: "none" | "sm" | "md" | "lg";
  image_radius: number; // rem
};

export const DEFAULT_THEME: SiteTheme = {
  preset: "default",
  font_display: "Roboto",
  font_body: "Roboto",
  font_hero: "Roboto",
  base_font_size: 16,
  heading_scale: 1,
  heading_weight: 300,
  body_weight: 400,
  heading_tracking: 0,
  body_tracking: 0,
  body_line_height: 1.6,
  heading_line_height: 1.15,
  heading_uppercase: false,
  heading_italic: false,

  color_background: "0 0% 98%",
  color_foreground: "0 0% 8%",
  color_muted_foreground: "0 0% 45%",
  color_primary: "0 0% 8%",
  color_accent: "0 0% 15%",
  color_border: "0 0% 90%",
  color_card: "0 0% 96%",

  radius: 0.25,
  card_radius: 0.5,
  card_border_width: 1,
  card_padding: 1.25,
  grid_gap: 1.5,
  section_spacing: 6,
  card_shadow: "none",
  image_radius: 0.25,
};

/** Curated Google Fonts offered in the admin panel. */
export const GOOGLE_FONTS = [
  "Roboto", "Inter", "Poppins", "Montserrat", "Lato", "Open Sans", "Raleway",
  "Oswald", "Playfair Display", "Merriweather", "Lora", "Cormorant Garamond",
  "DM Sans", "Work Sans", "Space Grotesk", "Manrope", "Outfit", "Figtree",
  "Syne", "Sora", "Urbanist", "Archivo", "Bebas Neue", "Barlow", "Karla",
  "IBM Plex Sans", "Rubik", "Nunito Sans", "Libre Baskerville", "Cabin",
  "JetBrains Mono", "Space Mono", "Instrument Serif", "Fraunces", "Epilogue",
];

export const SHADOWS: Record<SiteTheme["card_shadow"], string> = {
  none: "none",
  sm: "0 1px 2px 0 hsl(0 0% 0% / 0.06)",
  md: "0 4px 14px -4px hsl(0 0% 0% / 0.12)",
  lg: "0 18px 40px -12px hsl(0 0% 0% / 0.22)",
};

export function useSiteTheme() {
  return useQuery({
    queryKey: ["site_settings", "theme"],
    queryFn: async (): Promise<SiteTheme> => {
      const { data, error } = await supabase
        .from("site_settings" as any)
        .select("value")
        .eq("key", "theme")
        .maybeSingle();
      if (error) throw error;
      const value = (data as any)?.value as Partial<SiteTheme> | undefined;
      return { ...DEFAULT_THEME, ...(value || {}) };
    },
    staleTime: 60_000,
  });
}

export function useInvalidateSiteTheme() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["site_settings", "theme"] });
}

export async function saveSiteTheme(theme: SiteTheme) {
  const { error } = await supabase
    .from("site_settings" as any)
    .upsert({ key: "theme", value: theme as any }, { onConflict: "key" });
  if (error) throw error;
}

/** Builds the Google Fonts stylesheet URL for the selected families. */
export function googleFontsHref(families: string[]): string {
  const unique = Array.from(new Set(families.filter(Boolean)));
  if (unique.length === 0) return "";
  const params = unique
    .map((f) => `family=${encodeURIComponent(f).replace(/%20/g, "+")}:wght@100;200;300;400;500;600;700;800;900`)
    .join("&");
  return `https://fonts.googleapis.com/css2?${params}&display=swap`;
}

/** Turns a theme object into the CSS custom properties applied to :root. */
export function themeToCssVars(theme: SiteTheme): Record<string, string> {
  return {
    "--font-display": `'${theme.font_display}', system-ui, sans-serif`,
    "--font-body": `'${theme.font_body}', system-ui, sans-serif`,
    "--font-hero": `'${theme.font_hero}', system-ui, sans-serif`,
    "--base-font-size": `${theme.base_font_size}px`,
    "--heading-scale": String(theme.heading_scale),
    "--heading-weight": String(theme.heading_weight),
    "--body-weight": String(theme.body_weight),
    "--heading-tracking": `${theme.heading_tracking}em`,
    "--body-tracking": `${theme.body_tracking}em`,
    "--body-line-height": String(theme.body_line_height),
    "--heading-line-height": String(theme.heading_line_height),
    "--heading-transform": theme.heading_uppercase ? "uppercase" : "none",
    "--heading-style": theme.heading_italic ? "italic" : "normal",

    "--background": theme.color_background,
    "--foreground": theme.color_foreground,
    "--muted-foreground": theme.color_muted_foreground,
    "--primary": theme.color_primary,
    "--accent": theme.color_accent,
    "--border": theme.color_border,
    "--input": theme.color_border,
    "--card": theme.color_card,

    "--radius": `${theme.radius}rem`,
    "--card-radius": `${theme.card_radius}rem`,
    "--card-border-width": `${theme.card_border_width}px`,
    "--card-padding": `${theme.card_padding}rem`,
    "--grid-gap": `${theme.grid_gap}rem`,
    "--section-spacing": `${theme.section_spacing}rem`,
    "--card-shadow": SHADOWS[theme.card_shadow] ?? "none",
    "--image-radius": `${theme.image_radius}rem`,
  };
}
