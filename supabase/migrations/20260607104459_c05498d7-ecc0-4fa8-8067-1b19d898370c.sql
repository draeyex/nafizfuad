
-- 1) nav_links table for editable top navigation
CREATE TABLE IF NOT EXISTS public.nav_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  label TEXT NOT NULL,
  href TEXT NOT NULL,
  position INTEGER NOT NULL DEFAULT 0,
  visible BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.nav_links TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.nav_links TO authenticated;
GRANT ALL ON public.nav_links TO service_role;

ALTER TABLE public.nav_links ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read nav links"
  ON public.nav_links FOR SELECT
  USING (true);

CREATE POLICY "Admins can insert nav links"
  ON public.nav_links FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update nav links"
  ON public.nav_links FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete nav links"
  ON public.nav_links FOR DELETE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER set_nav_links_updated_at
  BEFORE UPDATE ON public.nav_links
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Seed default nav links (idempotent)
INSERT INTO public.nav_links (label, href, position, visible) VALUES
  ('About', '/about', 0, true),
  ('Services', '/services', 1, true),
  ('Portfolio', '/projects', 2, true),
  ('Recognition', '/awards', 3, true),
  ('Films & Walkthroughs', '/films-and-walkthroughs', 4, true),
  ('Videos', '/videos', 5, true),
  ('Photography', '/photography', 6, true),
  ('Contact', '/contact', 7, true)
ON CONFLICT DO NOTHING;

-- 2) Seed new system pages: services + films-and-walkthroughs
INSERT INTO public.pages (slug, title, seo_description, published, system, position)
VALUES
  ('services', 'Services', 'Architectural services offered.', true, true, 5),
  ('films-and-walkthroughs', 'Films & Walkthroughs', 'Architectural films and walkthroughs.', true, true, 6)
ON CONFLICT (slug) DO NOTHING;

-- Seed one section per new page if absent
DO $$
DECLARE
  v_services_id uuid;
  v_films_id uuid;
BEGIN
  SELECT id INTO v_services_id FROM public.pages WHERE slug = 'services';
  SELECT id INTO v_films_id FROM public.pages WHERE slug = 'films-and-walkthroughs';

  IF NOT EXISTS (SELECT 1 FROM public.page_sections WHERE page_id = v_services_id) THEN
    INSERT INTO public.page_sections (page_id, section_type, position, visible, data)
    VALUES (v_services_id, 'services', 0, true, '{}'::jsonb);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.page_sections WHERE page_id = v_films_id) THEN
    INSERT INTO public.page_sections (page_id, section_type, position, visible, data)
    VALUES (v_films_id, 'videos_grid', 0, true,
      '{"heading":"Films & Walkthroughs","intro":"Architectural films and walkthroughs.","show_view_all":false}'::jsonb);
  END IF;
END $$;

-- 3) Reset home page sections to a single projects_slideshow section
DO $$
DECLARE
  v_home_id uuid;
BEGIN
  SELECT id INTO v_home_id FROM public.pages WHERE slug = 'home';
  IF v_home_id IS NOT NULL THEN
    DELETE FROM public.page_sections WHERE page_id = v_home_id;
    INSERT INTO public.page_sections (page_id, section_type, position, visible, data)
    VALUES (v_home_id, 'projects_slideshow', 0, true,
      jsonb_build_object(
        'mode','slideshow',
        'height','100vh',
        'autoplay',true,
        'interval_ms',5000,
        'transition','fade',
        'show_title',true,
        'show_arrows',true,
        'show_dots',true,
        'object_fit','cover',
        'overlay_opacity',0.3,
        'video_url','',
        'video_poster','',
        'video_autoplay',true,
        'video_loop',true,
        'video_muted',true
      ));
  END IF;
END $$;
