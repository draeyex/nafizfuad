
-- pages
CREATE TABLE public.pages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  seo_description text,
  published boolean NOT NULL DEFAULT true,
  system boolean NOT NULL DEFAULT false,
  position int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.pages TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.pages TO authenticated;
GRANT ALL ON public.pages TO service_role;

ALTER TABLE public.pages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read published pages" ON public.pages
  FOR SELECT TO anon, authenticated
  USING (published = true OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can insert pages" ON public.pages
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update pages" ON public.pages
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete non-system pages" ON public.pages
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin') AND system = false);

CREATE TRIGGER pages_set_updated_at
  BEFORE UPDATE ON public.pages
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- page_sections
CREATE TABLE public.page_sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  page_id uuid NOT NULL REFERENCES public.pages(id) ON DELETE CASCADE,
  section_type text NOT NULL,
  position int NOT NULL DEFAULT 0,
  visible boolean NOT NULL DEFAULT true,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX page_sections_page_id_idx ON public.page_sections(page_id, position);

GRANT SELECT ON public.page_sections TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.page_sections TO authenticated;
GRANT ALL ON public.page_sections TO service_role;

ALTER TABLE public.page_sections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read sections of published pages" ON public.page_sections
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.pages p
      WHERE p.id = page_sections.page_id
        AND (p.published = true OR public.has_role(auth.uid(), 'admin'))
    )
  );

CREATE POLICY "Admins can insert sections" ON public.page_sections
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update sections" ON public.page_sections
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete sections" ON public.page_sections
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER page_sections_set_updated_at
  BEFORE UPDATE ON public.page_sections
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- safeguard: block deletion of system pages even by admins
CREATE OR REPLACE FUNCTION public.protect_system_pages()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF OLD.system = true THEN
    RAISE EXCEPTION 'System pages cannot be deleted';
  END IF;
  RETURN OLD;
END;
$$;

CREATE TRIGGER pages_protect_system_delete
  BEFORE DELETE ON public.pages
  FOR EACH ROW EXECUTE FUNCTION public.protect_system_pages();

-- seed system pages
INSERT INTO public.pages (slug, title, seo_description, published, system, position) VALUES
  ('home',    'Home',    'Architectural portfolio of MD. Nafiz Fuad — selected works, awards, photography.', true, true, 0),
  ('about',   'About',   'About MD. Nafiz Fuad — architect based in Dhaka, Bangladesh.',                    true, true, 1),
  ('contact', 'Contact', 'Get in touch with MD. Nafiz Fuad for architectural projects.',                     true, true, 2),
  ('videos',  'Videos',  'Video works and walkthroughs by MD. Nafiz Fuad.',                                  true, true, 3);

-- seed home page sections (mirror current Index.tsx)
WITH p AS (SELECT id FROM public.pages WHERE slug = 'home')
INSERT INTO public.page_sections (page_id, section_type, position, visible, data)
SELECT p.id, t.section_type, t.position, true, t.data::jsonb FROM p, (VALUES
  ('hero',          0, '{}'),
  ('about_split',   1, '{}'),
  ('services',      2, '{}'),
  ('projects_grid', 3, '{}'),
  ('awards_grid',   4, '{}'),
  ('videos_grid',   5, '{"heading":"Films & Walkthroughs","intro":"Selected video works","limit":6}'),
  ('contact_form',  6, '{}')
) AS t(section_type, position, data);

-- seed about page
WITH p AS (SELECT id FROM public.pages WHERE slug = 'about')
INSERT INTO public.page_sections (page_id, section_type, position, visible, data)
SELECT p.id, 'about_split', 0, true, '{}'::jsonb FROM p;

-- seed contact page
WITH p AS (SELECT id FROM public.pages WHERE slug = 'contact')
INSERT INTO public.page_sections (page_id, section_type, position, visible, data)
SELECT p.id, 'contact_form', 0, true, '{}'::jsonb FROM p;

-- seed videos page
WITH p AS (SELECT id FROM public.pages WHERE slug = 'videos')
INSERT INTO public.page_sections (page_id, section_type, position, visible, data)
SELECT p.id, t.section_type, t.position, true, t.data::jsonb FROM p, (VALUES
  ('rich_text',   0, '{"heading":"Videos","body":"Films, walkthroughs, and motion studies.","align":"left"}'),
  ('videos_grid', 1, '{"limit":100}')
) AS t(section_type, position, data);
