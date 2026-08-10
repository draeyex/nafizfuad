import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

/**
 * Theme for the ADMIN PANEL only (scoped to the admin shell, never :root),
 * so it can be styled independently from the public website.
 * Stored in `site_settings` under the key `admin_ui_theme`, with a
 * localStorage mirror so the panel paints instantly on load.
 */

export type AdminUiTheme = {
  preset: string;

  // Typography
  font_ui: string;
  base_font_size: number; // px
  heading_weight: number;
  ui_tracking: number; // em

  // Colours (HSL triplets, e.g. "0 0% 8%")
  background: string;       // page canvas
  surface: string;          // cards / panels
  sidebar: string;
  foreground: string;
  muted_foreground: string;
  primary: string;
  primary_foreground: string;
  secondary: string;
  accent: string;
  border: string;
  destructive: string;

  // Shape, density, layout
  radius: number;         // rem — inputs, buttons
  card_radius: number;    // rem
  border_width: number;   // px
  density: number;        // 0.75 (compact) … 1.4 (roomy) — paddings & gaps
  content_width: number;  // px — max width of the content column
  sidebar_width: number;  // px
  shadow: "none" | "sm" | "md" | "lg";
  nav_style: "pill" | "flat" | "bar";
  sidebar_border: boolean;
};

export const ADMIN_SHADOWS: Record<AdminUiTheme["shadow"], string> = {
  none: "none",
  sm: "0 1px 2px 0 hsl(0 0% 0% / 0.06)",
  md: "0 4px 16px -6px hsl(0 0% 0% / 0.16)",
  lg: "0 24px 48px -18px hsl(0 0% 0% / 0.32)",
};

export const ADMIN_FONTS = [
  "Inter", "Roboto", "DM Sans", "Work Sans", "Manrope", "Outfit", "Figtree",
  "Space Grotesk", "IBM Plex Sans", "Sora", "Urbanist", "Archivo", "Rubik",
  "Nunito Sans", "JetBrains Mono",
];

const BASE: AdminUiTheme = {
  preset: "default",
  font_ui: "Inter",
  base_font_size: 15,
  heading_weight: 500,
  ui_tracking: 0,
  background: "0 0% 96%",
  surface: "0 0% 100%",
  sidebar: "0 0% 100%",
  foreground: "0 0% 8%",
  muted_foreground: "0 0% 45%",
  primary: "0 0% 8%",
  primary_foreground: "0 0% 100%",
  secondary: "0 0% 93%",
  accent: "0 0% 15%",
  border: "0 0% 88%",
  destructive: "0 72% 45%",
  radius: 0.375,
  card_radius: 0.625,
  border_width: 1,
  density: 1,
  content_width: 1152,
  sidebar_width: 256,
  shadow: "none",
  nav_style: "pill",
  sidebar_border: true,
};

export type AdminThemePreset = {
  key: string;
  label: string;
  description: string;
  swatch: string[]; // hex previews
  theme: AdminUiTheme;
};

const mk = (key: string, over: Partial<AdminUiTheme>): AdminUiTheme => ({ ...BASE, ...over, preset: key });

