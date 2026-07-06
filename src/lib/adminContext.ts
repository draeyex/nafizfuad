// Lightweight observable store so the admin AI assistant always knows
// which admin tab/entity the user is editing.

export type AdminContext = {
  tab?: string;
  editing?: {
    kind: "project" | "award" | "photo";
    id?: string | null;
    title?: string;
    slug?: string;
    category?: string;
    location?: string;
    year?: string;
    description?: string;
    galleryCount?: number;
  } | null;
};

let current: AdminContext = {};
const listeners = new Set<(ctx: AdminContext) => void>();

export function setAdminContext(ctx: AdminContext) {
  current = ctx;
  listeners.forEach((l) => l(current));
}

export function getAdminContext(): AdminContext {
  return current;
}

export function subscribeAdminContext(fn: (ctx: AdminContext) => void) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
