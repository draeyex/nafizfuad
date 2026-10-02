# Project architecture

- Public website theme presets are stored in `src/hooks/useSiteTheme.ts` and applied by `ThemeProvider` through CSS variables; opt-in composition changes use a root theme identifier scoped outside `.admin-shell` so existing themes and admin tools stay unchanged.
