
-- Reseed home page with full main-page sections
DELETE FROM public.page_sections WHERE page_id = (SELECT id FROM public.pages WHERE slug='home');

INSERT INTO public.page_sections (page_id, section_type, position, visible, data)
SELECT id, 'projects_slideshow', 0, true, '{"mode":"slideshow","height":"100vh","autoplay":true,"interval_ms":5000,"transition":"fade","show_title":true,"show_arrows":true,"show_dots":true,"object_fit":"cover","overlay_opacity":0.3,"video_url":"","video_poster":"","video_autoplay":true,"video_loop":true,"video_muted":true}'::jsonb FROM public.pages WHERE slug='home'
UNION ALL SELECT id, 'about_split', 1, true, '{}'::jsonb FROM public.pages WHERE slug='home'
UNION ALL SELECT id, 'projects_grid', 2, true, '{}'::jsonb FROM public.pages WHERE slug='home'
UNION ALL SELECT id, 'awards_grid', 3, true, '{}'::jsonb FROM public.pages WHERE slug='home'
UNION ALL SELECT id, 'services', 4, true, '{}'::jsonb FROM public.pages WHERE slug='home'
UNION ALL SELECT id, 'videos_grid', 5, true, '{"heading":"Films & Walkthroughs","intro":"Selected video works","limit":6,"show_view_all":true}'::jsonb FROM public.pages WHERE slug='home'
UNION ALL SELECT id, 'contact_form', 6, true, '{}'::jsonb FROM public.pages WHERE slug='home';

-- Point nav links back at the single-page anchors
UPDATE public.nav_links SET href='/home#about' WHERE href='/about';
UPDATE public.nav_links SET href='/home#projects' WHERE href='/projects';
UPDATE public.nav_links SET href='/home#awards' WHERE href='/awards';
UPDATE public.nav_links SET href='/home#services' WHERE href='/services';
UPDATE public.nav_links SET href='/home#videos' WHERE href='/films-and-walkthroughs';
UPDATE public.nav_links SET href='/home#contact' WHERE href='/contact';
