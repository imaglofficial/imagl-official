CREATE POLICY community_media_read_self
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'community-media'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );