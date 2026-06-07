---
name: Pages CMS
description: Admin-editable pages backed by pages + page_sections tables, rendered via PageRenderer and section registry; includes editable navigation and projects slideshow
type: feature
---
All site pages are CMS-driven via two tables: `pages` (slug, title, seo, published, system flag) and `page_sections` (ordered, toggleable typed sections with JSONB data).

- Section types registered in `src/lib/pageSections.ts` (SECTION_REGISTRY). Each entry maps to a React component, default data, and admin form fields.
- `PageRenderer` (`src/components/PageRenderer.tsx`) fetches a page by slug and renders visible sections in order. Wraps in Navbar/Footer unless `bare`.
- Top navigation is editable from the admin "Navigation" tab, backed by `nav_links` table (label, href, position, visible). Hamburger logo always points to `/home`.
- Homepage = `/home` (`/` redirects). Renders a `projects_slideshow` section that defaults to a fade slideshow of all projects; can be switched to a background video (YouTube / Vimeo / .mp4) via the section data.
- Scroll-jacking is limited to `/home → /about → /projects` only (`useScrollJack` hook in `App.tsx`). No scroll hijacking on any other route.
- `/services` and `/films-and-walkthroughs` are CMS-driven pages (system flag). Services cards use a compact 3-col grid. Videos shown on `/videos` and `/films-and-walkthroughs` come from the same `videos` table so they stay in sync.
- Slug editing is allowed for all pages (including system) in the admin; only deletion of system pages is blocked at the DB level.
- Admin "Pages" tab (`AdminPagesManager.tsx`): list pages, edit meta + slug, reorder sections, toggle visible, per-section forms.
