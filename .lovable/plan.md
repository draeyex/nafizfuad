# Website Builder + User Manual — phased upgrade

Everything that exists today stays: all 15 admin tabs, the pages/sections CMS, themes, nav, permissions, auth, content tables. The builder is added on top of the existing `pages` + `page_sections` model — not a parallel system.

## How it integrates

The site already renders pages from `pages` (slug/title/seo/published) and `page_sections` (ordered, typed, JSONB `data`) through `PageRenderer` + `SECTION_REGISTRY`. The builder edits exactly those rows, so anything built shows up on the real site immediately.

New concept added to the existing model: a generic `blocks` section type whose JSONB holds a nested tree of primitive elements (heading, text, image, button, container, grid, card, video, divider, spacer, custom HTML). That gives free-form drag-and-drop editing while existing typed sections (Hero, Projects, Awards, Contact…) keep working untouched and remain droppable/orderable in the canvas.

## Phase 1 — Builder foundation (this phase)

New sidebar group **BUILDER**, plus **HELP**, keeping all existing groups.

- `Website Builder` — three-pane editor:
  - Left: element/section palette (drag source) + page outline tree.
  - Center: live canvas rendering the real page through the existing renderer, with selection outlines, hover labels, drop indicators, and device widths (desktop / laptop / tablet / mobile).
  - Right: properties inspector for the selected node — content, typography, colors, layout, spacing, border, shadow, background, animation, responsive overrides (per breakpoint), advanced (custom class/CSS/id).
  - Top toolbar: page picker, undo/redo (Ctrl+Z / Ctrl+Y), autosave status chip (Saving / Saved / Unsaved / Error), manual Save, Preview, Open in new tab, Publish.
- Drag & drop with nesting and reordering, powered by `@dnd-kit`.
- Draft vs published: builder edits a draft copy; Publish writes to the live section rows. Preview renders the draft.
- Autosave debounced (~1.5s), history kept in editor state.

## Phase 2 — Pages, components, theme studio

- Page manager inside the builder: create, rename, duplicate, delete, slug change, show/hide, reorder, set homepage, draft/published.
- Reusable components library: save any node/section as a component, reuse, duplicate, edit, delete.
- Theme Studio: multiple saved themes on top of the current theme system — create, duplicate, rename, activate, reset, export/import JSON, live preview. Existing presets and the separate Admin theme are untouched.
- Global design tokens (colors, fonts, spacing, radius, shadows) editable in one place and applied through the existing CSS-variable pipeline.

## Phase 3 — Manual, AI, media, versions

- **User Manual**: editable documentation with categories, ordering, rich content, images/video/code blocks, notes/warnings, and search — backed by new `doc_categories` + `doc_pages` tables and seeded with a full manual covering every admin section.
- AI assistant panel in the builder that receives the current page + selected node and returns concrete edits, with a diff-style confirmation before applying (uses the existing AI gateway and the current admin-chat pattern).
- Media library browser (upload, replace, delete, search, metadata) wired into the builder's image pickers, using the existing Cloudinary functions.
- Version history: snapshots on publish, view and restore.
- Backup/restore of site configuration, plus new builder preferences in Settings.

## Technical notes

- New tables: `page_section_drafts`, `page_versions`, `builder_components`, `doc_categories`, `doc_pages`. Each with GRANTs, RLS, public read where needed, admin writes gated by `has_permission()`. New permission areas `builder` and `docs` join the existing list.
- Builder code is lazy-loaded inside `/admin` only — no editor bundle reaches public visitors.
- Element styles compile to inline style objects + responsive CSS scoped per node, so the public renderer stays light.
- No changes to auth, existing tables' columns, or existing components' behaviour.

Phase 1 is the meaningful chunk; I'll build it first and check in before continuing to 2 and 3.
