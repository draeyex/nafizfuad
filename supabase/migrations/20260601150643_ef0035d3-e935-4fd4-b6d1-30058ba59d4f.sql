
-- Restrict storage.objects SELECT (used for listing) to admins for each public bucket.
-- Public bucket file access via direct/CDN URL bypasses RLS, so site image rendering is unaffected.

DROP POLICY IF EXISTS "Anyone can view project images" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view award images" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view photo images" ON storage.objects;
DROP POLICY IF EXISTS "Public can read about images" ON storage.objects;

CREATE POLICY "Admins can list project images"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'project-images' AND has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can list award images"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'award-images' AND has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can list photo images"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'photo-images' AND has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can list about images"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'about-images' AND has_role(auth.uid(), 'admin'::app_role));
