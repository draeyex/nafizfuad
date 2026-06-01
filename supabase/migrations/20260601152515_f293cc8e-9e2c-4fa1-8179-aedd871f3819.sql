
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS image_public_id text;
ALTER TABLE public.awards ADD COLUMN IF NOT EXISTS image_public_id text;
ALTER TABLE public.photography ADD COLUMN IF NOT EXISTS image_public_id text;
ALTER TABLE public.about_section ADD COLUMN IF NOT EXISTS image_public_id text;
