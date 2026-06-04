import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

// Caching defaults are inherited from QueryClient (5 min stale, 30 min gc).
// Per-query overrides go below when content changes more or less often.

const PAGE_SIZE = 60; // upper bound for a single portfolio page

// ---------- Projects ----------
export type DbProjectListItem = {
  id: string; title: string; slug: string; description: string;
  location: string; year: string; category: string; image_url: string | null;
  position: number | null;
};

export function useProjects() {
  return useQuery({
    queryKey: ["projects", "list"],
    queryFn: async (): Promise<DbProjectListItem[]> => {
      const { data, error } = await supabase
        .from("projects")
        .select("id,title,slug,description,location,year,category,image_url,position")
        .order("position", { ascending: true })
        .order("created_at", { ascending: false })
        .range(0, PAGE_SIZE - 1);
      if (error) throw error;
      return (data as DbProjectListItem[]) || [];
    },
  });
}

export function useProject(slug: string | undefined) {
  return useQuery({
    queryKey: ["projects", "detail", slug],
    enabled: !!slug,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("projects")
        .select("title,slug,description,long_description,location,year,status,category,size,image_url,gallery,credits")
        .eq("slug", slug!)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

// ---------- Awards ----------
export type DbAwardListItem = {
  id: string; title: string; slug: string; organization: string;
  year: string; description: string; image_url: string | null;
  position: number | null;
};

export function useAwards() {
  return useQuery({
    queryKey: ["awards", "list"],
    queryFn: async (): Promise<DbAwardListItem[]> => {
      const { data, error } = await supabase
        .from("awards")
        .select("id,title,slug,organization,year,description,image_url,position")
        .order("position", { ascending: true })
        .order("created_at", { ascending: false })
        .range(0, PAGE_SIZE - 1);
      if (error) throw error;
      return (data as DbAwardListItem[]) || [];
    },
  });
}

export function useAward(slug: string | undefined) {
  return useQuery({
    queryKey: ["awards", "detail", slug],
    enabled: !!slug,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("awards")
        .select("title,slug,organization,year,description,image_url,gallery")
        .eq("slug", slug!)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

// ---------- Photography ----------
export type DbPhotoListItem = {
  id: string; title: string; slug: string; location: string;
  year: string; image_url: string | null;
};

export function usePhotos() {
  return useQuery({
    queryKey: ["photography", "list"],
    queryFn: async (): Promise<DbPhotoListItem[]> => {
      const { data, error } = await supabase
        .from("photography")
        .select("id,title,slug,location,year,image_url")
        .order("position", { ascending: true })
        .order("created_at", { ascending: false })
        .range(0, PAGE_SIZE - 1);
      if (error) throw error;
      return (data as DbPhotoListItem[]) || [];
    },
  });
}

export function usePhoto(slug: string | undefined) {
  return useQuery({
    queryKey: ["photography", "detail", slug],
    enabled: !!slug,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("photography")
        .select("title,slug,location,year,camera,description,image_url,gallery")
        .eq("slug", slug!)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

// ---------- About ----------
export function useAboutContent() {
  return useQuery({
    queryKey: ["about", "all"],
    queryFn: async () => {
      const [blocksRes, metaRes] = await Promise.all([
        supabase
          .from("about_blocks")
          .select("id,kind,content,link,font_family,font_size,font_weight,text_color,margin_bottom,line_height,letter_spacing,text_align,uppercase,underline,italic,position")
          .order("position", { ascending: true }),
        supabase
          .from("about_section")
          .select("image_url,image_alt,image_grayscale")
          .limit(1)
          .maybeSingle(),
      ]);
      if (blocksRes.error) throw blocksRes.error;
      if (metaRes.error) throw metaRes.error;
      return {
        blocks: blocksRes.data || [],
        meta: metaRes.data || null,
      };
    },
  });
}

// ---------- Videos ----------
export type DbVideo = {
  id: string;
  title: string;
  description: string | null;
  youtube_id: string;
  youtube_url: string;
  thumbnail_url: string | null;
  position: number;
  featured: boolean;
};

export function useVideos(limit?: number) {
  return useQuery({
    queryKey: ["videos", "list", limit ?? "all"],
    queryFn: async (): Promise<DbVideo[]> => {
      let q = supabase
        .from("videos")
        .select("id,title,description,youtube_id,youtube_url,thumbnail_url,position,featured")
        .order("position", { ascending: true })
        .order("created_at", { ascending: false });
      if (limit) q = q.limit(limit);
      const { data, error } = await q;
      if (error) throw error;
      return (data as DbVideo[]) || [];
    },
  });
}

