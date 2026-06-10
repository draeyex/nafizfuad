import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type DbPage = {
  id: string;
  slug: string;
  title: string;
  seo_description: string | null;
  published: boolean;
  system: boolean;
  position: number;
};

export type DbPageSection = {
  id: string;
  page_id: string;
  section_type: string;
  position: number;
  visible: boolean;
  data: Record<string, any>;
};

export function usePages() {
  return useQuery({
    queryKey: ["pages", "list"],
    queryFn: async (): Promise<DbPage[]> => {
      const { data, error } = await supabase
        .from("pages")
        .select("id,slug,title,seo_description,published,system,position")
        .order("position", { ascending: true })
        .order("title", { ascending: true });
      if (error) throw error;
      return (data as DbPage[]) || [];
    },
  });
}

export function usePage(slug: string | undefined) {
  return useQuery({
    queryKey: ["pages", "detail", slug],
    enabled: !!slug,
    queryFn: async () => {
      const { data: page, error } = await supabase
        .from("pages")
        .select("id,slug,title,seo_description,published,system,position")
        .eq("slug", slug!)
        .maybeSingle();
      if (error) throw error;
      if (!page) return null;
      const { data: sections, error: sErr } = await supabase
        .from("page_sections")
        .select("id,page_id,section_type,position,visible,data")
        .eq("page_id", page.id)
        .order("position", { ascending: true });
      if (sErr) throw sErr;
      return { page: page as DbPage, sections: (sections as DbPageSection[]) || [] };
    },
  });
}

export function useInvalidatePages() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ["pages"] });
  };
}