export const ADMIN_THEME_PRESETS: AdminThemePreset[] = [
  {
    key: "default",
    label: "Default",
    description: "The current admin look — neutral greys, flat surfaces.",
    swatch: ["#f5f5f5", "#ffffff", "#141414", "#e0e0e0"],
    theme: mk("default", {}),
  },
  {
    key: "modern-white",
    label: "Modern White",
    description: "Airy SaaS dashboard: soft shadows, blue accent, rounded cards.",
    swatch: ["#fafbfc", "#ffffff", "#3b82f6", "#e8ecf1"],
    theme: mk("modern-white", {
      font_ui: "Figtree",
      background: "210 30% 98%",
      surface: "0 0% 100%",
      sidebar: "0 0% 100%",
      foreground: "222 30% 12%",
      muted_foreground: "215 16% 47%",
      primary: "217 91% 60%",
      primary_foreground: "0 0% 100%",
      secondary: "214 32% 95%",
      accent: "217 91% 60%",
      border: "214 25% 91%",
      radius: 0.6,
      card_radius: 1,
      density: 1.15,
      shadow: "md",
      nav_style: "pill",
      sidebar_border: false,
    }),
  },
  {
    key: "minimal-white",
    label: "Minimal White",
    description: "Editorial and quiet: hairline borders, no shadows, tight type.",
    swatch: ["#ffffff", "#f5f3ee", "#0d0d0d", "#e8e4dd"],
    theme: mk("minimal-white", {
      font_ui: "Work Sans",
      base_font_size: 14,
      heading_weight: 400,
      ui_tracking: 0.01,
      background: "0 0% 100%",
      surface: "0 0% 100%",
      sidebar: "40 20% 98%",
      foreground: "0 0% 6%",
      muted_foreground: "0 0% 48%",
      primary: "0 0% 6%",
      secondary: "40 14% 95%",
      accent: "0 0% 20%",
      border: "40 12% 90%",
      radius: 0,
      card_radius: 0,
      density: 0.9,
      shadow: "none",
      nav_style: "flat",
    }),
  },
  {
    key: "modern-dark",
    label: "Modern Dark",
    description: "Deep navy console with an indigo accent and glowing cards.",
    swatch: ["#0a0a1a", "#141432", "#4f46e5", "#1e1e5a"],
    theme: mk("modern-dark", {
      font_ui: "Space Grotesk",
      background: "240 45% 6%",
      surface: "240 38% 11%",
      sidebar: "240 42% 8%",
      foreground: "230 25% 96%",
      muted_foreground: "232 16% 65%",
      primary: "243 75% 59%",
      primary_foreground: "0 0% 100%",
      secondary: "240 30% 17%",
      accent: "243 75% 65%",
      border: "240 28% 20%",
      destructive: "0 70% 55%",
      radius: 0.6,
      card_radius: 1,
      density: 1.15,
      shadow: "lg",
      nav_style: "pill",
      sidebar_border: false,
    }),
  },
  {
    key: "minimal-dark",
    label: "Minimal Dark",
    description: "Pure charcoal, hairline dividers, zero ornament.",
    swatch: ["#0d0d0d", "#171717", "#fafafa", "#2a2a2a"],
    theme: mk("minimal-dark", {
      font_ui: "Inter",
      base_font_size: 14,
      heading_weight: 400,
      background: "0 0% 5%",
      surface: "0 0% 8%",
      sidebar: "0 0% 6%",
      foreground: "0 0% 96%",
      muted_foreground: "0 0% 58%",
      primary: "0 0% 96%",
      primary_foreground: "0 0% 6%",
      secondary: "0 0% 14%",
      accent: "0 0% 80%",
      border: "0 0% 17%",
      radius: 0,
      card_radius: 0,
      density: 0.9,
      shadow: "none",
      nav_style: "flat",
    }),
  },
  {
    key: "noir-gold",
    label: "Noir & Gold",
    description: "Black studio panel with a luxurious gold accent.",
    swatch: ["#0d0d0d", "#1a1a1a", "#c9a84c", "#f0d78c"],
    theme: mk("noir-gold", {
      font_ui: "Urbanist",
      background: "0 0% 5%",
      surface: "0 0% 9%",
      sidebar: "0 0% 7%",
      foreground: "44 30% 94%",
      muted_foreground: "44 10% 62%",
      primary: "44 52% 55%",
      primary_foreground: "0 0% 8%",
      secondary: "0 0% 14%",
      accent: "44 60% 66%",
      border: "44 14% 20%",
      radius: 0.25,
      card_radius: 0.5,
      density: 1.05,
      shadow: "md",
      nav_style: "bar",
    }),
  },
  {
    key: "warm-sand",
    label: "Warm Sand",
    description: "Warm neutral paper tones, friendly and low contrast.",
    swatch: ["#faf8f5", "#f0ebe3", "#8b7355", "#c9b99a"],
    theme: mk("warm-sand", {
      font_ui: "Outfit",
      background: "36 40% 96%",
      surface: "40 45% 99%",
      sidebar: "36 34% 94%",
      foreground: "28 22% 16%",
      muted_foreground: "30 12% 44%",
      primary: "30 22% 44%",
      primary_foreground: "40 45% 98%",
      secondary: "36 30% 91%",
      accent: "26 38% 52%",
      border: "34 22% 86%",
      radius: 0.75,
      card_radius: 1.1,
      density: 1.15,
      shadow: "sm",
      nav_style: "pill",
      sidebar_border: false,
    }),
  },
  {
    key: "forest",
    label: "Emerald Studio",
    description: "Deep green workspace with gold-free, calm contrast.",
    swatch: ["#06251c", "#0b3a2c", "#2dd4a8", "#0d7a5f"],
    theme: mk("forest", {
      font_ui: "Manrope",
      background: "165 60% 7%",
      surface: "165 46% 11%",
      sidebar: "165 55% 9%",
      foreground: "150 30% 95%",
      muted_foreground: "156 16% 66%",
      primary: "165 70% 45%",
      primary_foreground: "165 60% 7%",
      secondary: "165 34% 17%",
      accent: "165 70% 55%",
      border: "165 28% 20%",
      radius: 0.5,
      card_radius: 0.9,
      density: 1.1,
      shadow: "md",
      nav_style: "pill",
      sidebar_border: false,
    }),
  },
  {
    key: "brutalist",
    label: "Brutalist Pop",
    description: "High-contrast blocks, thick borders, one loud accent.",
    swatch: ["#ffffff", "#0a0a0a", "#ff5722", "#ffeb3b"],
    theme: mk("brutalist", {
      font_ui: "Archivo",
      heading_weight: 800,
      background: "0 0% 100%",
      surface: "0 0% 100%",
      sidebar: "0 0% 100%",
      foreground: "0 0% 4%",
      muted_foreground: "0 0% 35%",
      primary: "14 100% 57%",
      primary_foreground: "0 0% 100%",
      secondary: "48 100% 88%",
      accent: "14 100% 57%",
      border: "0 0% 4%",
      radius: 0,
      card_radius: 0,
      border_width: 2,
      density: 1,
      shadow: "none",
      nav_style: "bar",
    }),
  },
];

