-- Add customizable midman fee tiers, fee payer options, and payment purpose tracking
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'FeePayer') THEN
    CREATE TYPE public."FeePayer" AS ENUM ('BUYER', 'SELLER');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'SellerFeeMode') THEN
    CREATE TYPE public."SellerFeeMode" AS ENUM ('PAY_DIRECT', 'DEDUCT_FROM_PAYMENT');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'PaymentPurpose') THEN
    CREATE TYPE public."PaymentPurpose" AS ENUM ('ESCROW', 'SELLER_FEE');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.midman_fee_tiers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  midman_profile_id uuid NOT NULL REFERENCES public.midman_profiles(id) ON DELETE CASCADE,
  min_amount_centavos integer NOT NULL,
  max_amount_centavos integer,
  flat_fee_centavos integer,
  percent_bps integer,
  sort_order integer NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_midman_fee_tiers_profile_order
  ON public.midman_fee_tiers(midman_profile_id, sort_order);

ALTER TABLE public.midman_fee_tiers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "midman_fee_tiers_select_public" ON public.midman_fee_tiers;
CREATE POLICY "midman_fee_tiers_select_public" ON public.midman_fee_tiers
  FOR SELECT USING (true);

ALTER TABLE public.transaction_proposals
  ADD COLUMN IF NOT EXISTS agreed_price_centavos integer,
  ADD COLUMN IF NOT EXISTS midman_fee_centavos integer,
  ADD COLUMN IF NOT EXISTS fee_payer public."FeePayer" NOT NULL DEFAULT 'BUYER',
  ADD COLUMN IF NOT EXISTS seller_fee_mode public."SellerFeeMode";

ALTER TABLE public.transactions
  ADD COLUMN IF NOT EXISTS fee_payer public."FeePayer" NOT NULL DEFAULT 'BUYER',
  ADD COLUMN IF NOT EXISTS seller_fee_mode public."SellerFeeMode";

ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS purpose public."PaymentPurpose" NOT NULL DEFAULT 'ESCROW',
  ADD COLUMN IF NOT EXISTS payment_method_label text;

-- Seed default customizable tiers for existing verified midmen that have no tiers yet
INSERT INTO public.midman_fee_tiers (midman_profile_id, min_amount_centavos, max_amount_centavos, flat_fee_centavos, percent_bps, sort_order)
SELECT mp.id, v.min_c, v.max_c, v.flat_c, v.bps, v.ord
FROM public.midman_profiles mp
CROSS JOIN (
  VALUES
    (0, 100000, 5000, NULL, 0),
    (100100, 500000, 10000, NULL, 1),
    (500100, NULL, NULL, 300, 2)
) AS v(min_c, max_c, flat_c, bps, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.midman_fee_tiers t WHERE t.midman_profile_id = mp.id
);
