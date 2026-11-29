-- Add supported games list to midman profiles and strip legacy (Verified) label from names
ALTER TABLE public.midman_profiles
  ADD COLUMN IF NOT EXISTS supported_games "GameTitle"[] NOT NULL DEFAULT ARRAY['MOBILE_LEGENDS']::"GameTitle"[];

UPDATE public.midman_profiles
SET display_name = TRIM(REPLACE(display_name, '(Verified)', ''))
WHERE display_name LIKE '%(Verified)%';

UPDATE public.user_profiles
SET display_name = TRIM(REPLACE(display_name, '(Verified)', ''))
WHERE display_name LIKE '%(Verified)%';
