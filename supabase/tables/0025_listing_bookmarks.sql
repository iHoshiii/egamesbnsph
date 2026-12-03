-- User bookmarks for marketplace listings
CREATE TABLE IF NOT EXISTS public.listing_bookmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT listing_bookmarks_user_listing_key UNIQUE (user_id, listing_id)
);

CREATE INDEX IF NOT EXISTS listing_bookmarks_user_created_idx
  ON public.listing_bookmarks (user_id, created_at DESC);

ALTER TABLE public.listing_bookmarks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "listing_bookmarks_own_all" ON public.listing_bookmarks;
CREATE POLICY "listing_bookmarks_own_all" ON public.listing_bookmarks
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
