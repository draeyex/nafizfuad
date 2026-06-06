DROP POLICY IF EXISTS "Anyone can insert page views" ON public.page_views;

CREATE POLICY "Anyone can insert page views"
ON public.page_views
FOR INSERT
WITH CHECK (
  path IS NOT NULL
  AND length(path) BETWEEN 1 AND 2048
  AND (referrer IS NULL OR length(referrer) <= 2048)
  AND (user_agent IS NULL OR length(user_agent) <= 1024)
  AND (device IS NULL OR length(device) <= 64)
  AND (country IS NULL OR length(country) <= 8)
  AND (session_id IS NULL OR length(session_id) <= 128)
);