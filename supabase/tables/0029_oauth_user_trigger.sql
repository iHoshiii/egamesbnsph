-- Supports Google and Facebook OAuth metadata (full_name, name, avatar_url, picture) and null Facebook emails
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_email text;
  v_display_name text;
  v_avatar_url text;
  v_raw_username text;
  v_base text;
  v_username text;
BEGIN
  v_email := COALESCE(NULLIF(trim(new.email), ''), new.id::text || '@egamesbnsph.local');
  v_display_name := left(
    COALESCE(
      NULLIF(trim(new.raw_user_meta_data->>'display_name'), ''),
      NULLIF(trim(new.raw_user_meta_data->>'full_name'), ''),
      NULLIF(trim(new.raw_user_meta_data->>'name'), ''),
      NULLIF(split_part(v_email, '@', 1), ''),
      'User'
    ),
    80
  );
  v_avatar_url := COALESCE(
    NULLIF(trim(new.raw_user_meta_data->>'avatar_url'), ''),
    NULLIF(trim(new.raw_user_meta_data->>'picture'), '')
  );

  v_raw_username := NULLIF(
    regexp_replace(lower(trim(COALESCE(new.raw_user_meta_data->>'username', ''))), '[^a-z0-9_]', '', 'g'),
    ''
  );
  v_base := COALESCE(
    v_raw_username,
    NULLIF(regexp_replace(lower(split_part(v_email, '@', 1)), '[^a-z0-9_]', '', 'g'), ''),
    'user'
  );
  IF v_raw_username IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.user_profiles WHERE username = v_raw_username) THEN
    v_username := v_raw_username;
  ELSE
    v_username := left(v_base, 24) || '_' || substr(new.id::text, 1, 6);
  END IF;

  INSERT INTO public.users (id, email, created_at, updated_at)
  VALUES (new.id, v_email, now(), now())
  ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email, updated_at = now();

  INSERT INTO public.user_profiles (id, user_id, username, display_name, avatar_url, status, created_at, updated_at)
  VALUES (gen_random_uuid(), new.id, v_username, v_display_name, v_avatar_url, 'ACTIVE', now(), now())
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.user_roles (id, user_id, role, created_at)
  VALUES (gen_random_uuid(), new.id, 'USER', now())
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN new;
END;
$function$;
