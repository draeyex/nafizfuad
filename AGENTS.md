# Project architecture

- Public website theme presets are stored in `src/hooks/useSiteTheme.ts` and applied by `ThemeProvider` through CSS variables; opt-in composition changes use a root theme identifier scoped outside `.admin-shell` so existing themes and admin tools stay unchanged.
- Admin portfolio exports are assembled client-side as ZIP archives so protected CMS data and media links are never routed through a new server endpoint.
- Public reads from `site_settings` are limited to website-facing keys; admin-only settings remain behind the existing permission-scoped policy to prevent leaking panel configuration.
