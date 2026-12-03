-- Seed initial listing categories
INSERT INTO public.listing_categories (id, slug, name, description, is_active, created_at)
VALUES
  ('11111111-1111-4111-8111-111111111101', 'mlbb-accounts', 'Game Accounts', 'Game accounts with rank, skins, town hall, or collection details.', true, now()),
  ('11111111-1111-4111-8111-111111111102', 'skins-items', 'Skins & In-Game Items', 'Giftable skins, passes, and permitted in-game items.', true, now()),
  ('11111111-1111-4111-8111-111111111103', 'diamonds-topup', 'Top-Ups & Currency', 'Authorized diamonds, UC, CP, gems, and recharge bundles.', true, now()),
  ('11111111-1111-4111-8111-111111111104', 'pilot-boosting', 'Pilot & Rank Services', 'Rank boosting, classic winrate, and MMR services.', true, now())
ON CONFLICT (slug) DO NOTHING;
