-- Allow both buyer and seller (or Trader 1 and Trader 2) to submit one review each per transaction
ALTER TABLE public.reviews DROP CONSTRAINT IF EXISTS reviews_transaction_id_key;
DROP INDEX IF EXISTS public.reviews_transaction_id_key;

CREATE UNIQUE INDEX IF NOT EXISTS reviews_transaction_id_reviewer_id_key
  ON public.reviews (transaction_id, reviewer_id);
