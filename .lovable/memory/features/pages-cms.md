---
name: Pages CMS
description: Admin-editable pages backed by pages + page_sections tables, rendered via PageRenderer and section registry
type: feature
---
All site pages are CMS-driven via two tables: `pages` (slug, title, seo, published, system flag) and `page_sections` (ordered, toggleable typed sections with JSONB data).

- Section types are registered in `src/lib/pageSections.ts` (SECTION_REGISTRY). Each entry maps to a React component, default data, and admin form fields.
- `PageRenderer` (`src/components/PageRenderer.tsx`) fetches a page by slug and renders visible sections in order. Wraps in Navbar/Footer unless `bare`.
- Homepage (`Index.tsx`) renders home page sections dynamically while preserving hash-anchor scroll behavior (each section component owns its own `<section id="...">`).
- `/videos` is `<PageRenderer slug="videos" />`. Any unknown slug routes to `CustomPage` (catch-all `/:slug`) which renders that page or NotFound.
- Admin "Pages" tab (`AdminPagesManager.tsx`): list pages, edit meta, reorder sections (up/down arrows), toggle visible, per-section forms via field schema. System pages cannot be deleted (DB trigger enforces).
- Seeded system pages: `home`, `about`, `contact`, `videos`. About/Contact still route through Index for scroll snapping; their `pages` records exist but are unused publicly.
