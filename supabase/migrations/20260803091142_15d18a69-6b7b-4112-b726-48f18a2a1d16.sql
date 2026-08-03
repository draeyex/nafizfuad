-- 1. Permission storage
CREATE TABLE public.user_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  permission text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, permission),
  CONSTRAINT user_permissions_valid CHECK (permission IN (
    'all','analytics','appearance','pages','navigation','messages','about',
    'projects','awards','photography','videos','users','settings'
  ))
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_permissions TO authenticated;
GRANT ALL ON public.user_permissions TO service_role;

ALTER TABLE public.user_permissions ENABLE ROW LEVEL SECURITY;

-- 2. Permission check helper (security definer, avoids RLS recursion)
CREATE OR REPLACE FUNCTION public.has_permission(_user_id uuid, _perm text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_role(_user_id, 'admin'::app_role)
     AND EXISTS (
       SELECT 1 FROM public.user_permissions
       WHERE user_id = _user_id AND permission IN ('all', _perm)
     )
$$;

GRANT EXECUTE ON FUNCTION public.has_permission(uuid, text) TO anon, authenticated;

CREATE POLICY "Users can read their own permissions"
  ON public.user_permissions FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_permission(auth.uid(), 'users'));

CREATE POLICY "User managers can insert permissions"
  ON public.user_permissions FOR INSERT TO authenticated
  WITH CHECK (public.has_permission(auth.uid(), 'users'));

CREATE POLICY "User managers can delete permissions"
  ON public.user_permissions FOR DELETE TO authenticated
  USING (public.has_permission(auth.uid(), 'users'));

-- 3. Seed: every current admin keeps full access
INSERT INTO public.user_permissions (user_id, permission)
SELECT user_id, 'all' FROM public.user_roles WHERE role = 'admin'
ON CONFLICT (user_id, permission) DO NOTHING;

-- 4. Scope existing admin write policies to the matching area permission
DROP POLICY IF EXISTS "Admins can insert projects" ON public.projects;
DROP POLICY IF EXISTS "Admins can update projects" ON public.projects;
DROP POLICY IF EXISTS "Admins can delete projects" ON public.projects;
CREATE POLICY "Project managers can insert projects" ON public.projects FOR INSERT TO authenticated WITH CHECK (public.has_permission(auth.uid(), 'projects'));
CREATE POLICY "Project managers can update projects" ON public.projects FOR UPDATE TO authenticated USING (public.has_permission(auth.uid(), 'projects')) WITH CHECK (public.has_permission(auth.uid(), 'projects'));
CREATE POLICY "Project managers can delete projects" ON public.projects FOR DELETE TO authenticated USING (public.has_permission(auth.uid(), 'projects'));

DROP POLICY IF EXISTS "Admins can insert awards" ON public.awards;
DROP POLICY IF EXISTS "Admins can update awards" ON public.awards;
DROP POLICY IF EXISTS "Admins can delete awards" ON public.awards;
CREATE POLICY "Award managers can insert awards" ON public.awards FOR INSERT TO authenticated WITH CHECK (public.has_permission(auth.uid(), 'awards'));
CREATE POLICY "Award managers can update awards" ON public.awards FOR UPDATE TO authenticated USING (public.has_permission(auth.uid(), 'awards')) WITH CHECK (public.has_permission(auth.uid(), 'awards'));
CREATE POLICY "Award managers can delete awards" ON public.awards FOR DELETE TO authenticated USING (public.has_permission(auth.uid(), 'awards'));

DROP POLICY IF EXISTS "Admins can insert photography" ON public.photography;
DROP POLICY IF EXISTS "Admins can update photography" ON public.photography;
DROP POLICY IF EXISTS "Admins can delete photography" ON public.photography;
CREATE POLICY "Photo managers can insert photography" ON public.photography FOR INSERT TO authenticated WITH CHECK (public.has_permission(auth.uid(), 'photography'));
CREATE POLICY "Photo managers can update photography" ON public.photography FOR UPDATE TO authenticated USING (public.has_permission(auth.uid(), 'photography')) WITH CHECK (public.has_permission(auth.uid(), 'photography'));
CREATE POLICY "Photo managers can delete photography" ON public.photography FOR DELETE TO authenticated USING (public.has_permission(auth.uid(), 'photography'));

DROP POLICY IF EXISTS "Admins manage videos" ON public.videos;
CREATE POLICY "Video managers manage videos" ON public.videos FOR ALL TO authenticated USING (public.has_permission(auth.uid(), 'videos')) WITH CHECK (public.has_permission(auth.uid(), 'videos'));

DROP POLICY IF EXISTS "Admins can insert pages" ON public.pages;
DROP POLICY IF EXISTS "Admins can update pages" ON public.pages;
DROP POLICY IF EXISTS "Admins can delete non-system pages" ON public.pages;
CREATE POLICY "Page managers can insert pages" ON public.pages FOR INSERT TO authenticated WITH CHECK (public.has_permission(auth.uid(), 'pages'));
CREATE POLICY "Page managers can update pages" ON public.pages FOR UPDATE TO authenticated USING (public.has_permission(auth.uid(), 'pages')) WITH CHECK (public.has_permission(auth.uid(), 'pages'));
CREATE POLICY "Page managers can delete non-system pages" ON public.pages FOR DELETE TO authenticated USING (public.has_permission(auth.uid(), 'pages') AND system = false);

