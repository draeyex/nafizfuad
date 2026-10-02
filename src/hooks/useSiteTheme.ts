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
  /** Optional composition retained when a preset is fine-tuned. */
  visual_style?: "gallery-atelier";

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

export type SiteThemePreset = {
  key: string;
  label: string;
  description: string;
  swatch: string[];
  theme: SiteTheme;
};

const p = (
  key: string,
  label: string,
  description: string,
  swatch: string[],
  overrides: Partial<SiteTheme>,
): SiteThemePreset => ({
  key,
  label,
  description,
  swatch,
  theme: { ...DEFAULT_THEME, ...overrides, preset: key },
});

/** Ready-made website looks. Every value stays editable afterwards. */
export const SITE_THEME_PRESETS: SiteThemePreset[] = [
  p("default", "Default", "The original light editorial look.", ["#fafafa", "#141414", "#e6e6e6"], {}),

  p("modern-white", "Modern White", "Soft white, rounded cards, gentle shadows.", ["#ffffff", "#111827", "#2563eb"], {
    font_display: "Outfit", font_body: "DM Sans", font_hero: "Outfit",
    heading_weight: 600, heading_tracking: -0.02, heading_line_height: 1.1,
    color_background: "0 0% 100%", color_foreground: "222 24% 11%", color_muted_foreground: "220 9% 46%",
    color_primary: "221 83% 53%", color_accent: "221 83% 53%", color_border: "220 14% 92%", color_card: "220 20% 98%",
    radius: 0.75, card_radius: 1, image_radius: 0.75, card_shadow: "sm", card_padding: 1.5, grid_gap: 1.75,
  }),

  p("minimal-white", "Minimal White", "Flat, borderless, lots of air.", ["#ffffff", "#1a1a1a", "#f2f2f2"], {
    font_display: "Inter", font_body: "Inter", font_hero: "Inter",
    heading_weight: 400, heading_tracking: -0.01,
    color_background: "0 0% 100%", color_foreground: "0 0% 10%", color_muted_foreground: "0 0% 50%",
    color_primary: "0 0% 10%", color_accent: "0 0% 20%", color_border: "0 0% 94%", color_card: "0 0% 100%",
    radius: 0, card_radius: 0, image_radius: 0, card_border_width: 0, card_shadow: "none",
    card_padding: 1, grid_gap: 2, section_spacing: 8,
  }),

  p("modern-dark", "Modern Dark", "Deep charcoal with an electric accent.", ["#0b0f19", "#e8ecf5", "#6366f1"], {
    font_display: "Space Grotesk", font_body: "DM Sans", font_hero: "Space Grotesk",
    heading_weight: 600, heading_tracking: -0.02,
    color_background: "222 33% 7%", color_foreground: "220 30% 94%", color_muted_foreground: "220 12% 62%",
    color_primary: "239 84% 67%", color_accent: "239 84% 67%", color_border: "222 20% 18%", color_card: "222 28% 11%",
    radius: 0.75, card_radius: 1, image_radius: 0.75, card_shadow: "lg", card_padding: 1.5,
  }),

  p("minimal-dark", "Minimal Dark", "Pure black, thin type, no ornament.", ["#000000", "#ededed", "#1c1c1c"], {
    font_display: "Inter", font_body: "Inter", font_hero: "Inter",
    heading_weight: 300, color_background: "0 0% 0%", color_foreground: "0 0% 93%",
    color_muted_foreground: "0 0% 58%", color_primary: "0 0% 93%", color_accent: "0 0% 80%",
    color_border: "0 0% 14%", color_card: "0 0% 5%",
    radius: 0, card_radius: 0, image_radius: 0, card_border_width: 0, card_shadow: "none", grid_gap: 2,
  }),

  p("noir-gold", "Noir & Gold", "Black canvas with warm gold highlights.", ["#0a0a0a", "#f5e6c8", "#c9a227"], {
    font_display: "Playfair Display", font_body: "Karla", font_hero: "Playfair Display",
    heading_weight: 500, heading_line_height: 1.1,
    color_background: "0 0% 4%", color_foreground: "40 45% 88%", color_muted_foreground: "40 12% 62%",
    color_primary: "45 70% 47%", color_accent: "45 70% 47%", color_border: "40 12% 16%", color_card: "0 0% 7%",
    radius: 0.15, card_radius: 0.25, image_radius: 0.15, card_shadow: "md",
  }),

  p("warm-sand", "Warm Sand", "Paper-like beige with soft brown ink.", ["#f6f1e7", "#3b332a", "#b07d4b"], {
    font_display: "Fraunces", font_body: "Work Sans", font_hero: "Fraunces",
    heading_weight: 500,
    color_background: "40 38% 94%", color_foreground: "30 16% 20%", color_muted_foreground: "30 10% 44%",
    color_primary: "28 41% 49%", color_accent: "28 41% 49%", color_border: "36 22% 85%", color_card: "40 34% 91%",
    radius: 0.5, card_radius: 0.75, image_radius: 0.5, card_shadow: "sm", card_padding: 1.5,
  }),

  p("emerald-studio", "Emerald Studio", "Cool green-tinted studio palette.", ["#f2f7f4", "#0f2a22", "#0f9d70"], {
    font_display: "Sora", font_body: "Manrope", font_hero: "Sora",
    heading_weight: 600, heading_tracking: -0.015,
    color_background: "150 22% 96%", color_foreground: "165 47% 11%", color_muted_foreground: "165 12% 40%",
    color_primary: "162 82% 34%", color_accent: "162 82% 34%", color_border: "150 16% 88%", color_card: "150 24% 93%",
    radius: 0.6, card_radius: 0.9, image_radius: 0.6, card_shadow: "sm",
  }),

  p("brutalist-pop", "Brutalist Pop", "Hard borders, loud type, flat colour.", ["#ffffff", "#000000", "#ff4d00"], {
    font_display: "Archivo", font_body: "Space Mono", font_hero: "Bebas Neue",
    heading_weight: 800, heading_uppercase: true, heading_tracking: -0.01,
    color_background: "0 0% 100%", color_foreground: "0 0% 0%", color_muted_foreground: "0 0% 35%",
    color_primary: "18 100% 50%", color_accent: "18 100% 50%", color_border: "0 0% 0%", color_card: "0 0% 100%",
    radius: 0, card_radius: 0, image_radius: 0, card_border_width: 3, card_shadow: "none", card_padding: 1.5,
  }),

  p("editorial-serif", "Editorial Serif", "Magazine typography on off-white.", ["#fbfaf7", "#1b1b19", "#8a1c1c"], {
    font_display: "Instrument Serif", font_body: "Libre Baskerville", font_hero: "Instrument Serif",
    heading_weight: 400, heading_line_height: 1.05, body_line_height: 1.75,
    color_background: "45 33% 98%", color_foreground: "60 6% 10%", color_muted_foreground: "40 6% 42%",
    color_primary: "0 66% 32%", color_accent: "0 66% 32%", color_border: "40 14% 89%", color_card: "45 25% 96%",
    radius: 0.1, card_radius: 0.15, image_radius: 0.1, section_spacing: 7,
  }),

  p("midnight-blue", "Midnight Blue", "Navy depth with a cyan glow.", ["#0a1628", "#dce9f7", "#38bdf8"], {
    font_display: "Urbanist", font_body: "Figtree", font_hero: "Urbanist",
    heading_weight: 600,
    color_background: "214 55% 10%", color_foreground: "210 55% 92%", color_muted_foreground: "210 20% 65%",
    color_primary: "199 89% 60%", color_accent: "199 89% 60%", color_border: "214 30% 20%", color_card: "214 45% 13%",
    radius: 0.6, card_radius: 0.9, image_radius: 0.6, card_shadow: "md",
  }),

  p("mono-concrete", "Mono Concrete", "Cool grey with monospaced accents.", ["#eeeeef", "#1f2124", "#5b6470"], {
    font_display: "JetBrains Mono", font_body: "IBM Plex Sans", font_hero: "JetBrains Mono",
    heading_weight: 500, heading_tracking: 0.01, heading_uppercase: true,
    color_background: "240 5% 93%", color_foreground: "220 8% 13%", color_muted_foreground: "220 6% 42%",
    color_primary: "215 12% 40%", color_accent: "215 12% 40%", color_border: "240 5% 84%", color_card: "240 5% 96%",
    radius: 0.2, card_radius: 0.3, image_radius: 0.2, card_border_width: 1, card_shadow: "none",
  }),

  p("rose-quartz", "Rose Quartz", "Soft blush tones, gentle contrast.", ["#fdf4f4", "#2c1d21", "#d1607a"], {
    font_display: "Syne", font_body: "Nunito Sans", font_hero: "Syne",
    heading_weight: 700, heading_tracking: -0.02,
    color_background: "0 60% 98%", color_foreground: "345 20% 15%", color_muted_foreground: "345 10% 45%",
    color_primary: "345 55% 60%", color_accent: "345 55% 60%", color_border: "348 30% 91%", color_card: "350 45% 96%",
    radius: 1, card_radius: 1.25, image_radius: 1, card_shadow: "sm", card_padding: 1.5,
  }),

  p("gallery-atelier", "Gallery Atelier", "An airy, experimental exhibition for architecture and images.", ["#fcfcfa", "#222a28", "#9e5039"], {
    visual_style: "gallery-atelier",
    font_display: "Space Grotesk", font_body: "Manrope", font_hero: "Space Grotesk",
    base_font_size: 16, heading_weight: 600, body_weight: 400,
    heading_tracking: 0, body_tracking: 0, body_line_height: 1.75, heading_line_height: 1.12,
    color_background: "60 20% 99%", color_foreground: "162 10% 15%", color_muted_foreground: "162 7% 39%",
    color_primary: "162 10% 15%", color_accent: "14 47% 42%", color_border: "150 7% 84%", color_card: "60 20% 99%",
    radius: 0, card_radius: 0, image_radius: 0, card_border_width: 0,
    card_shadow: "none", card_padding: 1.5, grid_gap: 2.5, section_spacing: 9,
  }),
];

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
