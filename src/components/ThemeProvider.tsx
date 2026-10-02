import { useEffect } from "react";
import { useSiteTheme, themeToCssVars, googleFontsHref, DEFAULT_THEME } from "@/hooks/useSiteTheme";
import type { SiteTheme } from "@/hooks/useSiteTheme";

const FONT_LINK_ID = "site-theme-fonts";

/** Applies a theme to the document without waiting for a re-render. */
export function applyThemeToDocument(theme: SiteTheme) {
  const root = document.documentElement;
  if (theme.visual_style === "gallery-atelier" || theme.preset === "gallery-atelier") root.dataset.siteTheme = "gallery-atelier";
  else delete root.dataset.siteTheme;
  const vars = themeToCssVars(theme);
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);

  const href = googleFontsHref([theme.font_display, theme.font_body, theme.font_hero]);
  if (!href) return;
  let link = document.getElementById(FONT_LINK_ID) as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement("link");
    link.id = FONT_LINK_ID;
    link.rel = "stylesheet";
    document.head.appendChild(link);
  }
  if (link.href !== href) link.href = href;
}

/**
 * Reads the admin-configured theme from the database and writes it to :root
 * as CSS custom properties, so every page and component follows it.
 */
const ThemeProvider = () => {
  const { data } = useSiteTheme();

  useEffect(() => {
    applyThemeToDocument(data ?? DEFAULT_THEME);
  }, [data]);

  return null;
};

export default ThemeProvider;
