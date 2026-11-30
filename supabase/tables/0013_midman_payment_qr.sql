-- Add QR code image URL column to midman payment methods and public storage bucket for midman QR codes
ALTER TABLE public.midman_payment_methods
  ADD COLUMN IF NOT EXISTS qr_code_url text;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'midman-qr',
  'midman-qr',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "midman_qr_public_read" ON storage.objects;
CREATE POLICY "midman_qr_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'midman-qr');

DROP POLICY IF EXISTS "midman_qr_upload_own" ON storage.objects;
CREATE POLICY "midman_qr_upload_own" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'midman-qr'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "midman_qr_delete_own" ON storage.objects;
CREATE POLICY "midman_qr_delete_own" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'midman-qr'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
