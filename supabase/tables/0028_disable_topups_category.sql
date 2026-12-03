-- Hide Top-Ups & Currency category since the marketplace does not sell top-ups
UPDATE public.listing_categories
SET is_active = false
WHERE slug = 'diamonds-topup';
