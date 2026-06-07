import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type NavLink = {
  id: string;
  label: string;
  href: string;
  position: number;
  visible: boolean;
};

export function useNavLinks() {
  return useQuery({
    queryKey: ["nav_links"],
    queryFn: async (): Promise<NavLink[]> => {
      const { data, error } = await supabase
        .from("nav_links" as any)
        .select("id,label,href,position,visible")
        .order("position", { ascending: true });
      if (error) throw error;
      return ((data as unknown) as NavLink[]) || [];
    },
  });
}

export function useInvalidateNavLinks() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["nav_links"] });
}
