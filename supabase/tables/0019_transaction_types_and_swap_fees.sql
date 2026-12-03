-- Add transaction types (DIRECT_BUY, ACCOUNT_SWAP, SWAP_WITH_CASH), SPLIT fee payer, and midman swap fees
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'TransactionType') THEN
    CREATE TYPE "TransactionType" AS ENUM ('DIRECT_BUY', 'ACCOUNT_SWAP', 'SWAP_WITH_CASH');
  END IF;
END $$;

ALTER TYPE "FeePayer" ADD VALUE IF NOT EXISTS 'SPLIT';

ALTER TABLE public.midman_profiles
  ADD COLUMN IF NOT EXISTS swap_fee_centavos INT NOT NULL DEFAULT 15000,
  ADD COLUMN IF NOT EXISTS swap_with_cash_fee_centavos INT NOT NULL DEFAULT 20000;

ALTER TABLE public.transaction_proposals
  ADD COLUMN IF NOT EXISTS transaction_type "TransactionType" NOT NULL DEFAULT 'DIRECT_BUY';

ALTER TABLE public.transactions
  ADD COLUMN IF NOT EXISTS transaction_type "TransactionType" NOT NULL DEFAULT 'DIRECT_BUY';
