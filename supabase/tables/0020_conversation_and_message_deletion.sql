-- Add per-user conversation hide timestamp and message unsend / remove-for-me columns
ALTER TABLE public.conversation_members
  ADD COLUMN IF NOT EXISTS hidden_at TIMESTAMPTZ;

ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS unsent_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS deleted_for_user_ids UUID[] NOT NULL DEFAULT '{}';
