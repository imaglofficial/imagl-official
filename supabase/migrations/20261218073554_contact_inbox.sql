-- Private contact inbox for the IMAGL Mitra guided assistant.
-- Visitors may submit a message; only authenticated admins may read or triage it.
CREATE TABLE IF NOT EXISTS public.contact_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL DEFAULT 'Guest' CHECK (char_length(name) BETWEEN 1 AND 80),
  email text CHECK (email IS NULL OR char_length(email) <= 160),
  topic text NOT NULL CHECK (topic IN ('Suggestion', 'Question', 'Feedback', 'Other')),
  details text NOT NULL CHECK (char_length(details) BETWEEN 10 AND 3000),
  conversation jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(conversation) = 'array'),
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewed', 'closed')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.contact_submissions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.contact_submissions FROM PUBLIC, anon, authenticated;
GRANT INSERT (name, email, topic, details, conversation)
  ON TABLE public.contact_submissions TO anon, authenticated;
GRANT SELECT, UPDATE (status)
  ON TABLE public.contact_submissions TO authenticated;

DROP POLICY IF EXISTS contact_submissions_public_insert ON public.contact_submissions;
CREATE POLICY contact_submissions_public_insert ON public.contact_submissions
  FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS contact_submissions_admin_read ON public.contact_submissions;
CREATE POLICY contact_submissions_admin_read ON public.contact_submissions
  FOR SELECT TO authenticated USING (public.is_imagl_admin());

DROP POLICY IF EXISTS contact_submissions_admin_update ON public.contact_submissions;
CREATE POLICY contact_submissions_admin_update ON public.contact_submissions
  FOR UPDATE TO authenticated USING (public.is_imagl_admin())
  WITH CHECK (public.is_imagl_admin());

COMMENT ON TABLE public.contact_submissions IS
  'Private visitor messages captured by IMAGL Mitra. Contact details and chat transcripts are visible to admins only.';
