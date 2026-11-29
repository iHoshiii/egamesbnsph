-- Prevent duplicate listings from retries or double submissions
ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS idempotency_key text;

CREATE UNIQUE INDEX IF NOT EXISTS listings_seller_id_idempotency_key_key
  ON public.listings (seller_id, idempotency_key);
