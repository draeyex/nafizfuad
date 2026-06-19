
# Admin-editable pages

Goal: every public page's text, images, section visibility, and order can be edited from the admin panel — plus the ability to create brand-new pages at custom URLs.

## Approach

One unified content model powers both existing pages and new custom pages:

- A `pages` table holds page records (slug, title, SEO meta, published flag, system flag).
- A `page_sections` table holds ordered, typed sections under each page (`hero`, `rich_text`, `image`, `gallery`, `contact_info`, `contact_form`, `videos_grid`, `cta`, `services`, etc.).
- Each section stores its content as a typed `data` JSONB blob; the renderer picks the React component by `section_type` and passes `data` to it.
- Existing pages (`/about`, `/contact`, `/videos`, homepage) get seeded as `system: true` pages so they can't be deleted, but their sections are fully editable, reorderable, and toggleable.

Custom pages are the same model with `system: false` and a user-chosen slug, rendered by a catch-all `/:slug` route.

## What the admin gets

A new **Pages** tab in the admin panel:

```text
Pages
├── Home              [system]   Edit · Preview
├── About             [system]   Edit · Preview
├── Contact           [system]   Edit · Preview
├── Videos            [system]   Edit · Preview
└── + New page
```

Page editor view:

```text
[Page meta: title, slug, SEO description, published toggle]

Sections                                    [+ Add section ▾]
─────────────────────────────────────────────
⋮⋮  Hero            [visible ●]  Edit  ✕
⋮⋮  About text      [visible ●]  Edit  ✕
⋮⋮  Image gallery   [visible ○]  Edit  ✕
⋮⋮  Contact form    [visible ●]  Edit  ✕
```

- Drag to reorder (dnd-kit).
- Eye toggle hides without deleting.
- Each section type has a tailored form (text fields, image picker via existing Cloudinary upload, link, etc.).

## Section types in v1

| Type | Used by | Fields |
|---|---|---|
| `hero` | home, custom | heading, subheading, bg image, CTA label + link |
| `rich_text` | any | heading, body (multi-line), alignment |
| `image` | any | image, alt, caption, aspect |
| `gallery` | any | list of {image, alt} |
| `contact_info` | contact | list of {icon, label, value} |
| `contact_form` | contact | heading, intro, submit label |
| `videos_grid` | videos, home | heading, intro, limit |
| `projects_grid` | home | heading, intro, limit |
| `awards_grid` | home | heading, intro, limit |
| `about_split` | about | reuses existing about_blocks rendering |
| `services` | home | heading + list of {title, desc, icon} |
| `spacer` | any | height |

The existing `about_blocks` / `about_section` system stays as-is and is wrapped by an `about_split` section type, so nothing on `/about` breaks.

## Public rendering

- `<PageRenderer slug="...">` component fetches page + sections, renders sections in order, skips hidden ones.
- `/about`, `/contact`, `/videos` page files become thin wrappers around `<PageRenderer>`.
- Homepage becomes `<PageRenderer slug="home">` (existing components reused as section renderers).
- New catch-all route `/:slug` resolves any other published page; falls through to 404 if not found.
- SEO: `<title>` and `<meta description>` driven by page meta.

## Out of scope (v1)

- No free-form drag-on-canvas layout — sections are full-width and stack vertically.
- No per-section style overrides beyond what each section type exposes.
- No versioning / drafts beyond the `published` flag.
- No new-section-type creation from the UI (devs add new types in code).

## Technical details

### Database

```sql
create table public.pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  seo_description text,
  published boolean not null default true,
  system boolean not null default false,
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.page_sections (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.pages(id) on delete cascade,
  section_type text not null,
  position int not null default 0,
  visible boolean not null default true,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

GRANTs: `SELECT` to `anon` + `authenticated` (public read), full CRUD to `authenticated` gated by `has_role(auth.uid(), 'admin')`, ALL to `service_role`. RLS enabled. Seed rows for `home`, `about`, `contact`, `videos` as `system: true` with their current content mapped into sections.

### Frontend

- New files:
  - `src/lib/pageSections.ts` — section type registry, default data, renderer map.
  - `src/components/PageRenderer.tsx` — fetch + render.
  - `src/components/sections/*.tsx` — one per section type (most wrap existing components like `HeroSection`, `ContactSection`, `VideosSection`).
  - `src/components/AdminPagesManager.tsx` — list pages + page editor.
  - `src/components/admin/SectionEditor.tsx` + per-type forms.
  - `src/pages/CustomPage.tsx` — catch-all renderer.
- Edited:
  - `src/pages/Index.tsx`, `src/pages/Contact*`, `src/pages/Videos.tsx`, `src/components/AboutSection.tsx` — switch to PageRenderer.
  - `src/App.tsx` — add `/:slug` route after all named routes.
  - `src/pages/Admin.tsx` — add **Pages** tab.
  - `src/hooks/useContentQueries.ts` — `usePage(slug)`, `usePages()`, mutations.
- `dnd-kit` is already in deps for reordering.

### Migration of existing content

In the same migration, seed the four system pages and map current data:
- `home` → hero, about_split, services, projects_grid, awards_grid, videos_grid, contact_form.
- `about` → about_split.
- `contact` → contact_info + contact_form.
- `videos` → heading + videos_grid.

Existing tables (`projects`, `awards`, `photography`, `videos`, `about_blocks`) keep their separate admin managers — sections just reference them.

## Rollout

1. Migration: `pages`, `page_sections`, grants, RLS, seed system pages.
2. Build PageRenderer + section components (each existing section gets a thin wrapper).
3. Swap `/about`, `/contact`, `/videos`, `/` to use PageRenderer behind a feature flag, verify visually.
4. Build admin Pages tab: list, page meta editor, section list with drag/visibility, per-type section forms.
5. Add `/:slug` catch-all for custom pages.
6. Remove feature flag, ship.

Estimated size: ~15–20 new files, ~6 edited, 1 migration. I'd suggest I land it in two passes — DB + renderer + system-page swap first (so nothing visibly changes), then the admin editor + custom pages on top. Want me to proceed that way?
