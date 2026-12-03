-- Account holder verification surrender workflow and private storage bucket
ALTER TABLE public.transactions
  ADD COLUMN IF NOT EXISTS surrender_stage text NOT NULL DEFAULT 'PENDING_VOTE',
  ADD COLUMN IF NOT EXISTS surrender_votes jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS surrender_required_user_ids uuid[] NOT NULL DEFAULT ARRAY[]::uuid[];

-- Existing transactions already past payment verification skip retroactive surrender blocking
UPDATE public.transactions
SET surrender_stage = 'SKIPPED'
WHERE status IN ('PAYMENT_VERIFIED', 'FULFILLMENT_PENDING', 'COMPLETED', 'CANCELLED', 'DISPUTED')
  AND surrender_stage = 'PENDING_VOTE';

CREATE TABLE IF NOT EXISTS public.transaction_surrenders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id uuid NOT NULL REFERENCES public.transactions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  id_front_path text NOT NULL,
  id_back_path text NOT NULL,
  selfie_with_id_path text NOT NULL,
  location_lat double precision NOT NULL,
  location_lng double precision NOT NULL,
  location_accuracy_m double precision,
  location_captured_at timestamptz NOT NULL,
  location_timezone text,
  location_ip_warning text,
  relative1_fb_url text NOT NULL,
  relative1_convo_path text NOT NULL,
  relative2_fb_url text NOT NULL,
  relative2_convo_path text NOT NULL,
  pledge_video_path text NOT NULL,
  status text NOT NULL DEFAULT 'SUBMITTED',
  review_notes text,
  reviewed_by_id uuid,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT transaction_surrenders_tx_user_key UNIQUE (transaction_id, user_id)
);

CREATE INDEX IF NOT EXISTS transaction_surrenders_transaction_id_idx
  ON public.transaction_surrenders (transaction_id);

ALTER TABLE public.transaction_surrenders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "surrenders_select_midman_or_owner" ON public.transaction_surrenders;
CREATE POLICY "surrenders_select_midman_or_owner" ON public.transaction_surrenders
  FOR SELECT USING (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1 FROM public.transactions t
      JOIN public.midman_profiles mp ON mp.id = t.midman_profile_id
      WHERE t.id = transaction_id AND mp.user_id = auth.uid()
    )
    OR (
      public.is_admin_user()
      AND (
        EXISTS (SELECT 1 FROM public.reports r WHERE r.transaction_id = transaction_id)
        OR EXISTS (SELECT 1 FROM public.disputes d WHERE d.transaction_id = transaction_id)
      )
    )
  );

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'private-surrenders',
  'private-surrenders',
  false,
  10485760,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime', 'video/webm']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "private_surrenders_upload_own" ON storage.objects;
CREATE POLICY "private_surrenders_upload_own" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'private-surrenders'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'transaction_surrenders'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.transaction_surrenders;
  END IF;
END $$;
