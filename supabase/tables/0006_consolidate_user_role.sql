-- Consolidate BUYER and SELLER account roles into a single USER role
BEGIN;

-- Decouple is_admin_user() from the old AppRole enum before type swap
CREATE OR REPLACE FUNCTION public.is_admin_user()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role::text = 'ADMIN'
  );
$$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_enum e
    JOIN pg_type t ON e.enumtypid = t.oid
    WHERE t.typname = 'AppRole' AND e.enumlabel IN ('BUYER', 'SELLER')
  ) THEN
    CREATE TYPE "AppRole_new" AS ENUM ('USER', 'MIDMAN', 'ADMIN');

    DELETE FROM public.user_roles a
    USING public.user_roles b
    WHERE a.user_id = b.user_id
      AND a.role::text = 'SELLER'
      AND b.role::text = 'BUYER';

    ALTER TABLE public.user_roles
      ALTER COLUMN role TYPE "AppRole_new"
      USING (
        CASE role::text
          WHEN 'BUYER' THEN 'USER'
          WHEN 'SELLER' THEN 'USER'
          ELSE role::text
        END
      )::"AppRole_new";

    DROP TYPE "AppRole";
    ALTER TYPE "AppRole_new" RENAME TO "AppRole";
  END IF;
END
$$;

-- Update signup trigger to assign single USER role
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_username text;
  v_display_name text;
BEGIN
  v_display_name := COALESCE(NULLIF(trim(new.raw_user_meta_data->>'display_name'), ''), split_part(new.email, '@', 1));
  v_username := COALESCE(
    NULLIF(regexp_replace(lower(trim(new.raw_user_meta_data->>'username')), '[^a-z0-9_]', '', 'g'), ''),
    regexp_replace(lower(split_part(new.email, '@', 1)), '[^a-z0-9_]', '', 'g') || '_' || substr(new.id::text, 1, 6)
  );

  INSERT INTO public.users (id, email, created_at, updated_at)
  VALUES (new.id, new.email, now(), now())
  ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email, updated_at = now();

  INSERT INTO public.user_profiles (id, user_id, username, display_name, status, created_at, updated_at)
  VALUES (gen_random_uuid(), new.id, v_username, v_display_name, 'ACTIVE', now(), now())
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.user_roles (id, user_id, role, created_at)
  VALUES (gen_random_uuid(), new.id, 'USER', now())
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN new;
END;
$$;

COMMIT;
