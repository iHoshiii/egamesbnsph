-- Add 90-day profile edit cooldown timestamp and optional user social links
ALTER TABLE public.user_profiles
  ADD COLUMN IF NOT EXISTS profile_updated_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS social_links JSONB NOT NULL DEFAULT '[]'::jsonb;
