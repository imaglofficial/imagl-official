ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS bio text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS avatar_url text;

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_bio_length_check,
  ADD CONSTRAINT profiles_bio_length_check CHECK (char_length(bio) <= 300),
  DROP CONSTRAINT IF EXISTS profiles_avatar_url_length_check,
  ADD CONSTRAINT profiles_avatar_url_length_check CHECK (avatar_url IS NULL OR char_length(avatar_url) <= 2048);

DROP POLICY IF EXISTS "Admins read reports" ON public.reports;
CREATE POLICY "Admins read reports"
  ON public.reports FOR SELECT TO authenticated
  USING (public.is_imagl_admin());

DROP POLICY IF EXISTS "Admins update story status" ON public.stories;
CREATE POLICY "Admins update story status"
  ON public.stories FOR UPDATE TO authenticated
  USING (public.is_imagl_admin())
  WITH CHECK (public.is_imagl_admin());

DROP POLICY IF EXISTS stories_public_read ON public.stories;
CREATE POLICY stories_public_read
  ON public.stories FOR SELECT TO anon, authenticated
  USING (
    (status = 'approved' AND allow_publication = true)
    OR user_id = (SELECT auth.uid())
    OR public.is_imagl_admin()
  );

DROP POLICY IF EXISTS community_media_public_read ON storage.objects;

REVOKE ALL PRIVILEGES ON TABLE
  public.comments, public.community_stories, public.follows, public.post_likes,
  public.posts, public.profiles, public.reports, public.stories
FROM anon, authenticated;

GRANT SELECT ON TABLE public.comments, public.community_stories, public.follows, public.post_likes, public.posts TO anon;
GRANT SELECT (id, display_name, created_at, bio, avatar_url) ON TABLE public.profiles TO anon;
GRANT SELECT (id, title, body, category, display_name, is_anonymous, created_at, status, allow_publication) ON TABLE public.stories TO anon;
GRANT INSERT (user_id, name, contact_email, title, body, youtube_permission, status, category, display_name, is_anonymous, allow_publication, voice_path) ON TABLE public.stories TO anon;

GRANT SELECT, DELETE ON TABLE public.comments, public.community_stories, public.follows, public.post_likes, public.posts TO authenticated;
GRANT INSERT (post_id, user_id, content) ON TABLE public.comments TO authenticated;
GRANT INSERT (user_id, image_url, caption) ON TABLE public.community_stories TO authenticated;
GRANT INSERT (follower_id, following_id) ON TABLE public.follows TO authenticated;
GRANT INSERT (post_id, user_id) ON TABLE public.post_likes TO authenticated;
GRANT INSERT (user_id, content, image_url) ON TABLE public.posts TO authenticated;

GRANT SELECT ON TABLE public.profiles TO authenticated;
GRANT UPDATE (display_name, bio, avatar_url) ON TABLE public.profiles TO authenticated;

GRANT SELECT ON TABLE public.reports TO authenticated;
GRANT INSERT (reporter_id, post_id, reason) ON TABLE public.reports TO authenticated;

GRANT SELECT ON TABLE public.stories TO authenticated;
GRANT INSERT (user_id, name, contact_email, title, body, youtube_permission, status, category, display_name, is_anonymous, allow_publication, voice_path) ON TABLE public.stories TO authenticated;
GRANT UPDATE (status) ON TABLE public.stories TO authenticated;