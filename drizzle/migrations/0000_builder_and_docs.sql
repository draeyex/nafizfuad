-- Draft copies of page sections used by the Website Builder
CREATE TABLE public.page_section_drafts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  page_id uuid NOT NULL REFERENCES public.pages(id) ON DELETE CASCADE,
  live_section_id uuid,
  section_type text NOT NULL,
  position integer NOT NULL DEFAULT 0,
  visible boolean NOT NULL DEFAULT true,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.page_section_drafts TO authenticated;
GRANT ALL ON public.page_section_drafts TO service_role;
ALTER TABLE public.page_section_drafts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins read drafts" ON public.page_section_drafts FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins insert drafts" ON public.page_section_drafts FOR INSERT TO authenticated WITH CHECK (public.has_permission(auth.uid(), 'builder'));
CREATE POLICY "admins update drafts" ON public.page_section_drafts FOR UPDATE TO authenticated USING (public.has_permission(auth.uid(), 'builder'));
CREATE POLICY "admins delete drafts" ON public.page_section_drafts FOR DELETE TO authenticated USING (public.has_permission(auth.uid(), 'builder'));
CREATE TRIGGER page_section_drafts_set_updated_at BEFORE UPDATE ON public.page_section_drafts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE INDEX page_section_drafts_page_idx ON public.page_section_drafts(page_id, position);

-- Published version snapshots
CREATE TABLE public.page_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  page_id uuid NOT NULL REFERENCES public.pages(id) ON DELETE CASCADE,
  label text NOT NULL DEFAULT '',
  snapshot jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.page_versions TO authenticated;
GRANT ALL ON public.page_versions TO service_role;
ALTER TABLE public.page_versions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins read versions" ON public.page_versions FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins insert versions" ON public.page_versions FOR INSERT TO authenticated WITH CHECK (public.has_permission(auth.uid(), 'builder'));
CREATE POLICY "admins delete versions" ON public.page_versions FOR DELETE TO authenticated USING (public.has_permission(auth.uid(), 'builder'));
CREATE INDEX page_versions_page_idx ON public.page_versions(page_id, created_at DESC);

-- Reusable builder components
CREATE TABLE public.builder_components (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  node jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.builder_components TO authenticated;
GRANT ALL ON public.builder_components TO service_role;
ALTER TABLE public.builder_components ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins read components" ON public.builder_components FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins insert components" ON public.builder_components FOR INSERT TO authenticated WITH CHECK (public.has_permission(auth.uid(), 'builder'));
CREATE POLICY "admins update components" ON public.builder_components FOR UPDATE TO authenticated USING (public.has_permission(auth.uid(), 'builder'));
CREATE POLICY "admins delete components" ON public.builder_components FOR DELETE TO authenticated USING (public.has_permission(auth.uid(), 'builder'));
CREATE TRIGGER builder_components_set_updated_at BEFORE UPDATE ON public.builder_components FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Documentation / user manual
CREATE TABLE public.doc_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text NOT NULL UNIQUE,
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.doc_categories TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.doc_categories TO authenticated;
GRANT ALL ON public.doc_categories TO service_role;
ALTER TABLE public.doc_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "docs categories public read" ON public.doc_categories FOR SELECT USING (true);
CREATE POLICY "docs categories insert" ON public.doc_categories FOR INSERT TO authenticated WITH CHECK (public.has_permission(auth.uid(), 'docs'));
CREATE POLICY "docs categories update" ON public.doc_categories FOR UPDATE TO authenticated USING (public.has_permission(auth.uid(), 'docs'));
CREATE POLICY "docs categories delete" ON public.doc_categories FOR DELETE TO authenticated USING (public.has_permission(auth.uid(), 'docs'));

CREATE TABLE public.doc_pages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid REFERENCES public.doc_categories(id) ON DELETE CASCADE,
  title text NOT NULL,
  slug text NOT NULL,
  content text NOT NULL DEFAULT '',
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.doc_pages TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.doc_pages TO authenticated;
GRANT ALL ON public.doc_pages TO service_role;
ALTER TABLE public.doc_pages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "docs pages public read" ON public.doc_pages FOR SELECT USING (true);
CREATE POLICY "docs pages insert" ON public.doc_pages FOR INSERT TO authenticated WITH CHECK (public.has_permission(auth.uid(), 'docs'));
CREATE POLICY "docs pages update" ON public.doc_pages FOR UPDATE TO authenticated USING (public.has_permission(auth.uid(), 'docs'));
CREATE POLICY "docs pages delete" ON public.doc_pages FOR DELETE TO authenticated USING (public.has_permission(auth.uid(), 'docs'));
CREATE TRIGGER doc_pages_set_updated_at BEFORE UPDATE ON public.doc_pages FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE INDEX doc_pages_category_idx ON public.doc_pages(category_id, position);