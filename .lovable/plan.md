# Implementation Plan

## 1. Editable Top Navigation
- New table `nav_links` (label, href, position, visible).
- New `AdminNavManager` tab in Admin: add/edit/delete/reorder/toggle items.
- `Navbar.tsx` fetches links from DB instead of hardcoded array. Logo (NAFIZ FUAD) stays hardcoded.

## 2. Homepage = `/home`
- `/` redirects to `/home`.
- Browser title map updated; `/home` = "Nafiz Fuad | Home".
- `Index.tsx` becomes a thin wrapper around `PageRenderer slug="home"` (keeps loading screen + ChatBot).
- Wipe existing seeded `home` page sections; seed a single new `projects_slideshow` section.

## 3. New `projects_slideshow` Section Type
- New section component that pulls all published projects and renders them as a full-bleed slideshow (Embla carousel + Framer Motion).
- Mode toggle in section data: `mode: "slideshow" | "video"`.
  - `slideshow`: autoplay interval, transition (fade/slide), show title overlay, show arrows, show dots, height (e.g. `100vh`/`80vh`), object fit.
  - `video`: video URL (YouTube/Vimeo/MP4), autoplay, loop, muted, poster image.
- All knobs editable via section form in admin.

## 4. Scroll-Jacking (home → about → projects only)
- New `useScrollJack` hook active only on `/home` and `/about` paths.
- One downward scroll past threshold triggers `navigate("/about")` (from /home) or `navigate("/projects")` (from /about), with a smooth scroll animation/fade.
- Upward scroll reverses. Disabled on touch devices below a breakpoint? Keep enabled but require larger threshold.
- No effect on any other route.

## 5. `/services` Page
- New route `/services` rendered via `PageRenderer slug="services"`.
- Seed `services` page with one `services` section.
- Redesign `ServicesSection` cards: smaller, compact grid (e.g. 3-col, tighter padding, smaller type, subtle borders) instead of large blocks.
- Add "Services" to default nav links.
- Remove the services section from the home page seed.

## 6. `/films-and-walkthroughs` Page
- New route `/films-and-walkthroughs` rendered via `PageRenderer slug="films-and-walkthroughs"`.
- Seed page with one `videos_grid` section.
- Videos source remains the single `videos` table → `/videos` and `/films-and-walkthroughs` stay in sync automatically.
- Add nav link.

## 7. Unlock System Page Slugs
- Remove "System page — slug is locked" guard in `AdminPagesManager`.
- Slug input becomes editable for all pages. Save updates `pages.slug`.
- Keep DB-level protection against *deletion* of system pages; allow slug edits.
- `PageRenderer` already resolves by slug, so updated slugs flow through. Catch-all `/:slug` already handles arbitrary slugs.

## Technical Notes
- Migrations: `nav_links` table (+ GRANTs + RLS: public read, admin write); seed defaults. Update seed pages: add `services` and `films-and-walkthroughs` system pages; clear/rewrite `home` page sections.
- New files: `src/components/sections/ProjectsSlideshowSection.tsx`, `src/hooks/useScrollJack.ts`, `src/hooks/useNavLinks.ts`, `src/components/AdminNavManager.tsx`, `src/pages/Services.tsx`, `src/pages/FilmsAndWalkthroughs.tsx`.
- Edited: `Navbar.tsx`, `App.tsx`, `Index.tsx`, `AdminPagesManager.tsx`, `Admin.tsx`, `ServicesSection.tsx`, `pageSections.ts`.
- No business-logic change to projects/videos tables.

## Rollout
1. DB migration (nav_links, new system pages, updated home sections).
2. Build slideshow section + scroll-jack hook.
3. Wire navbar to DB + admin manager.
4. Redesign services cards, add new routes.
5. Unlock slug editing.
6. QA on preview.
