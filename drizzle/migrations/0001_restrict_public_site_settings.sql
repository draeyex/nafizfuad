DROP POLICY IF EXISTS "site_settings public read" ON public.site_settings;

CREATE POLICY "Public can read website settings"
  ON public.site_settings
  FOR SELECT
  TO anon, authenticated
  USING (key IN ('theme', 'navbar', 'smooth_scroll', 'custom_cursor'));