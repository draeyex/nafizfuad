import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type NavbarStyle = "transparent" | "dynamic" | "solid-dark" | "solid-black";

export type NavbarSettings = {
  style: NavbarStyle;
  transparent_opacity?: number; // 0..1 background opacity for transparent/dynamic-top state
};

const DEFAULT_NAVBAR: NavbarSettings = { style: "transparent", transparent_opacity: 0 };

export function useNavbarSettings() {
  return useQuery({
    queryKey: ["site_settings", "navbar"],
    queryFn: async (): Promise<NavbarSettings> => {
      const { data, error } = await supabase
        .from("site_settings" as any)
        .select("value")
        .eq("key", "navbar")
        .maybeSingle();
      if (error) throw error;
      const value = (data as any)?.value as Partial<NavbarSettings> | undefined;
      return { ...DEFAULT_NAVBAR, ...(value || {}) };
    },
    staleTime: 60_000,
  });
}

export function useInvalidateNavbarSettings() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["site_settings", "navbar"] });
}

export async function saveNavbarSettings(settings: NavbarSettings) {
  const { error } = await supabase
    .from("site_settings" as any)
    .upsert({ key: "navbar", value: settings as any }, { onConflict: "key" });
  if (error) throw error;
}