export const DEFAULT_ADMIN_THEME: AdminUiTheme = ADMIN_THEME_PRESETS[0].theme;

const LS_KEY = "admin_ui_theme";

export function readCachedAdminTheme(): AdminUiTheme {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return { ...DEFAULT_ADMIN_THEME, ...JSON.parse(raw) };
  } catch { /* ignore */ }
  return DEFAULT_ADMIN_THEME;
}

/** Loads the admin theme (cache-first, then DB). */
export function useAdminUiTheme() {
  const [theme, setTheme] = useState<AdminUiTheme>(readCachedAdminTheme);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const { data } = await (supabase as any)
      .from("site_settings")
      .select("value")
      .eq("key", LS_KEY)
      .maybeSingle();
    const value = (data as any)?.value as Partial<AdminUiTheme> | undefined;
    if (value) {
      const merged = { ...DEFAULT_ADMIN_THEME, ...value };
      setTheme(merged);
      try { localStorage.setItem(LS_KEY, JSON.stringify(merged)); } catch { /* ignore */ }
    }
    setLoading(false);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  return { theme, setTheme, loading, refresh };
}

export async function saveAdminUiTheme(theme: AdminUiTheme) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(theme)); } catch { /* ignore */ }
  const { error } = await (supabase as any)
    .from("site_settings")
    .upsert({ key: LS_KEY, value: theme as any }, { onConflict: "key" });
  if (error) throw error;
}

/** Google Fonts href for the admin UI font. */
export function adminFontHref(family: string): string {
  if (!family) return "";
  return `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family).replace(/%20/g, "+")}:wght@300;400;500;600;700;800&display=swap`;
}

/** CSS custom properties applied to the admin shell wrapper (never :root). */
export function adminThemeVars(t: AdminUiTheme): React.CSSProperties {
  return {
    "--background": t.background,
    "--foreground": t.foreground,
    "--card": t.surface,
    "--card-foreground": t.foreground,
    "--popover": t.surface,
    "--popover-foreground": t.foreground,
    "--muted": t.secondary,
    "--muted-foreground": t.muted_foreground,
    "--primary": t.primary,
    "--primary-foreground": t.primary_foreground,
    "--secondary": t.secondary,
    "--secondary-foreground": t.foreground,
    "--accent": t.accent,
    "--accent-foreground": t.primary_foreground,
    "--destructive": t.destructive,
    "--destructive-foreground": "0 0% 100%",
    "--border": t.border,
    "--input": t.border,
    "--ring": t.accent,
    "--radius": `${t.radius}rem`,
    "--card-radius": `${t.card_radius}rem`,
    "--admin-surface": t.surface,
    "--admin-sidebar": t.sidebar,
    "--admin-border-width": `${t.border_width}px`,
    "--admin-density": String(t.density),
    "--admin-shadow": ADMIN_SHADOWS[t.shadow] ?? "none",
    "--admin-content-width": `${t.content_width}px`,
    "--admin-sidebar-width": `${t.sidebar_width}px`,
    "--admin-nav-radius": t.nav_style === "pill" ? "9999px" : t.nav_style === "bar" ? "0px" : `${t.radius}rem`,
    "--admin-font": `'${t.font_ui}', system-ui, sans-serif`,
    "--admin-font-size": `${t.base_font_size}px`,
    "--admin-heading-weight": String(t.heading_weight),
    "--admin-tracking": `${t.ui_tracking}em`,
    fontFamily: `'${t.font_ui}', system-ui, sans-serif`,
    fontSize: `${t.base_font_size}px`,
    letterSpacing: `${t.ui_tracking}em`,
  } as React.CSSProperties;
}
