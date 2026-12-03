-- Separate 90-day cooldown timestamp for user profile picture updates
ALTER TABLE public.user_profiles
  ADD COLUMN IF NOT EXISTS avatar_updated_at TIMESTAMPTZ;
