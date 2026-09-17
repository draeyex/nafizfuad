import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const PERMISSION_AREAS = [
  "analytics",
  "appearance",
  "pages",
  "builder",
  "navigation",
  "scrolling",
  "cursor",
  "messages",
  "about",
  "projects",
  "awards",
  "photography",
  "videos",
  "users",
  "settings",
] as const;

export type PermissionArea = (typeof PERMISSION_AREAS)[number];

export const PERMISSION_LABELS: Record<PermissionArea, string> = {
  analytics: "Analytics",
  appearance: "Appearance",
  pages: "Pages",
  builder: "Website Builder",
  navigation: "Navigation",
  scrolling: "Scrolling",
  cursor: "Cursor",
  messages: "Messages",
  about: "About",
  projects: "Projects",
  awards: "Awards",
  photography: "Photography",
  videos: "Videos",
  users: "Users",
  settings: "Settings",
};

/** Permissions of the currently signed-in user. */
export function useMyPermissions() {
  const [permissions, setPermissions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      setPermissions([]);
      setLoading(false);
      return;
    }
    const { data } = await (supabase as any)
      .from("user_permissions")
      .select("permission")
      .eq("user_id", session.user.id);
    setPermissions(((data as any[]) || []).map((r) => r.permission));
    setLoading(false);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const can = useCallback(
    (area: PermissionArea) => permissions.includes("all") || permissions.includes(area),
    [permissions],
  );

  return { permissions, can, loading, refresh, isFullAccess: permissions.includes("all") };
}

/** Read + write permissions for any user (requires the "users" permission). */
export function useUserPermissionsAdmin() {
  const [map, setMap] = useState<Record<string, string[]>>({});

  const refresh = useCallback(async () => {
    const { data } = await (supabase as any).from("user_permissions").select("user_id, permission");
    const next: Record<string, string[]> = {};
    for (const row of ((data as any[]) || [])) {
      (next[row.user_id] ||= []).push(row.permission);
    }
    setMap(next);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const toggle = useCallback(async (userId: string, permission: string, enabled: boolean) => {
    if (enabled) {
      await (supabase as any).from("user_permissions").insert({ user_id: userId, permission });
    } else {
      await (supabase as any)
        .from("user_permissions")
        .delete()
        .eq("user_id", userId)
        .eq("permission", permission);
    }
    await refresh();
  }, [refresh]);

  return { map, toggle, refresh };
}