DROP POLICY IF EXISTS "Admins can insert sections" ON public.page_sections;
DROP POLICY IF EXISTS "Admins can update sections" ON public.page_sections;
DROP POLICY IF EXISTS "Admins can delete sections" ON public.page_sections;
CREATE POLICY "Page managers can insert sections" ON public.page_sections FOR INSERT TO authenticated WITH CHECK (public.has_permission(auth.uid(), 'pages'));
CREATE POLICY "Page managers can update sections" ON public.page_sections FOR UPDATE TO authenticated USING (public.has_permission(auth.uid(), 'pages')) WITH CHECK (public.has_permission(auth.uid(), 'pages'));
CREATE POLICY "Page managers can delete sections" ON public.page_sections FOR DELETE TO authenticated USING (public.has_permission(auth.uid(), 'pages'));

DROP POLICY IF EXISTS "Admins can insert nav links" ON public.nav_links;
DROP POLICY IF EXISTS "Admins can update nav links" ON public.nav_links;
DROP POLICY IF EXISTS "Admins can delete nav links" ON public.nav_links;
CREATE POLICY "Nav managers can insert nav links" ON public.nav_links FOR INSERT TO authenticated WITH CHECK (public.has_permission(auth.uid(), 'navigation'));
CREATE POLICY "Nav managers can update nav links" ON public.nav_links FOR UPDATE TO authenticated USING (public.has_permission(auth.uid(), 'navigation')) WITH CHECK (public.has_permission(auth.uid(), 'navigation'));
CREATE POLICY "Nav managers can delete nav links" ON public.nav_links FOR DELETE TO authenticated USING (public.has_permission(auth.uid(), 'navigation'));

DROP POLICY IF EXISTS "Admins can insert about_blocks" ON public.about_blocks;
DROP POLICY IF EXISTS "Admins can update about_blocks" ON public.about_blocks;
DROP POLICY IF EXISTS "Admins can delete about_blocks" ON public.about_blocks;
CREATE POLICY "About managers can insert about_blocks" ON public.about_blocks FOR INSERT TO authenticated WITH CHECK (public.has_permission(auth.uid(), 'about'));
CREATE POLICY "About managers can update about_blocks" ON public.about_blocks FOR UPDATE TO authenticated USING (public.has_permission(auth.uid(), 'about')) WITH CHECK (public.has_permission(auth.uid(), 'about'));
CREATE POLICY "About managers can delete about_blocks" ON public.about_blocks FOR DELETE TO authenticated USING (public.has_permission(auth.uid(), 'about'));

DROP POLICY IF EXISTS "Admins can insert about_section" ON public.about_section;
DROP POLICY IF EXISTS "Admins can update about_section" ON public.about_section;
DROP POLICY IF EXISTS "Admins can delete about_section" ON public.about_section;
CREATE POLICY "About managers can insert about_section" ON public.about_section FOR INSERT TO authenticated WITH CHECK (public.has_permission(auth.uid(), 'about'));
CREATE POLICY "About managers can update about_section" ON public.about_section FOR UPDATE TO authenticated USING (public.has_permission(auth.uid(), 'about')) WITH CHECK (public.has_permission(auth.uid(), 'about'));
CREATE POLICY "About managers can delete about_section" ON public.about_section FOR DELETE TO authenticated USING (public.has_permission(auth.uid(), 'about'));

DROP POLICY IF EXISTS "Admins can insert categories" ON public.categories;
DROP POLICY IF EXISTS "Admins can update categories" ON public.categories;
DROP POLICY IF EXISTS "Admins can delete categories" ON public.categories;
CREATE POLICY "Project managers can insert categories" ON public.categories FOR INSERT TO authenticated WITH CHECK (public.has_permission(auth.uid(), 'projects'));
CREATE POLICY "Project managers can update categories" ON public.categories FOR UPDATE TO authenticated USING (public.has_permission(auth.uid(), 'projects')) WITH CHECK (public.has_permission(auth.uid(), 'projects'));
CREATE POLICY "Project managers can delete categories" ON public.categories FOR DELETE TO authenticated USING (public.has_permission(auth.uid(), 'projects'));

DROP POLICY IF EXISTS "site_settings admin write" ON public.site_settings;
CREATE POLICY "Appearance managers write site_settings" ON public.site_settings FOR ALL TO authenticated
  USING (public.has_permission(auth.uid(), 'appearance') OR public.has_permission(auth.uid(), 'navigation') OR public.has_permission(auth.uid(), 'settings'))
  WITH CHECK (public.has_permission(auth.uid(), 'appearance') OR public.has_permission(auth.uid(), 'navigation') OR public.has_permission(auth.uid(), 'settings'));

DROP POLICY IF EXISTS "Admins can read contact messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Admins can delete contact messages" ON public.contact_messages;
CREATE POLICY "Message managers can read contact messages" ON public.contact_messages FOR SELECT TO authenticated USING (public.has_permission(auth.uid(), 'messages'));
CREATE POLICY "Message managers can delete contact messages" ON public.contact_messages FOR DELETE TO authenticated USING (public.has_permission(auth.uid(), 'messages'));

DROP POLICY IF EXISTS "Admins can view page views" ON public.page_views;
CREATE POLICY "Analytics viewers can view page views" ON public.page_views FOR SELECT TO authenticated USING (public.has_permission(auth.uid(), 'analytics'));

DROP POLICY IF EXISTS "Only admins can insert user roles" ON public.user_roles;
DROP POLICY IF EXISTS "Only admins can update user roles" ON public.user_roles;
DROP POLICY IF EXISTS "Only admins can delete user roles" ON public.user_roles;
CREATE POLICY "User managers can insert user roles" ON public.user_roles FOR INSERT TO authenticated WITH CHECK (public.has_permission(auth.uid(), 'users'));
CREATE POLICY "User managers can update user roles" ON public.user_roles FOR UPDATE TO authenticated USING (public.has_permission(auth.uid(), 'users')) WITH CHECK (public.has_permission(auth.uid(), 'users'));
CREATE POLICY "User managers can delete user roles" ON public.user_roles FOR DELETE TO authenticated USING (public.has_permission(auth.uid(), 'users'));