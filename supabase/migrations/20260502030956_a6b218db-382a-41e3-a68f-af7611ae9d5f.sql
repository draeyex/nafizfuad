-- About section single-row config (image, etc.)
CREATE TABLE IF NOT EXISTS public.about_section (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  image_url text NOT NULL DEFAULT '',
  image_alt text NOT NULL DEFAULT 'Portrait',
  image_grayscale boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.about_section ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read about_section"
  ON public.about_section FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Admins can insert about_section"
  ON public.about_section FOR INSERT
  TO authenticated
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update about_section"
  ON public.about_section FOR UPDATE
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete about_section"
  ON public.about_section FOR DELETE
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

-- About text/button blocks with full style controls
CREATE TABLE IF NOT EXISTS public.about_blocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  position integer NOT NULL DEFAULT 0,
  kind text NOT NULL DEFAULT 'paragraph', -- 'paragraph' | 'heading' | 'button' | 'spacer'
  content text NOT NULL DEFAULT '',
  link text NOT NULL DEFAULT '',          -- for button
  font_family text NOT NULL DEFAULT 'sans', -- 'sans' | 'display' | 'serif' | 'mono'
  font_size text NOT NULL DEFAULT 'text-sm',
  font_weight text NOT NULL DEFAULT 'font-normal',
  text_color text NOT NULL DEFAULT 'text-muted-foreground',
  text_align text NOT NULL DEFAULT 'text-left',
  italic boolean NOT NULL DEFAULT false,
  underline boolean NOT NULL DEFAULT false,
  uppercase boolean NOT NULL DEFAULT false,
  letter_spacing text NOT NULL DEFAULT 'tracking-normal',
  line_height text NOT NULL DEFAULT 'leading-relaxed',
  margin_bottom text NOT NULL DEFAULT 'mb-4',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.about_blocks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read about_blocks"
  ON public.about_blocks FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Admins can insert about_blocks"
  ON public.about_blocks FOR INSERT
  TO authenticated
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update about_blocks"
  ON public.about_blocks FOR UPDATE
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete about_blocks"
  ON public.about_blocks FOR DELETE
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Public storage bucket for About image
INSERT INTO storage.buckets (id, name, public)
VALUES ('about-images', 'about-images', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public can read about images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'about-images');

CREATE POLICY "Admins can upload about images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'about-images' AND has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update about images"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'about-images' AND has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete about images"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'about-images' AND has_role(auth.uid(), 'admin'::app_role));

-- Seed default content so the page renders before any admin edit
INSERT INTO public.about_section (image_url, image_alt, image_grayscale)
SELECT '', 'Portrait of MD. Nafiz Fuad, architect based in Dhaka, Bangladesh', true
WHERE NOT EXISTS (SELECT 1 FROM public.about_section);

INSERT INTO public.about_blocks (position, kind, content, font_family, font_size, font_weight, text_color, text_align, line_height, margin_bottom)
SELECT * FROM (VALUES
  (10, 'paragraph', 'Hi, I am', 'sans', 'text-sm', 'font-normal', 'text-muted-foreground', 'text-left', 'leading-normal', 'mb-1'),
  (20, 'heading',   'NAFIZ FUAD', 'display', 'text-4xl', 'font-bold', 'text-foreground', 'text-left', 'leading-tight', 'mb-1'),
  (30, 'paragraph', 'IDEB: 71732', 'sans', 'text-sm', 'font-normal', 'text-muted-foreground', 'text-left', 'leading-normal', 'mb-6'),
  (40, 'paragraph', 'My journey in architecture is defined by a commitment to creating spaces that don''t just exist but resonate. I believe in the power of humble materials and thoughtful craftsmanship to tell stories of light, shadow, and human connection.', 'sans', 'text-sm', 'font-normal', 'text-muted-foreground', 'text-left', 'leading-relaxed', 'mb-4'),
  (50, 'paragraph', 'With a background working alongside visionary teams at Chinta Sthapatya and Dream House Builders, I''ve honed a hands-on approach that bridges the gap between digital precision and on-site implementation. My work is a continuous exploration of how Bengali cultural heritage can be distilled into minimal, contemporary forms.', 'sans', 'text-sm', 'font-normal', 'text-muted-foreground', 'text-left', 'leading-relaxed', 'mb-8')
) AS v(position, kind, content, font_family, font_size, font_weight, text_color, text_align, line_height, margin_bottom)
WHERE NOT EXISTS (SELECT 1 FROM public.about_blocks);

INSERT INTO public.about_blocks (position, kind, content, link, font_family, font_size, font_weight, text_color, margin_bottom)
SELECT * FROM (VALUES
  (60, 'button', 'Projects', '/projects', 'sans', 'text-sm', 'font-normal', 'text-foreground', 'mb-0'),
  (70, 'button', 'Photography', '/photography', 'sans', 'text-sm', 'font-normal', 'text-foreground', 'mb-0')
) AS v(position, kind, content, link, font_family, font_size, font_weight, text_color, margin_bottom)
WHERE NOT EXISTS (SELECT 1 FROM public.about_blocks WHERE kind = 'button');