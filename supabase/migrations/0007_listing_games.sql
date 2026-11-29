-- Add multi-game support to listings (MLBB, CoC, PUBG, CODM, Wild Rift)
BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'GameTitle') THEN
    CREATE TYPE "GameTitle" AS ENUM (
      'MOBILE_LEGENDS',
      'CLASH_OF_CLANS',
      'PUBG_MOBILE',
      'CODM',
      'WILD_RIFT'
    );
  END IF;
END
$$;

ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS game "GameTitle" NOT NULL DEFAULT 'MOBILE_LEGENDS';

CREATE INDEX IF NOT EXISTS listings_game_status_idx
  ON public.listings (game, status);

-- Make category names game-agnostic across all supported titles
UPDATE public.listing_categories
SET name = 'Game Accounts',
    description = 'Game accounts with rank, skins, town hall, or collection details.'
WHERE slug = 'mlbb-accounts';

UPDATE public.listing_categories
SET name = 'Top-Ups & Currency',
    description = 'Authorized diamonds, UC, CP, gems, and recharge bundles.'
WHERE slug = 'diamonds-topup';

COMMIT;
