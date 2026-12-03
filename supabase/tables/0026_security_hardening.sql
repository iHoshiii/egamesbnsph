-- Duplicate receipt SHA-256 tracking and public scam blacklist lookup
ALTER TABLE public.payment_receipts
  ADD COLUMN IF NOT EXISTS receipt_sha256 text;

CREATE INDEX IF NOT EXISTS payment_receipts_sha256_idx
  ON public.payment_receipts (receipt_sha256);

CREATE TABLE IF NOT EXISTS public.scam_blacklist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  value_type text NOT NULL,
  value_normalized text NOT NULL,
  display_value text NOT NULL,
  reason text NOT NULL,
  added_by_id uuid NOT NULL REFERENCES public.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT scam_blacklist_type_value_key UNIQUE (value_type, value_normalized)
);

CREATE INDEX IF NOT EXISTS scam_blacklist_value_idx
  ON public.scam_blacklist (value_normalized);

ALTER TABLE public.scam_blacklist ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "scam_blacklist_public_read" ON public.scam_blacklist;
CREATE POLICY "scam_blacklist_public_read" ON public.scam_blacklist
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "scam_blacklist_admin_write" ON public.scam_blacklist;
CREATE POLICY "scam_blacklist_admin_write" ON public.scam_blacklist
  FOR ALL USING (public.is_admin_user())
  WITH CHECK (public.is_admin_user());
