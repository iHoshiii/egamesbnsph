-- Add automated transaction setup stage and 2/2 consensus vote columns
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'TransactionSetupStage') THEN
    CREATE TYPE public."TransactionSetupStage" AS ENUM (
      'WAITING_MIDMAN',
      'ROLE_VOTE',
      'FEE_PAYER_VOTE',
      'READY_TO_PROCEED',
      'STARTED'
    );
  END IF;
END $$;

ALTER TABLE public.transactions
  ADD COLUMN IF NOT EXISTS setup_stage public."TransactionSetupStage" NOT NULL DEFAULT 'WAITING_MIDMAN',
  ADD COLUMN IF NOT EXISTS role_votes jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS fee_votes jsonb NOT NULL DEFAULT '{}'::jsonb;

-- Backfill existing transactions based on current status
UPDATE public.transactions
SET setup_stage = CASE
  WHEN status = 'MIDMAN_ASSIGNED' THEN 'WAITING_MIDMAN'::public."TransactionSetupStage"
  WHEN status = 'QUEUED' THEN 'ROLE_VOTE'::public."TransactionSetupStage"
  ELSE 'STARTED'::public."TransactionSetupStage"
END;
